/**
 * Web research provider abstraction.
 *
 * Selection via env:
 *   RESEARCH_PROVIDER=perplexity   (default; single-call search + synthesis)
 *   RESEARCH_PROVIDER=exa          (neural search; we synthesize via Claude)
 *   RESEARCH_PROVIDER=none         (skip live search; pipeline falls back to Claude-only)
 *
 * Required keys:
 *   perplexity → PERPLEXITY_API_KEY
 *   exa        → EXA_API_KEY (synthesis still requires ANTHROPIC_API_KEY)
 */

import Anthropic from "@anthropic-ai/sdk";

export type WebResearchResult = {
  provider: "perplexity" | "exa" | "none";
  query: string;
  summary: string;
  citations: string[]; // URLs
  rawSources?: Array<{ url: string; title?: string; snippet?: string }>;
};

const RESEARCH_PROVIDER = (process.env.RESEARCH_PROVIDER || "perplexity").toLowerCase();
const PERPLEXITY_API_KEY = process.env.PERPLEXITY_API_KEY?.trim() || "";
const PERPLEXITY_MODEL = process.env.PERPLEXITY_MODEL || "sonar-pro";
const EXA_API_KEY = process.env.EXA_API_KEY?.trim() || "";
const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY?.trim() || "";

const anthropic = ANTHROPIC_API_KEY ? new Anthropic({ apiKey: ANTHROPIC_API_KEY }) : null;

export function activeResearchProvider(): "perplexity" | "exa" | "none" {
  if (RESEARCH_PROVIDER === "perplexity" && PERPLEXITY_API_KEY) return "perplexity";
  if (RESEARCH_PROVIDER === "exa" && EXA_API_KEY) return "exa";
  return "none";
}

export function researchProviderStatus(): string {
  const chosen = RESEARCH_PROVIDER;
  if (chosen === "perplexity")
    return PERPLEXITY_API_KEY ? "perplexity (ready)" : "perplexity (PERPLEXITY_API_KEY missing)";
  if (chosen === "exa") return EXA_API_KEY ? "exa (ready)" : "exa (EXA_API_KEY missing)";
  if (chosen === "none") return "none (live search disabled)";
  return `unknown provider: ${chosen}`;
}

export async function webResearch(query: string): Promise<WebResearchResult> {
  const provider = activeResearchProvider();
  if (provider === "perplexity") {
    try {
      return await perplexityResearch(query);
    } catch (err: any) {
      console.error("[research] perplexity failed:", err?.message || err);
      return { provider: "none", query, summary: "", citations: [] };
    }
  }
  if (provider === "exa") {
    try {
      return await exaResearch(query);
    } catch (err: any) {
      console.error("[research] exa failed:", err?.message || err);
      return { provider: "none", query, summary: "", citations: [] };
    }
  }
  return { provider: "none", query, summary: "", citations: [] };
}

// ---------- Perplexity ----------
async function perplexityResearch(query: string): Promise<WebResearchResult> {
  const system = `You are a market-research assistant. For the user's query, search the web and return a concise competitive-landscape summary (3-5 sentences) followed by a JSON list of 5-10 distinct existing tools, products, or resources that address this problem. Do not invent sources. Use real web results.

Output format — exactly this, no extra commentary:
SUMMARY: <3-5 sentence competitive landscape>
ALTERNATIVES: <comma-separated list of 5-10 existing tool/product/resource names>`;

  const res = await fetch("https://api.perplexity.ai/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${PERPLEXITY_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: PERPLEXITY_MODEL,
      messages: [
        { role: "system", content: system },
        { role: "user", content: query },
      ],
      temperature: 0.2,
      max_tokens: 800,
      return_citations: true,
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Perplexity ${res.status}: ${text.slice(0, 200)}`);
  }

  const body = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
    citations?: string[];
  };
  const content = body.choices?.[0]?.message?.content || "";
  const citations = Array.isArray(body.citations) ? body.citations.filter((x) => typeof x === "string") : [];

  return {
    provider: "perplexity",
    query,
    summary: content,
    citations,
  };
}

// ---------- Exa ----------
async function exaResearch(query: string): Promise<WebResearchResult> {
  // 1. Search Exa for relevant results
  const searchRes = await fetch("https://api.exa.ai/search", {
    method: "POST",
    headers: {
      "x-api-key": EXA_API_KEY,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      query,
      numResults: 8,
      type: "auto",
      contents: { text: { maxCharacters: 800, includeHtmlTags: false } },
    }),
  });

  if (!searchRes.ok) {
    const text = await searchRes.text();
    throw new Error(`Exa ${searchRes.status}: ${text.slice(0, 200)}`);
  }

  const body = (await searchRes.json()) as {
    results?: Array<{ url: string; title?: string; text?: string }>;
  };
  const results = body.results || [];
  const citations = results.map((r) => r.url).filter(Boolean);
  const rawSources = results.map((r) => ({
    url: r.url,
    title: r.title,
    snippet: (r.text || "").slice(0, 600),
  }));

  // 2. Synthesize via Claude
  let summary = "";
  if (anthropic && results.length > 0) {
    const sourcesBlock = results
      .map((r, i) => `[${i + 1}] ${r.title || r.url}\n${r.url}\n${(r.text || "").slice(0, 600)}`)
      .join("\n\n---\n\n");

    const resp = await anthropic.messages.create({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 800,
      system: `You are a market-research assistant. Given web search results, produce a concise competitive-landscape summary (3-5 sentences) and a list of distinct existing tools/products/resources addressing the query. Use ONLY the sources provided. If sources disagree, note it.

Output format — exactly this:
SUMMARY: <3-5 sentence competitive landscape>
ALTERNATIVES: <comma-separated list of existing tool/product/resource names from the sources>`,
      messages: [{ role: "user", content: `Query: ${query}\n\nSources:\n\n${sourcesBlock}` }],
    });
    summary = resp.content[0]?.type === "text" ? resp.content[0].text : "";
  } else if (results.length > 0) {
    // No Anthropic available — return a minimal summary stitched from titles
    summary = `Found ${results.length} results. Top sources: ${results.slice(0, 3).map((r) => r.title || r.url).join("; ")}`;
  }

  return {
    provider: "exa",
    query,
    summary,
    citations,
    rawSources,
  };
}

/**
 * Parse the provider's formatted output (SUMMARY: ... ALTERNATIVES: ...)
 * into the shape the decision-maker expects. Lenient on formatting variations.
 */
export function parseProviderOutput(summary: string): {
  landscape: string;
  alternatives: string[];
} {
  const lines = summary.split("\n").map((l) => l.trim()).filter(Boolean);
  let landscape = "";
  let altLine = "";

  for (const line of lines) {
    if (/^SUMMARY\s*:/i.test(line)) {
      landscape = line.replace(/^SUMMARY\s*:\s*/i, "").trim();
    } else if (/^ALTERNATIVES\s*:/i.test(line)) {
      altLine = line.replace(/^ALTERNATIVES\s*:\s*/i, "").trim();
    } else if (landscape && !altLine) {
      // Continuation of the landscape summary across newlines
      landscape += " " + line;
    }
  }

  // Fallback: no labels, treat whole thing as landscape summary
  if (!landscape && !altLine) {
    landscape = summary.trim();
  }

  const alternatives = altLine
    ? altLine
        .split(/[,;]/)
        .map((s) => s.trim())
        .filter((s) => s.length > 0 && s.length < 80)
    : [];

  return { landscape, alternatives };
}
