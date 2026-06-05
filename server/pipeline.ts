import crypto from "crypto";
import Anthropic from "@anthropic-ai/sdk";
import { storage } from "./storage";
import { webResearch, parseProviderOutput, activeResearchProvider } from "./research";

// ---------- Config ----------
export const PIPELINE_STAGES = [
  "ideation",
  "researching",
  "gating",
  "developing",
  "reviewing",
  "deploying",
  "complete",
] as const;

export const DEFAULT_WIDGET_TYPES = [
  "ai-chat",
  "ai-scorer",
  "ai-simulator",
  "calculator",
  "assessment",
  "report-funnel",
] as const;

export const PIPELINE_WIDGET_LIBRARY: Record<
  string,
  { artifactType: string; buildComplexity: "low" | "medium" | "high" }
> = {
  calculator: { artifactType: "widget", buildComplexity: "low" },
  assessment: { artifactType: "widget", buildComplexity: "medium" },
  "report-funnel": { artifactType: "document", buildComplexity: "medium" },
  "ai-chat": { artifactType: "ai-chat", buildComplexity: "medium" },
  "ai-scorer": { artifactType: "ai-scorer", buildComplexity: "medium" },
  "ai-simulator": { artifactType: "ai-simulator", buildComplexity: "high" },
};

export type WidgetType = keyof typeof PIPELINE_WIDGET_LIBRARY;

export const ALL_AGENTS = [
  "ideation-agent",
  "research-agent",
  "gate-agent",
  "builder-agent",
  "qa-agent",
] as const;

const MODEL = "claude-haiku-4-5-20251001";
const RETRY_CAP = 2; // per-slot ideation retries after REVISE

// ---------- Anthropic lazy init ----------
const anthropicApiKey = process.env.ANTHROPIC_API_KEY?.trim() || "";
const anthropic = anthropicApiKey ? new Anthropic({ apiKey: anthropicApiKey }) : null;
const aiAvailable = !!anthropic;

// ---------- Types ----------
export type IdeaDraft = {
  widgetType: WidgetType;
  artifactType: string;
  title: string;
  persona: string;
  painPoint: string;
  problemStatement: string;
  valueHypothesis: string;
  outboundUseCase: string;
  buildComplexity: "low" | "medium" | "high";
  resonanceHypothesis: string;
};

export type ResearchFindings = {
  competitiveLandscape: string;
  existingAlternatives: string[];
  differentiation: string;
  differentiationScore: number; // 0-10
  sourceCitations: string[];
  sourceProvider: "perplexity" | "exa" | "none";
};

export type GateDecision = {
  decision: "PASS" | "REVISE" | "FAIL";
  noveltyScore: number;
  businessImpactScore: number;
  technicalFeasibilityScore: number;
  rationale: string;
  requiredChanges: string[];
};

// ---------- Utilities ----------
function clampScore(value: number, min = 1, max = 10) {
  return Math.max(min, Math.min(max, Math.round(value * 10) / 10));
}

function titleToSlug(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

function parseJsonArray(value: string | null | undefined): string[] {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === "string")
      : [];
  } catch {
    return [];
  }
}

async function getNicheContext(nicheId: string | null | undefined) {
  const niche = nicheId ? await storage.getNicheById(nicheId) : undefined;
  const painPoints = parseJsonArray(niche?.knownPainPoints);
  const personas = parseJsonArray(niche?.targetPersonas);
  return {
    niche,
    nicheName: niche?.name || "Business",
    painPoints:
      painPoints.length > 0 ? painPoints : ["manual workflows", "slow follow-up", "unclear ROI"],
    personas: personas.length > 0 ? personas : ["Operator", "Owner", "Marketing Lead"],
  };
}

function getRunWidgetTypes(run: { widgetTypes?: string | null }): WidgetType[] {
  const parsed = parseJsonArray(run.widgetTypes);
  const filtered = parsed.filter((t): t is WidgetType => t in PIPELINE_WIDGET_LIBRARY);
  return filtered.length > 0 ? filtered : [...DEFAULT_WIDGET_TYPES] as WidgetType[];
}

function fallbackTitleFor(nicheName: string, widgetType: WidgetType, painPoint: string) {
  const pain = painPoint.toLowerCase();
  const domain =
    /no-show|patient|practice/.test(pain) || /dental/i.test(nicheName)
      ? "Dental Patient Flow"
      : /season|maintenance|hvac/i.test(`${nicheName} ${pain}`)
      ? "HVAC Revenue"
      : /intake|case|legal/i.test(`${nicheName} ${pain}`)
      ? "Legal Intake"
      : nicheName;
  const suffix: Record<WidgetType, string> = {
    "ai-chat": "Bottleneck Advisor",
    "ai-scorer": "Message Quality Scorer",
    "ai-simulator": "Objection Simulator",
    calculator: "Cost Leak Calculator",
    assessment: "Automation Readiness Assessment",
    "report-funnel": "Workflow Opportunity Brief",
  };
  return `${domain} ${suffix[widgetType]}`;
}

function audienceSubjectFor(nicheName: string, painPoint: string) {
  const text = `${nicheName} ${painPoint}`.toLowerCase();
  if (/dental|patient|practice/.test(text)) return "patient";
  if (/hvac|homeowner|maintenance|ac|furnace/.test(text)) return "homeowner";
  if (/legal|law|case|intake|caller/.test(text)) return "inquiry";
  return "customer";
}

async function skillDocSnippet(agent: string): Promise<string> {
  const doc = await storage.getLatestSkillDocument(agent);
  if (!doc || !doc.content) return "(no prior learnings)";
  try {
    const obj = JSON.parse(doc.content);
    const pieces: string[] = [];
    if (obj.summary) pieces.push(`SUMMARY: ${obj.summary}`);
    if (Array.isArray(obj.lessons) && obj.lessons.length)
      pieces.push(`LESSONS: ${obj.lessons.join("; ")}`);
    if (Array.isArray(obj.avoidPatterns) && obj.avoidPatterns.length)
      pieces.push(`AVOID: ${obj.avoidPatterns.join("; ")}`);
    if (Array.isArray(obj.rules) && obj.rules.length)
      pieces.push(`RULES: ${obj.rules.join("; ")}`);
    return pieces.join("\n") || doc.content.slice(0, 600);
  } catch {
    return doc.content.slice(0, 600);
  }
}

async function recentMemoriesSnippet(agent: string, limit = 8): Promise<string> {
  const mems = (await storage.listMemoriesByAgent(agent)).slice(0, limit);
  if (mems.length === 0) return "(no recent memories)";
  return mems.map((m) => `- [${m.lessonType || "general"}] ${m.memoryLine}`).join("\n");
}

async function callClaudeJson<T>(system: string, user: string, fallback: T): Promise<T> {
  if (!anthropic) return fallback;
  try {
    const res = await anthropic.messages.create({
      model: MODEL,
      max_tokens: 1400,
      system,
      messages: [{ role: "user", content: user }],
    });
    const raw = res.content[0]?.type === "text" ? res.content[0].text.trim() : "";
    // Strip ```json fences if model added them
    const stripped = raw.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/i, "");
    return JSON.parse(stripped) as T;
  } catch (err) {
    console.error("[pipeline] claude call failed:", err);
    return fallback;
  }
}

function now() {
  return new Date().toISOString();
}

async function setStage(runId: string, stage: (typeof PIPELINE_STAGES)[number]) {
  await storage.updateRun(runId, { currentStage: stage, status: stage } as any);
}

// ---------- Agents ----------

async function ideationAgent(params: {
  runId: string;
  nicheId: string | null;
  widgetType: WidgetType;
  revisionFeedback?: string;
  previousTitle?: string;
}): Promise<IdeaDraft> {
  const { nicheName, painPoints, personas } = await getNicheContext(params.nicheId);
  const config = PIPELINE_WIDGET_LIBRARY[params.widgetType];

  // Deterministic fallback (used when AI unavailable or parse fails)
  const fallbackTitle = fallbackTitleFor(nicheName, params.widgetType, painPoints[0]);
  const fallback: IdeaDraft = {
    widgetType: params.widgetType,
    artifactType: config.artifactType,
    title: fallbackTitle,
    persona: personas[0],
    painPoint: painPoints[0],
    problemStatement: `${nicheName} teams struggle with ${painPoints[0].toLowerCase()}.`,
    valueHypothesis: `A ${params.widgetType} helps ${personas[0]}s address ${painPoints[0].toLowerCase()}.`,
    outboundUseCase: `Cold outreach to ${personas[0]}s in ${nicheName}.`,
    buildComplexity: config.buildComplexity,
    resonanceHypothesis: `${personas[0]}s will engage because it speaks directly to ${painPoints[0].toLowerCase()}.`,
  };

  if (!anthropic) return fallback;

  const system = `You are the ideation-agent in an AI-native lead-gen widget factory.
Propose ONE concrete, narrowly-scoped widget idea targeting a specific persona + pain point inside the given niche.
Use prior learnings to avoid repeating mistakes. Prefer ideas with high novelty and clear ROI.
Use the niche's natural end-user language in public-facing copy. For dental, say patient/patients instead of prospect/prospects. For HVAC, say homeowner/homeowners. For legal, say caller/inquiry/client as appropriate.
Respond with ONLY valid JSON (no markdown fences) in this exact schema:
{"title":"<4-8 word title>","persona":"<persona>","painPoint":"<pain>","problemStatement":"<1-2 sentences>","valueHypothesis":"<1-2 sentences>","outboundUseCase":"<1 sentence>","resonanceHypothesis":"<1 sentence on why the intended end user will engage>"}`;

  const skill = await skillDocSnippet("ideation-agent");
  const memories = await recentMemoriesSnippet("ideation-agent");
  const revision = params.revisionFeedback
    ? `\n\nThis is a REVISION. Prior idea titled "${params.previousTitle}" was sent back with feedback: ${params.revisionFeedback}\nGenerate a meaningfully DIFFERENT idea that addresses the feedback.`
    : "";

  const user = `Niche: ${nicheName}
Candidate personas: ${personas.join(", ")}
Known pain points: ${painPoints.join("; ")}
Widget type to produce: ${params.widgetType} (${config.artifactType}, ${config.buildComplexity} complexity)

Prior skill learnings:
${skill}

Recent memories:
${memories}${revision}

Output the JSON now.`;

  const result = await callClaudeJson<Partial<IdeaDraft>>(system, user, fallback);

  return {
    widgetType: params.widgetType,
    artifactType: config.artifactType,
    title: (result.title as string) || fallback.title,
    persona: (result.persona as string) || fallback.persona,
    painPoint: (result.painPoint as string) || fallback.painPoint,
    problemStatement: (result.problemStatement as string) || fallback.problemStatement,
    valueHypothesis: (result.valueHypothesis as string) || fallback.valueHypothesis,
    outboundUseCase: (result.outboundUseCase as string) || fallback.outboundUseCase,
    buildComplexity: config.buildComplexity,
    resonanceHypothesis: (result.resonanceHypothesis as string) || fallback.resonanceHypothesis,
  };
}

async function researchAgent(draft: IdeaDraft, nicheId: string | null): Promise<ResearchFindings> {
  const { nicheName } = await getNicheContext(nicheId);
  const baseFallback: ResearchFindings = {
    competitiveLandscape: `${nicheName} has a mix of spreadsheet-based tools and a few SaaS incumbents serving ${draft.persona}s.`,
    existingAlternatives: ["free spreadsheets", "incumbent SaaS tools"],
    differentiation: `A focused ${draft.widgetType} on ${draft.painPoint} is differentiated if it is interactive, niche-specific, and shareable.`,
    differentiationScore: 6.5,
    sourceCitations: [],
    sourceProvider: "none",
  };

  // 1) Hit the web via Perplexity or Exa if configured.
  const provider = activeResearchProvider();
  const query = `What tools, products, or resources currently help ${draft.persona}s in ${nicheName} with "${draft.painPoint}"? Focus on widgets, calculators, lead-magnets, and AI apps similar to "${draft.title}". Return the competitive landscape and a list of real existing alternatives.`;

  let webSummary = "";
  let citations: string[] = [];
  let webLandscape = "";
  let webAlternatives: string[] = [];

  if (provider !== "none") {
    const web = await webResearch(query);
    webSummary = web.summary;
    citations = web.citations;
    const parsed = parseProviderOutput(web.summary);
    webLandscape = parsed.landscape;
    webAlternatives = parsed.alternatives;
  }

  // 2) Ask Claude to score differentiation, grounded in the web summary when present.
  if (!anthropic) {
    // No Claude → use what we got from web, score defensively.
    if (provider !== "none" && webLandscape) {
      const score = webAlternatives.length >= 6 ? 4.5 : webAlternatives.length >= 3 ? 6.0 : 7.5;
      return {
        competitiveLandscape: webLandscape,
        existingAlternatives: webAlternatives.length ? webAlternatives : baseFallback.existingAlternatives,
        differentiation: `Heuristic: ${webAlternatives.length} alternatives found — ${score >= 6 ? "room to differentiate" : "heavily saturated"}.`,
        differentiationScore: score,
        sourceCitations: citations,
        sourceProvider: provider,
      };
    }
    return baseFallback;
  }

  const system = `You are the research-agent. Given a proposed lead-gen widget idea AND a freshly-retrieved web research summary, assess the competitive landscape and score differentiation.
If web_summary is empty, use your prior knowledge but flag lower confidence in the rationale.
Output ONLY valid JSON in this schema:
{"competitiveLandscape":"<2-3 sentence summary grounded in web_summary when provided>","existingAlternatives":["<name or category>"],"differentiation":"<1-2 sentences on the angle that makes this idea stand out or fail>","differentiationScore":<0-10 float>}
differentiationScore: 0=heavily saturated with free alternatives, 10=truly novel and defensible.`;

  const skill = await skillDocSnippet("research-agent");
  const memories = await recentMemoriesSnippet("research-agent");

  const user = `Niche: ${nicheName}
Persona: ${draft.persona}
Pain point: ${draft.painPoint}
Proposed widget (${draft.widgetType}): ${draft.title}
Problem: ${draft.problemStatement}
Value hypothesis: ${draft.valueHypothesis}

Web research provider: ${provider}
Web research summary (ground your answer in this when provided):
${webSummary || "(none — no live search available)"}

Known alternatives from web: ${webAlternatives.join(", ") || "(none)"}

Prior research learnings:
${skill}

Recent research memories:
${memories}

Output JSON now.`;

  const result = await callClaudeJson<Partial<ResearchFindings>>(system, user, baseFallback);
  return {
    competitiveLandscape: result.competitiveLandscape || webLandscape || baseFallback.competitiveLandscape,
    existingAlternatives:
      Array.isArray(result.existingAlternatives) && result.existingAlternatives.length
        ? result.existingAlternatives
        : webAlternatives.length
        ? webAlternatives
        : baseFallback.existingAlternatives,
    differentiation: result.differentiation || baseFallback.differentiation,
    differentiationScore:
      typeof result.differentiationScore === "number"
        ? clampScore(result.differentiationScore)
        : baseFallback.differentiationScore,
    sourceCitations: citations,
    sourceProvider: provider,
  };
}

async function decisionMakerAgent(
  draft: IdeaDraft,
  research: ResearchFindings,
): Promise<GateDecision> {
  const fallback: GateDecision = {
    decision: research.differentiationScore >= 6 ? "PASS" : research.differentiationScore >= 5 ? "REVISE" : "FAIL",
    noveltyScore: research.differentiationScore,
    businessImpactScore: clampScore(7.5),
    technicalFeasibilityScore: clampScore(draft.buildComplexity === "high" ? 6.4 : draft.buildComplexity === "medium" ? 7.8 : 8.8),
    rationale:
      research.differentiationScore >= 6
        ? `Differentiation score ${research.differentiationScore} is above threshold 6.0; proceed to build.`
        : research.differentiationScore >= 5
        ? `Differentiation score ${research.differentiationScore} is borderline; sharpen angle and retry.`
        : `Differentiation score ${research.differentiationScore} too low; saturated with alternatives.`,
    requiredChanges:
      research.differentiationScore >= 6
        ? []
        : ["Narrow the target persona further", "Emphasize a unique proprietary angle"],
  };

  if (!anthropic) return fallback;

  const system = `You are the decision-maker agent (gate-agent). Given an idea and its competitive research, decide if it should PASS (build it), REVISE (send back to ideation with feedback), or FAIL (abandon and record why).
Decision rules:
- PASS if the idea is clearly differentiated (noveltyScore >= 6.5) AND has meaningful business impact (>= 7) AND is feasible.
- REVISE if the concept is promising but differentiation is weak (novelty 5.0-6.4) and could be sharpened.
- FAIL if saturated with free alternatives, low impact, or infeasible.
Output ONLY valid JSON:
{"decision":"PASS"|"REVISE"|"FAIL","noveltyScore":<0-10>,"businessImpactScore":<0-10>,"technicalFeasibilityScore":<0-10>,"rationale":"<2-3 sentences>","requiredChanges":["<change 1>","<change 2>"]}`;

  const skill = await skillDocSnippet("gate-agent");
  const memories = await recentMemoriesSnippet("gate-agent");

  const user = `Idea title: ${draft.title}
Persona: ${draft.persona}
Pain point: ${draft.painPoint}
Value hypothesis: ${draft.valueHypothesis}
Build complexity: ${draft.buildComplexity}
Widget type: ${draft.widgetType}

Research findings:
- Competitive landscape: ${research.competitiveLandscape}
- Existing alternatives: ${research.existingAlternatives.join(", ")}
- Differentiation angle: ${research.differentiation}
- Differentiation score: ${research.differentiationScore}

Prior gate learnings:
${skill}

Recent gate memories:
${memories}

Decide now. Output JSON only.`;

  const result = await callClaudeJson<Partial<GateDecision>>(system, user, fallback);
  const decision: "PASS" | "REVISE" | "FAIL" =
    result.decision === "PASS" || result.decision === "REVISE" || result.decision === "FAIL"
      ? result.decision
      : fallback.decision;

  return {
    decision,
    noveltyScore:
      typeof result.noveltyScore === "number" ? clampScore(result.noveltyScore) : fallback.noveltyScore,
    businessImpactScore:
      typeof result.businessImpactScore === "number"
        ? clampScore(result.businessImpactScore)
        : fallback.businessImpactScore,
    technicalFeasibilityScore:
      typeof result.technicalFeasibilityScore === "number"
        ? clampScore(result.technicalFeasibilityScore)
        : fallback.technicalFeasibilityScore,
    rationale: result.rationale || fallback.rationale,
    requiredChanges: Array.isArray(result.requiredChanges)
      ? result.requiredChanges.filter((x): x is string => typeof x === "string")
      : fallback.requiredChanges,
  };
}

async function qaAgent(artifact: {
  artifactId: string;
  title: string;
  description: string | null;
  artifactType: string | null;
}): Promise<{ decision: "ship" | "revise"; polishScore: number; findings: string[]; requiredChanges: string[] }> {
  const fallback = {
    decision: "ship" as const,
    polishScore: 82,
    findings: ["Deterministic template output meets baseline quality."],
    requiredChanges: [],
  };
  if (!anthropic) return fallback;

  const system = `You are the qa-agent. Review a generated widget artifact's title and description for clarity, specificity, and shipping-readiness.
Output ONLY valid JSON:
{"decision":"ship"|"revise","polishScore":<0-100>,"findings":["..."],"requiredChanges":["..."]}`;

  const user = `Artifact type: ${artifact.artifactType || "widget"}
Title: ${artifact.title}
Description: ${artifact.description || "(none)"}

Judge clarity, specificity, and whether it is ready to show to the intended audience. Output JSON now.`;

  return callClaudeJson(system, user, fallback);
}

// ---------- Skill consolidation ----------
function agentSystemPrompt(agent: string) {
  const role =
    agent === "ideation-agent"
      ? "what ideation patterns consistently PASS the gate vs what patterns FAIL, and why"
      : agent === "research-agent"
      ? "what competitive-landscape patterns correctly predicted PASS or FAIL decisions"
      : agent === "gate-agent"
      ? "what gating criteria correlate with shipped artifacts and audience engagement"
      : agent === "builder-agent"
      ? "what build patterns produce low-revision, high-polish artifacts"
      : "what review flags repeat and which fixes resolve them";

  return `You are synthesizing memories from the ${agent} in an AI-native lead-gen widget factory.
Focus on ${role}.
Output ONLY valid JSON in this exact schema, no markdown fences:
{"summary":"<2 sentences of what this agent has learned>","lessons":["<lesson 1>","<lesson 2>","<lesson 3>"],"avoidPatterns":["<anti-pattern 1>","<anti-pattern 2>"],"rules":["<rule 1>","<rule 2>","<rule 3>"],"stackNotes":"<short technical or strategic note>"}`;
}

export async function consolidateAgentSkill(agent: string, options: { force?: boolean } = {}) {
  if (!anthropic) return null;
  const memories = await storage.listMemoriesByAgent(agent);
  if (memories.length === 0) return null;
  const latestDoc = await storage.getLatestSkillDocument(agent);
  const hasNew = !latestDoc || memories.some((m) => m.createdAt > latestDoc.createdAt);
  if (!options.force && !hasNew) return latestDoc;

  const cycleNumber = (latestDoc?.cycleNumber ?? 0) + 1;
  const memoriesText = memories
    .map((m) => `[${m.lessonType || "general"}] ${m.memoryLine}`)
    .join("\n");
  const response = await anthropic.messages.create({
    model: MODEL,
    max_tokens: 1200,
    system: agentSystemPrompt(agent),
    messages: [
      {
        role: "user",
        content: `Synthesize these ${memories.length} memories from cycle ${cycleNumber}:\n\n${memoriesText}`,
      },
    ],
  });
  const raw = response.content[0]?.type === "text" ? response.content[0].text.trim() : "";
  const stripped = raw.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/i, "");
  JSON.parse(stripped);
  const doc = await storage.createSkillDocument({
    agentName: agent,
    cycleNumber,
    content: stripped,
    createdAt: now(),
  });
  console.log(`[pipeline] consolidated skill doc for ${agent} cycle ${cycleNumber}`);
  return doc;
}

export async function consolidateAllAgents(options: { force?: boolean } = {}) {
  if (!anthropic) return [];
  const docs = [];
  for (const agent of ALL_AGENTS) {
    try {
      const doc = await consolidateAgentSkill(agent, options);
      if (doc) docs.push(doc);
    } catch (err: any) {
      console.error(`[pipeline] consolidation failed for ${agent}:`, err?.message || err);
    }
  }
  return docs;
}

// ---------- Main pipeline ----------
export type PipelineExecutionResult = {
  runId: string;
  stage: string;
  warnings: string[];
  aiConfigured: boolean;
  createdIdeas: string[];
  createdArtifacts: string[];
  rejectedIdeas: string[];
};

/**
 * Run the full agent loop for a run. Idempotent-ish: if the run already has
 * ideas or artifacts, returns early with existing state (matching old behavior).
 */
export async function runPipeline(runId: string): Promise<PipelineExecutionResult> {
  const run = await storage.getRunById(runId);
  if (!run) throw new Error(`Run ${runId} not found`);

  const warnings: string[] = [];
  if (!aiAvailable)
    warnings.push("ANTHROPIC_API_KEY missing — pipeline running in deterministic fallback mode.");

  const existingIdeas = await storage.getIdeasByRunId(runId);
  const existingArtifacts = (await storage.listArtifacts()).filter((a) => a.runId === runId);
  if (existingIdeas.length > 0 || existingArtifacts.length > 0) {
    warnings.push("Pipeline already executed for this run; existing state preserved.");
    return {
      runId,
      stage: run.currentStage || "complete",
      warnings,
      aiConfigured: aiAvailable,
      createdIdeas: existingIdeas.map((i) => i.ideaId),
      createdArtifacts: existingArtifacts.map((a) => a.artifactId),
      rejectedIdeas: existingIdeas.filter((i) => i.gateDecision === "FAIL").map((i) => i.ideaId),
    };
  }

  const widgetTypes = getRunWidgetTypes(run);
  const maxArtifacts = Math.max(1, run.maxArtifacts || 1);
  const createdIdeas: string[] = [];
  const createdArtifacts: string[] = [];
  const rejectedIdeas: string[] = [];
  const { nicheName } = await getNicheContext(run.nicheId);

  await setStage(runId, "ideation");

  for (let slot = 0; slot < maxArtifacts; slot++) {
    const widgetType = widgetTypes[slot % widgetTypes.length];

    let draft: IdeaDraft | null = null;
    let research: ResearchFindings | null = null;
    let gate: GateDecision | null = null;
    let revisionFeedback: string | undefined;
    let prevTitle: string | undefined;

    // Retry loop: ideation → research → gate; REVISE loops back up to RETRY_CAP
    for (let attempt = 0; attempt <= RETRY_CAP; attempt++) {
      await setStage(runId, "ideation");
      draft = await ideationAgent({
        runId,
        nicheId: run.nicheId,
        widgetType,
        revisionFeedback,
        previousTitle: prevTitle,
      });

      await setStage(runId, "researching");
      research = await researchAgent(draft, run.nicheId);
      const citationNote =
        research.sourceCitations.length > 0
          ? ` Sources(${research.sourceProvider}): ${research.sourceCitations.slice(0, 3).join(", ")}${research.sourceCitations.length > 3 ? ` +${research.sourceCitations.length - 3}` : ""}`
          : research.sourceProvider === "none"
          ? " (no live web search configured)"
          : "";
      await storage.createMemory({
        runId,
        agentName: "research-agent",
        memoryLine: `Researched "${draft.title}" (${widgetType}): diff=${research.differentiationScore}. ${research.differentiation}${citationNote}`,
        lessonType: research.differentiationScore >= 6 ? "what_works" : "what_fails",
        createdAt: now(),
      });

      await setStage(runId, "gating");
      gate = await decisionMakerAgent(draft, research);

      if (gate.decision === "PASS") break;
      if (gate.decision === "FAIL") break;
      // REVISE: capture feedback and loop if retries remain
      revisionFeedback = `${gate.rationale} Required changes: ${gate.requiredChanges.join("; ")}`;
      prevTitle = draft.title;
      await storage.createMemory({
        runId,
        agentName: "ideation-agent",
        memoryLine: `REVISE for "${draft.title}" (${widgetType}): ${gate.rationale}`,
        lessonType: "reflection",
        createdAt: now(),
      });
      if (attempt === RETRY_CAP) {
        // Exhausted retries — treat as FAIL
        gate = {
          ...gate,
          decision: "FAIL",
          rationale: `${gate.rationale} (retry cap reached without acceptable revision)`,
        };
        break;
      }
    }

    if (!draft || !research || !gate) continue;

    // Persist idea regardless of outcome
    const ideaId = `idea-${crypto.randomUUID().slice(0, 8)}`;
    await storage.createIdea({
      ideaId,
      nicheId: run.nicheId || "unassigned",
      runId,
      persona: draft.persona,
      painPoint: draft.painPoint,
      assetType: draft.widgetType,
      workingTitle: draft.title,
      problemStatement: draft.problemStatement,
      valueHypothesis: draft.valueHypothesis,
      buildComplexity: draft.buildComplexity,
      businessImpactScore: gate.businessImpactScore,
      technicalFeasibilityScore: gate.technicalFeasibilityScore,
      noveltyScore: gate.noveltyScore,
      outboundUseCase: draft.outboundUseCase,
      status: gate.decision === "PASS" ? "gated" : gate.decision === "FAIL" ? "failed" : "draft",
      iterationCount: 1,
      gateDecision: gate.decision,
      gateFeedback: gate.rationale,
      createdAt: now(),
    });
    createdIdeas.push(ideaId);

    // Ideation-agent memory
    await storage.createMemory({
      runId,
      agentName: "ideation-agent",
      memoryLine: `"${draft.title}" (${widgetType}) for ${draft.persona}/${draft.painPoint} → gate ${gate.decision} (novelty ${gate.noveltyScore}).`,
      lessonType: gate.decision === "PASS" ? "what_works" : gate.decision === "FAIL" ? "what_fails" : "niche_pattern",
      createdAt: now(),
    });

    // Gate-agent memory
    await storage.createMemory({
      runId,
      agentName: "gate-agent",
      memoryLine: `${gate.decision} on "${draft.title}": ${gate.rationale}`,
      lessonType: gate.decision === "FAIL" ? "what_fails" : "what_works",
      createdAt: now(),
    });

    if (gate.decision !== "PASS") {
      rejectedIdeas.push(ideaId);
      await storage.updateRun(runId, {
        errorCount: rejectedIdeas.length,
      } as any);
      continue;
    }

    // Build artifact
    await setStage(runId, "developing");
    const artifactId = `art-${crypto.randomUUID().slice(0, 8)}`;
    const slug = titleToSlug(draft.title);
    const artifactType = draft.artifactType;
    const audienceSubject = audienceSubjectFor(nicheName, draft.painPoint);
    // AI-native widgets still need a human check; static widgets/documents go straight to review or complete.
    const artifactStatus =
      artifactType === "document"
        ? "needs_human_review"
        : artifactType.startsWith("ai-")
        ? "review"
        : "complete";

    await storage.createArtifact({
      artifactId,
      ideaId,
      runId,
      slug,
      artifactType,
      title: draft.title,
      description: `${draft.valueHypothesis} Use it to make the pain visible and give the ${audienceSubject} a concrete next step.`,
      niche: run.nicheId || "unassigned",
      status: artifactStatus,
      deployUrl: null,
      previewUrl: null,
      version: 1,
      buildTimeMinutes:
        draft.buildComplexity === "high" ? 95 : draft.buildComplexity === "medium" ? 58 : 34,
      gateMode: "soft_gate",
      resonanceHypothesis: draft.resonanceHypothesis,
      createdAt: now(),
    });
    createdArtifacts.push(artifactId);
    await storage.updateRun(runId, {
      artifactsProduced: createdArtifacts.length,
      errorCount: rejectedIdeas.length,
    } as any);

    await storage.updateIdea(ideaId, {
      status: artifactStatus === "complete" ? "deployed" : "in_review",
    });

    await storage.createMemory({
      runId,
      agentName: "builder-agent",
      memoryLine: `Built "${draft.title}" as ${artifactType} (status ${artifactStatus}); pain=${draft.painPoint}.`,
      lessonType: artifactStatus === "complete" ? "what_works" : "reflection",
      createdAt: now(),
    });

    // Reviewing
    await setStage(runId, "reviewing");
    const qa = await qaAgent({
      artifactId,
      title: draft.title,
      description: `${draft.valueHypothesis} Use it to make the pain visible and give the ${audienceSubject} a concrete next step.`,
      artifactType,
    });
    await storage.createReview({
      artifactId,
      reviewerAgent: "qa-agent",
      decision: qa.decision === "ship" ? "ship" : "revise",
      findings: JSON.stringify(qa.findings),
      requiredChanges: qa.requiredChanges.length ? JSON.stringify(qa.requiredChanges) : null,
      polishScore: qa.polishScore,
      clearIn30Seconds: 1,
      createdAt: now(),
    });
    await storage.createMemory({
      runId,
      agentName: "qa-agent",
      memoryLine: `QA ${qa.decision} "${draft.title}" polish=${qa.polishScore}: ${qa.findings.join("; ")}`,
      lessonType: qa.decision === "ship" ? "what_works" : "review_flag",
      createdAt: now(),
    });
  }

  // Finalize run stage
  let anyNeedsReview = false;
  for (const id of createdArtifacts) {
    const a = await storage.getArtifactById(id);
    if (a?.status === "review" || a?.status === "needs_human_review") {
      anyNeedsReview = true;
      break;
    }
  }
  const finalStatus = anyNeedsReview
    ? "reviewing"
    : createdArtifacts.length > 0
    ? "complete"
    : "failed";
  const finalStage: (typeof PIPELINE_STAGES)[number] =
    finalStatus === "complete" ? "complete" : finalStatus === "reviewing" ? "reviewing" : "gating";

  await storage.updateRun(runId, {
    status: finalStatus,
    currentStage: finalStage,
    artifactsProduced: createdArtifacts.length,
    errorCount: rejectedIdeas.length,
    completedAt: finalStatus === "complete" ? now() : null,
  } as any);

  // Consolidate skills across ALL agents that wrote new memories
  // Fire-and-forget so the pipeline return value is fast
  consolidateAllAgents().catch((err) => console.error("[pipeline] consolidate error:", err));

  return {
    runId,
    stage: finalStage,
    warnings,
    aiConfigured: aiAvailable,
    createdIdeas,
    createdArtifacts,
    rejectedIdeas,
  };
}

export const aiConfigured = aiAvailable;
