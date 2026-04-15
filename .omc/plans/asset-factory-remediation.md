# Asset Factory Portal — Remediation & Vision Plan
**Date:** 2026-04-08 | **Mode:** Review | **Status:** APPROVED FOR EXECUTION

---

## Requirements Summary

The NAITIVE Asset Factory Portal is intended to be an **AI-native platform for generating interactive lead-generation widgets** (mini MVPs) that demonstrate AI capabilities to cold outreach prospects. The core thesis: _interactive utility + live AI converts better than static reports._

The user's primary concerns:
1. The app feels cobbled together — core features are broken or fake
2. Widget generation produces no genuine AI-powered interactivity
3. At least ~50% of artifacts should be "mini MVP" style (live AI app) vs traditional report funnels
4. Both categories (AI widget + report funnel) should be choosable outputs

---

## Current State Assessment

**Spec compliance score: 11/63 (17%)** — Critic verdict: REJECT

**What works:** Pipeline management UI, Vercel deployment, review/HITL system, niche management, agent memory storage.

**What's broken or fake:**
- Lead capture form does `console.log` (fake success, no data persisted)
- Entire pipeline run creates a DB row and nothing else — no artifact generation happens
- Vercel calls use `execSync/curl` with command injection vulnerabilities and TLS bypass
- `PATCH` routes pass `req.body` directly to storage with no validation

**What's missing entirely:**
- Zero AI/LLM integration (`@anthropic-ai/sdk` not even installed)
- No AI-powered widget templates (all 6 generators are static HTML + JS math)
- No WidgetSpec schema (typed widget definitions)
- No natural language prompt input flow
- No lead gate configuration (always shows same hardcoded form)
- Niche filter in ArtifactsList is hardcoded to Dental/HVAC/Legal

---

## Acceptance Criteria

### P0 — Must function correctly
- [ ] Lead capture form submits to a real `/api/leads` endpoint; email + metadata persisted in `leads` table
- [ ] No `execSync`/`curl` usage; Vercel API calls use native `fetch`; `NODE_TLS_REJECT_UNAUTHORIZED=0` removed
- [ ] `PATCH /api/artifacts/:id` and `PATCH /api/runs/:id` validate `req.body` against allowlisted field schemas
- [ ] Niche filter dropdown in ArtifactsList fetches from `/api/niches` dynamically

### P1 — Core product vision
- [ ] `@anthropic-ai/sdk` installed; `/api/ai/complete` endpoint proxies LLM calls with request validation
- [ ] At least 3 AI-powered widget templates that make live LLM calls:
  - AI Chat Widget (domain-specialized assistant, user asks questions, AI responds)
  - AI Scorer Widget (user submits text/work, AI analyzes and scores with explanation)
  - AI Simulator Widget (user gives scenario/objection, AI role-plays realistic response)
- [ ] Widget generation is driven by a `widgetType` field that routes to the correct generator
- [ ] The deployed HTML for AI widgets includes a callback URL to `/api/ai/complete` (widget runtime can be public-facing with CORS set to Vercel domain)
- [ ] NewRun page wires `selectedTypes` into the API call (or removes the UI element)
- [ ] ID generation uses `crypto.randomUUID()` instead of timestamp slices

### P2 — Experience & spec fidelity
- [ ] `staleTime` in queryClient set to 30,000ms (not Infinity)
- [ ] Rate limiting middleware on all API routes (express-rate-limit, 100 req/min)
- [ ] CORS configured for Vercel production domains
- [ ] Drizzle migration files generated (schema versioned)
- [ ] Lead gate configuration: `gateMode` field on artifact (soft_gate / hard_gate / post_result / none)
- [ ] Basic analytics tracking appended to all deployed widget HTML (start event, completion event, lead capture event)

---

## Implementation Steps

### Phase 1: P0 Robustness Fixes (est. 6h)

#### 1.1 — Replace curl/execSync with native fetch
**File:** `server/routes.ts:9-44` (Vercel API functions `vercelApi`, `vercelCli`)

Replace `vercelApi()` function that uses `execSync`/`curl` with native `fetch`:
```typescript
async function vercelFetch(apiPath: string, method: string, body?: object) {
  const headers = { Authorization: `Bearer ${VERCEL_TOKEN}`, 'Content-Type': 'application/json' };
  const teamQuery = VERCEL_TEAM_ID ? `?teamId=${VERCEL_TEAM_ID}` : '';
  const res = await fetch(`https://api.vercel.com${apiPath}${teamQuery}`, {
    method, headers, body: body ? JSON.stringify(body) : undefined
  });
  if (!res.ok) throw new Error(`Vercel API ${apiPath} → ${res.status}`);
  return res.json();
}
```
Also replace the binary upload (`vercelUploadFile`) with a `fetch` PUT call using `Buffer`.

Remove `execSync`, `exec`, `child_process` imports entirely.
Remove `NODE_TLS_REJECT_UNAUTHORIZED=0`.

#### 1.2 — Functional lead capture
**Add to `shared/schema.ts`:**
```typescript
export const leads = sqliteTable('leads', {
  id: text('id').primaryKey(),
  artifactId: text('artifact_id'),
  email: text('email').notNull(),
  name: text('name'),
  company: text('company'),
  capturedAt: text('captured_at').notNull(),
});
```

**Add to `server/routes.ts`:**
```typescript
POST /api/leads  → validate email, persist to leads table, return 201
```

**Update `LEAD_FORM_HTML`** in routes.ts to `fetch('/api/leads', { method: 'POST', body: JSON.stringify({ email, name, artifactId }) })` instead of `console.log`.

#### 1.3 — Input validation on PATCH routes
**File:** `server/routes.ts:149 (PATCH /api/runs/:id)` and `:221 (PATCH /api/artifacts/:id)`

Add allowlist validation using existing Zod schemas from `shared/schema.ts`:
```typescript
const ALLOWED_RUN_FIELDS = ['status', 'currentStage', 'maxArtifacts', 'artifactsProduced', 'errorCount', 'completedAt'];
const ALLOWED_ARTIFACT_FIELDS = ['status', 'title', 'description', 'buildTimeMinutes', 'resonanceHypothesis'];
// Strip req.body to only allowed keys before passing to storage
```

#### 1.4 — Dynamic niche filter
**File:** `client/src/pages/ArtifactsList.tsx:54-58`

Replace hardcoded `['Dental', 'HVAC', 'Legal']` with a `useQuery` call to `/api/niches`.

#### 1.5 — Fix ID generation
**File:** `server/routes.ts:66 (nicheId)`, `:134 (runId)`, and similar patterns

Replace `niche-${String(Date.now()).slice(-6)}` with `niche-${crypto.randomUUID().slice(0,8)}`.

---

### Phase 2: AI Integration Foundation (est. 8h)

#### 2.1 — Install AI SDK
```bash
npm install @anthropic-ai/sdk
```

Add `ANTHROPIC_API_KEY` to environment variables (`.env`, server startup validation).

#### 2.2 — Create AI proxy endpoint
**Add to `server/routes.ts`:**
```typescript
POST /api/ai/complete
Body: { prompt: string, systemPrompt?: string, maxTokens?: number }
Response: { content: string }
```

The endpoint:
- Requires `ANTHROPIC_API_KEY` to be set
- Validates body with Zod (prompt required, max 4000 chars; maxTokens default 1000, max 4000)
- Calls `anthropic.messages.create({ model: 'claude-haiku-4-5-20251001', ... })`
- Returns extracted text content
- Rate-limited to 20 req/min (stricter than general routes due to API cost)

**CORS for widget runtime:** Configure CORS on `/api/ai/complete` to allow requests from `*.vercel.app` and configured Vercel domains.

#### 2.3 — Add widget type routing system
**File:** `server/routes.ts` in `generateArtifactHtml()`

Add a `widgetType` discriminator that routes to generators:
```typescript
type WidgetType = 'calculator' | 'assessment' | 'planner' | 'ai-chat' | 'ai-scorer' | 'ai-simulator' | 'report-funnel' | 'default';

function detectWidgetType(artifact: Artifact): WidgetType {
  // Check artifact.artifactType field first, then fall back to slug matching
}
```

This replaces the current brittle slug keyword matching.

---

### Phase 3: AI-Powered Widget Templates (est. 16h)

**Architecture decision:** Deployed widget HTML calls back to the Asset Factory API (`/api/ai/complete`). The API must be accessible from the public internet. The callback URL is injected at generation time using an `API_BASE_URL` environment variable.

All AI widgets share this runtime pattern:
```javascript
async function askAI(userInput) {
  const res = await fetch('{{API_BASE_URL}}/api/ai/complete', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({ prompt: userInput, systemPrompt: '{{SYSTEM_PROMPT}}' })
  });
  const { content } = await res.json();
  return content;
}
```

#### Template A: AI Chat Widget — `generateAiChatWidget(artifact)`
**Purpose:** Domain-specialized AI assistant. Cold prospect can ask real questions and get AI answers tailored to their industry.

**Widget UX:**
- Header with company/niche branding
- Intro: "Ask me anything about [topic]" with 3 suggested starter prompts
- Chat interface: user types question → sends to `/api/ai/complete` → AI responds
- Typing indicator during loading
- 5-message soft gate: after 5th message, lead capture form appears before continuing
- Lead captured with chat transcript attached

**System prompt template (injected at generation time):**
```
You are an expert advisor for [niche]. The user is a [persona] exploring whether AI can help their business. 
Answer concisely and practically. After 2-3 exchanges, naturally suggest that you can provide a detailed 
assessment of their specific situation if they share their email.
```

**Slug pattern:** artifact slug contains "ai-chat" or artifact.artifactType = "ai-chat"

#### Template B: AI Scorer Widget — `generateAiScorerWidget(artifact)`
**Purpose:** User submits a sample of their work (email copy, job description, support script, sales pitch), AI scores it and gives specific improvement advice.

**Widget UX:**
- Headline: "Get your [X] scored by AI in 30 seconds"
- Large textarea: "Paste your [email/script/copy] here"
- Score button → calls AI
- Loading state: "Analyzing..."
- Results: Score (0-100) displayed as circular progress, 3 specific improvement suggestions, 1 rewritten example
- Hard gate: "Get your full rewrite with all improvements" → email capture

**System prompt template:**
```
You are an expert [domain] analyst. Score the following [type] on a scale of 0-100 based on [criteria].
Respond in JSON: { score: number, grade: string, top3_issues: string[], quick_fix: string, rewrite_example: string }.
Be honest and specific. Most submissions score 45-70.
```

**Slug pattern:** "ai-scorer" or "prompt-grader" or "copy-scorer"

#### Template C: AI Simulator Widget — `generateAiSimulatorWidget(artifact)`
**Purpose:** Role-play simulator. User enters a real objection/scenario; AI responds as a realistic customer, prospect, or competitor.

**Example variants:**
- "AI Objection Handler": enter a sales objection, AI responds as the skeptical prospect + shows recommended rebuttal
- "AI Interview Coach": enter an interview answer, AI responds as a tough interviewer
- "AI Support Script Tester": enter a support response, AI responds as a frustrated customer

**Widget UX:**
- Scenario setup: 2 questions about context (dropdowns, fast)
- Input: "Type the objection / question / scenario"
- Run simulation button → AI responds
- Two-panel output: "How they respond" (AI as persona) + "What you should say" (AI as coach)
- Soft gate after 3 simulations: "Save your simulation results"

**System prompt template:**
```
You are playing two roles simultaneously: 
1. [PERSONA]: Respond as a realistic [customer/prospect/interviewer] would to this input.
2. [COACH]: Then provide tactical advice on how to handle this response effectively.
Format: {"persona_response": "...", "coaching_tip": "...", "why_it_works": "..."}
```

**Slug pattern:** "ai-simulator" or "objection-handler" or "sales-simulator"

---

### Phase 4: NewRun Flow Updates (est. 4h)

#### 4.1 — Wire selectedTypes to API
**File:** `client/src/pages/NewRun.tsx:19,50`

Add `widgetTypes: selectedTypes` to the `createRun.mutate()` payload.

Update `POST /api/runs` to accept `widgetTypes: string[]` and store on the run record.

Add `widgetTypes` column to `runs` table in schema.

#### 4.2 — Add widget type selection labels
Update the asset type options in NewRun to reflect the real categories:
- `ai-chat` — AI Chat Widget (live AI assistant)  
- `ai-scorer` — AI Scorer (analyze + grade user input)
- `ai-simulator` — AI Simulator (role-play scenarios)
- `calculator` — Calculator / Planner (math-based tools)
- `assessment` — Assessment / Scorecard (multi-question scoring)
- `report-funnel` — Report Funnel (traditional Q&A → report)

---

### Phase 5: P2 Polish (est. 4h)

#### 5.1 — staleTime fix
`client/src/lib/queryClient.ts:49` → change `staleTime: Infinity` to `staleTime: 30_000`

#### 5.2 — Rate limiting
```bash
npm install express-rate-limit
```
Add `rateLimit({ windowMs: 60_000, max: 100 })` globally, and a stricter `rateLimit({ windowMs: 60_000, max: 20 })` on `/api/ai/complete`.

#### 5.3 — CORS
```bash
npm install cors
```
Configure to allow `*.vercel.app`, `localhost:*`, and `process.env.ALLOWED_ORIGINS`.

#### 5.4 — Lead gate configuration
Add `gateMode: text('gate_mode').default('soft_gate')` to `artifacts` table.

Update `LEAD_FORM_HTML` to accept a `gateMode` parameter:
- `none`: omit form entirely
- `soft_gate`: show form below results (optional to skip)
- `hard_gate`: block results behind form
- `post_result`: show form after user has seen results

#### 5.5 — Basic analytics events
Append to all generated widget HTML:
```javascript
function trackEvent(event, data) {
  fetch('/api/events', { method: 'POST', body: JSON.stringify({ artifactId: '{{ARTIFACT_ID}}', event, data, ts: Date.now() }) })
    .catch(() => {}); // fire-and-forget
}
// On load: trackEvent('widget_start', {})
// On lead capture: trackEvent('lead_captured', { gate: '{{GATE_MODE}}' })
// On completion: trackEvent('widget_complete', {})
```

Add `POST /api/events` endpoint that appends to an `events` table.

---

## Risks and Mitigations

| Risk | Mitigation |
|---|---|
| AI widgets call API from public Vercel URL — requires CORS & auth | Add `artifactId` as required parameter; validate it exists in DB; optionally add per-artifact API tokens |
| LLM costs accumulate from public widgets | Rate limit per IP on `/api/ai/complete`; add token budget per artifact |
| Injected `API_BASE_URL` hard-codes server address into deployed HTML | Store API base URL as env var; update at deploy time |
| Existing 6 generators break if routing changes | Keep slug-matching as fallback; only new artifacts use `widgetType` field |
| `leads` table migration on existing SQLite DB | Add migration with `drizzle-kit generate` + `drizzle-kit migrate` before touching schema |

---

## Verification Steps

1. **Lead capture:** Create a test artifact, deploy it, submit the form, verify a row appears in `leads` table via `/api/leads`
2. **AI chat widget:** Deploy an `ai-chat` artifact to Vercel, open URL, ask a question, verify AI response appears within 5s
3. **No curl usage:** `grep -r "execSync\|child_process\|curl" server/` returns zero results
4. **PATCH validation:** `curl -X PATCH /api/artifacts/1 -d '{"id":"hacked"}'` returns 400
5. **Niche filter:** Create a new niche "Legal Tech", navigate to ArtifactsList, verify it appears in filter dropdown
6. **Rate limiting:** Send 25 requests to `/api/ai/complete` within 60s, verify requests 21+ return 429

---

## ADR — Architecture Decision Record

**Decision:** AI widgets call back to the Asset Factory API rather than embedding API keys in deployed HTML.

**Drivers:**
1. Security — API keys must not appear in client-side JavaScript
2. Cost control — per-request rate limiting requires server-side enforcement
3. Simplicity — avoids deploying a separate widget backend for each artifact

**Alternatives considered:**
- **Embed API key in HTML**: Rejected — trivially extractable from browser dev tools
- **Per-artifact serverless functions**: Rejected — adds significant complexity, cost, and deploy time
- **Proxy via Vercel Edge Functions**: Viable but requires Next.js migration; defer to later milestone

**Why chosen:** Simplest path that is also secure. The Asset Factory server is the natural API gateway since it already manages artifact lifecycle. The deployed HTML just needs a CORS-allowed callback URL.

**Consequences:**
- Asset Factory server must be publicly accessible (not localhost) for AI widgets to function
- Adds dependency between deployed artifact availability and server uptime
- Introduces need for CORS configuration and per-artifact validation

**Follow-ups:**
- M2: Migrate to per-artifact serverless edge functions for true isolation
- M3: Add streaming responses for AI chat widget (SSE)
- M4: CRM handoff payload (HubSpot/Salesforce webhooks) on lead capture

---

## Implementation Order

```
Phase 1 (P0 fixes)     → Phase 2 (AI foundation)  → Phase 3 (AI widgets)
     ↓                           ↓                          ↓
  ~6h, blocking             ~8h, blocking             ~16h, parallel
  (security + data)      (SDK + proxy endpoint)      (3 widget templates)
                                                            ↓
                                              Phase 4 (NewRun flow) + Phase 5 (polish)
                                                        ~8h, parallel
```

**Total estimated effort:** ~38h (single developer)

**Recommended execution:** Use `/team` with parallel agents after Phase 1 is complete. Phases 2-5 can run in parallel across agents.
