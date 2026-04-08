import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { execSync, exec } from "child_process";
import fs from "fs";
import path from "path";
import crypto from "crypto";

// Vercel credentials
const VERCEL_TOKEN = process.env.VERCEL_TOKEN || "";
const VERCEL_TEAM_ID = process.env.VERCEL_TEAM_ID || "";
const HAS_VERCEL = !!VERCEL_TOKEN;

// Execute Vercel CLI command and return parsed JSON output
function vercelCli(args: string, cwd?: string): string {
  const teamFlag = VERCEL_TEAM_ID ? ` --scope ${VERCEL_TEAM_ID}` : "";
  const cmd = `NODE_TLS_REJECT_UNAUTHORIZED=0 npx vercel ${args}${teamFlag} --token $VERCEL_TOKEN`;
  return execSync(cmd, {
    encoding: "utf-8",
    cwd: cwd || process.cwd(),
    timeout: 60000,
    env: process.env,
  }).trim();
}

// Use curl for Vercel REST API calls (goes through HTTPS_PROXY properly)
function vercelApi(method: string, apiPath: string, body?: unknown): unknown {
  const teamParam = VERCEL_TEAM_ID ? (apiPath.includes("?") ? `&teamId=${VERCEL_TEAM_ID}` : `?teamId=${VERCEL_TEAM_ID}`) : "";
  const url = `https://api.vercel.com${apiPath}${teamParam}`;
  const bodyFlag = body ? `-d '${JSON.stringify(body).replace(/'/g, "'\\''")}' ` : "";
  const cmd = `curl -sk -X ${method} ${bodyFlag}-H "Authorization: Bearer $VERCEL_TOKEN" -H "Content-Type: application/json" "${url}"`;
  const out = execSync(cmd, { encoding: "utf-8", timeout: 30000, env: process.env }).trim();
  try { return JSON.parse(out); } catch { return out; }
}

// Upload file to Vercel using curl
function vercelUploadFile(filePath: string): string {
  const content = fs.readFileSync(filePath);
  const sha = crypto.createHash("sha1").update(content).digest("hex");
  const teamParam = VERCEL_TEAM_ID ? `?teamId=${VERCEL_TEAM_ID}` : "";
  const cmd = `curl -sk -X POST --data-binary @${filePath} -H "Authorization: Bearer $VERCEL_TOKEN" -H "Content-Type: application/octet-stream" -H "x-vercel-digest: ${sha}" "https://api.vercel.com/v2/files${teamParam}"`;
  execSync(cmd, { encoding: "utf-8", timeout: 30000, env: process.env });
  return sha;
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  // === Niches ===
  app.get("/api/niches", (_req, res) => {
    const list = storage.listNiches();
    res.json(list);
  });

  app.get("/api/niches/:id", (req, res) => {
    const niche = storage.getNicheById(req.params.id);
    if (!niche) return res.status(404).json({ message: "Niche not found" });
    res.json(niche);
  });

  app.post("/api/niches", (req, res) => {
    const { name, description, priority, targetPersonas, knownPainPoints, complianceNotes } = req.body;
    if (!name) return res.status(400).json({ message: "Name is required" });
    const nicheId = `niche-${String(Date.now()).slice(-6)}`;
    const niche = storage.createNiche({
      nicheId,
      name,
      description: description || null,
      priority: priority ?? 3,
      status: "active",
      targetPersonas: targetPersonas ? JSON.stringify(targetPersonas) : null,
      knownPainPoints: knownPainPoints ? JSON.stringify(knownPainPoints) : null,
      jargonGlossary: null,
      complianceNotes: complianceNotes ? JSON.stringify(complianceNotes) : null,
      createdAt: new Date().toISOString(),
    });
    res.status(201).json(niche);
  });

  app.patch("/api/niches/:id", (req, res) => {
    const { name, description, priority, targetPersonas, knownPainPoints, complianceNotes } = req.body;
    const updates: Record<string, unknown> = {};
    if (name !== undefined) updates.name = name;
    if (description !== undefined) updates.description = description;
    if (priority !== undefined) updates.priority = priority;
    if (targetPersonas !== undefined) updates.targetPersonas = JSON.stringify(targetPersonas);
    if (knownPainPoints !== undefined) updates.knownPainPoints = JSON.stringify(knownPainPoints);
    if (complianceNotes !== undefined) updates.complianceNotes = JSON.stringify(complianceNotes);
    const niche = storage.updateNiche(req.params.id, updates as any);
    if (!niche) return res.status(404).json({ message: "Niche not found" });
    res.json(niche);
  });

  app.delete("/api/niches/:id", (req, res) => {
    const niche = storage.updateNiche(req.params.id, { status: "archived" } as any);
    if (!niche) return res.status(404).json({ message: "Niche not found" });
    res.json(niche);
  });

  // === Ideas ===
  app.get("/api/ideas", (req, res) => {
    const { nicheId, status, runId } = req.query;
    const list = storage.listIdeas({
      nicheId: nicheId as string | undefined,
      status: status as string | undefined,
      runId: runId as string | undefined,
    });
    res.json(list);
  });

  app.get("/api/ideas/:id", (req, res) => {
    const idea = storage.getIdeaById(req.params.id);
    if (!idea) return res.status(404).json({ message: "Idea not found" });
    res.json(idea);
  });

  // === Runs ===
  app.get("/api/runs", (req, res) => {
    const { status } = req.query;
    const list = storage.listRuns({ status: status as string | undefined });
    res.json(list);
  });

  app.get("/api/runs/:id", (req, res) => {
    const run = storage.getRunById(req.params.id);
    if (!run) return res.status(404).json({ message: "Run not found" });
    res.json(run);
  });

  app.post("/api/runs", (req, res) => {
    const { nicheId, maxArtifacts } = req.body;
    const runId = `run-${String(Date.now()).slice(-6)}`;
    const run = storage.createRun({
      runId,
      nicheId: nicheId || null,
      status: "ideation",
      currentStage: "ideation",
      maxArtifacts: maxArtifacts || 10,
      artifactsProduced: 0,
      errorCount: 0,
      startedAt: new Date().toISOString(),
    });
    res.status(201).json(run);
  });

  app.patch("/api/runs/:id", (req, res) => {
    const run = storage.updateRun(req.params.id, req.body);
    if (!run) return res.status(404).json({ message: "Run not found" });
    res.json(run);
  });

  // Advance run to next pipeline stage
  const PIPELINE_STAGES = ["ideation", "gating", "researching", "architecting", "developing", "reviewing", "deploying", "complete"];

  app.post("/api/runs/:id/advance", (req, res) => {
    const run = storage.getRunById(req.params.id);
    if (!run) return res.status(404).json({ message: "Run not found" });
    if (run.status === "complete" || run.status === "failed") {
      return res.status(400).json({ message: "Run is already finished" });
    }
    const currentIdx = PIPELINE_STAGES.indexOf(run.currentStage || "ideation");
    const nextIdx = currentIdx + 1;
    if (nextIdx >= PIPELINE_STAGES.length) {
      return res.status(400).json({ message: "Run is already at the final stage" });
    }
    const nextStage = PIPELINE_STAGES[nextIdx];
    const updates: Record<string, unknown> = {
      currentStage: nextStage,
      status: nextStage,
    };
    if (nextStage === "complete") {
      updates.completedAt = new Date().toISOString();
    }
    const updated = storage.updateRun(req.params.id, updates as any);
    res.json(updated);
  });

  // Fail a run
  app.post("/api/runs/:id/fail", (req, res) => {
    const run = storage.getRunById(req.params.id);
    if (!run) return res.status(404).json({ message: "Run not found" });
    const updated = storage.updateRun(req.params.id, {
      status: "failed",
      completedAt: new Date().toISOString(),
    } as any);
    res.json(updated);
  });

  // Complete a run immediately
  app.post("/api/runs/:id/complete", (req, res) => {
    const run = storage.getRunById(req.params.id);
    if (!run) return res.status(404).json({ message: "Run not found" });
    const updated = storage.updateRun(req.params.id, {
      status: "complete",
      currentStage: "complete",
      completedAt: new Date().toISOString(),
    } as any);
    res.json(updated);
  });

  // === Artifacts ===
  app.get("/api/artifacts", (req, res) => {
    const { niche, status, type } = req.query;
    const list = storage.listArtifacts({
      niche: niche as string | undefined,
      status: status as string | undefined,
      artifactType: type as string | undefined,
    });
    res.json(list);
  });

  app.get("/api/artifacts/:id", (req, res) => {
    const artifact = storage.getArtifactById(req.params.id);
    if (!artifact) return res.status(404).json({ message: "Artifact not found" });
    res.json(artifact);
  });

  app.patch("/api/artifacts/:id", (req, res) => {
    const artifact = storage.updateArtifact(req.params.id, req.body);
    if (!artifact) return res.status(404).json({ message: "Artifact not found" });
    res.json(artifact);
  });

  // === Reviews ===
  app.get("/api/reviews", (req, res) => {
    const { artifactId } = req.query;
    if (artifactId) {
      const list = storage.listReviewsByArtifactId(artifactId as string);
      res.json(list);
    } else {
      res.json([]);
    }
  });

  app.get("/api/reviews/pending", (_req, res) => {
    const list = storage.getPendingReviews();
    res.json(list);
  });

  app.post("/api/reviews", (req, res) => {
    const { artifactId, decision, findings, requiredChanges, polishScore, clearIn30Seconds } = req.body;
    const review = storage.createReview({
      artifactId,
      reviewerAgent: "human",
      decision,
      findings: findings ? JSON.stringify(findings) : null,
      requiredChanges: requiredChanges ? JSON.stringify(requiredChanges) : null,
      polishScore: polishScore || null,
      clearIn30Seconds: clearIn30Seconds != null ? clearIn30Seconds : null,
      createdAt: new Date().toISOString(),
    });

    // Update artifact status based on decision
    if (decision === "ship") {
      storage.updateArtifact(artifactId, { status: "complete" });
    } else if (decision === "revise") {
      storage.updateArtifact(artifactId, { status: "revision" });
    } else if (decision === "reject") {
      storage.updateArtifact(artifactId, { status: "failed" });
    }

    // Auto-create agent memory entries on deny (revise or reject)
    const createdMemories: unknown[] = [];
    if (decision === "revise" || decision === "reject") {
      const artifact = storage.getArtifactById(artifactId);
      const artifactTitle = artifact?.title || artifactId;
      const runId = artifact?.runId || null;
      const now = new Date().toISOString();
      const decisionLabel = decision === "reject" ? "rejected" : "sent back for revision";
      const findingsArr: string[] = findings || [];
      const changesArr: string[] = requiredChanges || [];
      const findingsSummary = findingsArr.join("; ") || "No specific findings provided";
      const changesSummary = changesArr.join("; ") || "No specific changes listed";

      // 1. qa-agent review_flag memory
      const qaMemory = storage.createMemory({
        runId,
        agentName: "qa-agent",
        memoryLine: `Artifact '${artifactTitle}' was ${decisionLabel}: ${findingsSummary}`,
        lessonType: "review_flag",
        createdAt: now,
      });
      createdMemories.push(qaMemory);

      // 2. builder-agent what_fails memory
      const builderWhatFails = storage.createMemory({
        runId,
        agentName: "builder-agent",
        memoryLine: changesArr.length > 0
          ? `${changesSummary} — '${artifactTitle}' was ${decisionLabel} for this.`
          : `'${artifactTitle}' was ${decisionLabel}. ${findingsSummary}`,
        lessonType: "what_fails",
        createdAt: now,
      });
      createdMemories.push(builderWhatFails);

      // 3. builder-agent reflection memory
      const builderReflection = storage.createMemory({
        runId,
        agentName: "builder-agent",
        memoryLine: `Reflection on '${artifactTitle}': ${findingsSummary}. Next time: ${changesArr.length > 0 ? changesSummary : "address feedback before submitting for review"}.`,
        lessonType: "reflection",
        createdAt: now,
      });
      createdMemories.push(builderReflection);
    }

    res.status(201).json({ review, memories: createdMemories });
  });

  // === Memories ===
  app.get("/api/memories", (req, res) => {
    const { agent } = req.query;
    if (agent) {
      const list = storage.listMemoriesByAgent(agent as string);
      res.json(list);
    } else {
      const list = storage.listAllMemories();
      res.json(list);
    }
  });

  app.get("/api/memories/stats", (_req, res) => {
    const stats = storage.getMemoryStats();
    res.json(stats);
  });

  // === Skill Documents ===
  app.get("/api/skills/:agent", (req, res) => {
    const doc = storage.getLatestSkillDocument(req.params.agent);
    if (!doc) return res.status(404).json({ message: "No skill document found" });
    res.json(doc);
  });

  // === Deployments ===
  app.get("/api/deployments", (req, res) => {
    const { artifactId } = req.query;
    const list = storage.listDeployments(artifactId as string | undefined);
    res.json(list);
  });

  app.get("/api/deployments/:id", (req, res) => {
    const deployment = storage.getDeploymentById(Number(req.params.id));
    if (!deployment) return res.status(404).json({ message: "Deployment not found" });
    res.json(deployment);
  });

  // Deploy an artifact to Vercel
  app.post("/api/artifacts/:id/deploy", async (req, res) => {
    try {
      const artifact = storage.getArtifactById(req.params.id);
      if (!artifact) return res.status(404).json({ message: "Artifact not found" });
      if (artifact.status !== "complete" && artifact.status !== "deployed") {
        return res.status(400).json({ message: "Only completed artifacts can be deployed" });
      }

      if (!HAS_VERCEL) {
        return res.status(500).json({ message: "Vercel token not configured. Set VERCEL_TOKEN environment variable." });
      }

      // Create deployment record
      const slug = artifact.slug || artifact.artifactId;
      const projectName = `leadgen-${slug}`;

      const deployment = storage.createDeployment({
        artifactId: artifact.artifactId,
        vercelProjectName: projectName,
        status: "uploading",
        createdAt: new Date().toISOString(),
      });

      // Respond immediately so the UI can show progress
      res.status(201).json(deployment);

      // Do the deploy in background
      setImmediate(async () => {
        try {
          // Generate HTML for the artifact
          const htmlContent = generateArtifactHtml(artifact);
          const tmpDir = path.join(process.cwd(), `.deploy-${deployment.id}`);
          fs.mkdirSync(tmpDir, { recursive: true });
          const htmlPath = path.join(tmpDir, "index.html");
          fs.writeFileSync(htmlPath, htmlContent, "utf-8");

          // Upload the file to Vercel
          const sha = vercelUploadFile(htmlPath);
          const fileSize = fs.statSync(htmlPath).size;

          storage.updateDeployment(deployment.id, { status: "building" } as any);

          // Create deployment via Vercel REST API (using curl which respects HTTPS_PROXY)
          const deployResult = vercelApi("POST", "/v13/deployments", {
            name: projectName,
            target: "production",
            projectSettings: { framework: null },
            files: [{ file: "index.html", sha, size: fileSize }],
          }) as any;

          // Cleanup tmp
          fs.rmSync(tmpDir, { recursive: true, force: true });

          if (deployResult.error) {
            storage.updateDeployment(deployment.id, {
              status: "error",
              errorMessage: deployResult.error.message || JSON.stringify(deployResult.error),
              completedAt: new Date().toISOString(),
            } as any);
            return;
          }

          const vercelDeploymentId = deployResult.id || deployResult.uid;
          const vercelProjectId = deployResult.projectId;

          // Get production alias from deployment aliases (cleaner URL)
          let deployUrl = deployResult.url ? `https://${deployResult.url}` : null;
          const aliases = deployResult.alias || [];
          if (aliases.length > 0) {
            // Prefer the shortest alias that ends with .vercel.app
            const vercelAliases = aliases.filter((a: string) => a.endsWith(".vercel.app"));
            if (vercelAliases.length > 0) {
              vercelAliases.sort((a: string, b: string) => a.length - b.length);
              deployUrl = `https://${vercelAliases[0]}`;
            }
          }

          // Update deployment record
          storage.updateDeployment(deployment.id, {
            vercelDeploymentId,
            vercelProjectId,
            deployUrl,
            previewUrl: deployUrl,
            status: "ready",
            completedAt: new Date().toISOString(),
          } as any);

          // Disable deployment protection so the page is publicly accessible
          if (vercelProjectId) {
            try {
              vercelApi("PATCH", `/v9/projects/${vercelProjectId}`, {
                ssoProtection: null,
                passwordProtection: null,
              });
            } catch {}
          }

          // Update the artifact
          storage.updateArtifact(artifact.artifactId, {
            deployUrl,
            previewUrl: deployUrl,
            status: "deployed",
          });

        } catch (err: any) {
          storage.updateDeployment(deployment.id, {
            status: "error",
            errorMessage: err.message || "Unknown deployment error",
            completedAt: new Date().toISOString(),
          } as any);
        }
      });

    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  // Check Vercel connection status
  app.get("/api/vercel/status", (_req, res) => {
    if (!HAS_VERCEL) {
      return res.json({ connected: false, reason: "No VERCEL_TOKEN configured" });
    }
    try {
      const user = vercelApi("GET", "/v2/user") as any;
      if (user.user) {
        return res.json({
          connected: true,
          username: user.user.username,
          email: user.user.email,
          name: user.user.name,
          teamId: VERCEL_TEAM_ID || null,
        });
      }
      return res.json({ connected: false, reason: "Invalid token" });
    } catch (err: any) {
      return res.json({ connected: false, reason: err.message });
    }
  });

  // List Vercel projects
  app.get("/api/vercel/projects", (_req, res) => {
    try {
      const data = vercelApi("GET", "/v9/projects?limit=100") as any;
      const projects = (data.projects || []).map((p: any) => ({
        id: p.id,
        name: p.name,
        framework: p.framework,
        latestDeploymentUrl: p.latestDeployments?.[0]?.url ? `https://${p.latestDeployments[0].url}` : null,
        updatedAt: p.updatedAt,
      }));
      res.json(projects);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  // === Metrics ===
  app.get("/api/metrics/factory", (_req, res) => {
    const metrics = storage.getFactoryMetrics();
    res.json(metrics);
  });

  app.get("/api/metrics/niches", (_req, res) => {
    const performance = storage.getNichePerformance();
    res.json(performance);
  });

  return httpServer;
}

// Generate a functional lead magnet HTML page for an artifact
function generateArtifactHtml(artifact: { title: string; description?: string | null; niche?: string | null; artifactType?: string | null; slug?: string | null; resonanceHypothesis?: string | null }): string {
  const slug = artifact.slug || "";

  // Route to specific generators based on slug/type
  if (slug.includes("acquisition-calculator") || slug.includes("cost-calculator")) {
    return generateAcquisitionCalculator(artifact);
  }
  if (slug.includes("no-show") || slug.includes("playbook")) {
    return generateNoShowPlaybook(artifact);
  }
  if (slug.includes("treatment-acceptance") || slug.includes("acceptance-rate")) {
    return generateTreatmentAcceptance(artifact);
  }
  if (slug.includes("revenue") || slug.includes("seasonality")) {
    return generateRevenueSeasonalityPlanner(artifact);
  }
  if (slug.includes("compensation") || slug.includes("benchmarker") || slug.includes("salary")) {
    return generateCompBenchmarker(artifact);
  }
  if (slug.includes("insurance") || slug.includes("verification")) {
    return generateInsuranceVerification(artifact);
  }
  // Default: interactive lead capture with value proposition
  return generateDefaultLeadMagnet(artifact);
}

const BASE_STYLES = `
  * { margin: 0; padding: 0; box-sizing: border-box; }
  :root { --bg: #0a0a0a; --surface: #141414; --border: #1e1e1e; --accent: #7c3aed; --accent-hover: #6d28d9; --text: #fafafa; --muted: #a1a1aa; --success: #10b981; --warning: #f59e0b; --danger: #ef4444; }
  body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: var(--bg); color: var(--text); min-height: 100vh; padding: 0; }
  .header { background: var(--surface); border-bottom: 1px solid var(--border); padding: 1rem 2rem; display: flex; align-items: center; justify-content: space-between; }
  .header .logo { color: var(--accent); font-weight: 700; font-size: 0.875rem; letter-spacing: 0.05em; text-transform: uppercase; }
  .header .badge { background: rgba(124,58,237,0.15); color: #a78bfa; padding: 0.2rem 0.6rem; border-radius: 9999px; font-size: 0.65rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; }
  .hero { text-align: center; padding: 3rem 2rem 2rem; max-width: 700px; margin: 0 auto; }
  .hero h1 { font-size: 1.75rem; font-weight: 700; line-height: 1.3; margin-bottom: 0.75rem; }
  .hero p { color: var(--muted); font-size: 0.95rem; line-height: 1.6; }
  .main { max-width: 800px; margin: 0 auto; padding: 0 2rem 3rem; }
  .card { background: var(--surface); border: 1px solid var(--border); border-radius: 0.75rem; padding: 1.5rem; margin-bottom: 1rem; }
  .card h3 { font-size: 0.875rem; font-weight: 600; margin-bottom: 1rem; }
  .form-group { margin-bottom: 1rem; }
  .form-group label { display: block; font-size: 0.75rem; color: var(--muted); margin-bottom: 0.35rem; text-transform: uppercase; letter-spacing: 0.04em; font-weight: 500; }
  .form-group input, .form-group select { width: 100%; padding: 0.6rem 0.75rem; background: var(--bg); border: 1px solid var(--border); border-radius: 0.5rem; color: var(--text); font-size: 0.875rem; outline: none; transition: border-color 0.2s; }
  .form-group input:focus, .form-group select:focus { border-color: var(--accent); }
  .btn { display: inline-flex; align-items: center; justify-content: center; background: var(--accent); color: white; padding: 0.65rem 1.5rem; border-radius: 0.5rem; font-weight: 600; font-size: 0.875rem; border: none; cursor: pointer; transition: background 0.2s; width: 100%; }
  .btn:hover { background: var(--accent-hover); }
  .btn-outline { background: transparent; border: 1px solid var(--border); color: var(--text); }
  .btn-outline:hover { background: var(--surface); }
  .result { background: var(--bg); border: 1px solid var(--border); border-radius: 0.5rem; padding: 1rem; margin-top: 1rem; }
  .result-row { display: flex; justify-content: space-between; align-items: center; padding: 0.5rem 0; border-bottom: 1px solid var(--border); }
  .result-row:last-child { border-bottom: none; }
  .result-label { font-size: 0.8rem; color: var(--muted); }
  .result-value { font-size: 0.95rem; font-weight: 600; font-variant-numeric: tabular-nums; }
  .result-value.good { color: var(--success); }
  .result-value.warn { color: var(--warning); }
  .result-value.bad { color: var(--danger); }
  .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; }
  .stat-card { background: var(--bg); border: 1px solid var(--border); border-radius: 0.5rem; padding: 1rem; text-align: center; }
  .stat-card .value { font-size: 1.5rem; font-weight: 700; margin-bottom: 0.2rem; }
  .stat-card .label { font-size: 0.7rem; color: var(--muted); text-transform: uppercase; letter-spacing: 0.03em; }
  .footer { text-align: center; padding: 2rem; color: #52525b; font-size: 0.75rem; border-top: 1px solid var(--border); margin-top: 2rem; }
  .footer a { color: var(--accent); text-decoration: none; }
  .lead-form { background: linear-gradient(135deg, rgba(124,58,237,0.08), rgba(124,58,237,0.02)); border: 1px solid rgba(124,58,237,0.2); border-radius: 0.75rem; padding: 1.5rem; margin-top: 1.5rem; text-align: center; }
  .lead-form h3 { font-size: 1rem; margin-bottom: 0.5rem; }
  .lead-form p { color: var(--muted); font-size: 0.8rem; margin-bottom: 1rem; }
  .lead-form .input-row { display: flex; gap: 0.5rem; max-width: 400px; margin: 0 auto; }
  .lead-form input { flex: 1; }
  .lead-form .btn { width: auto; white-space: nowrap; }
  .hidden { display: none; }
  .success-msg { color: var(--success); font-size: 0.875rem; padding: 1rem; text-align: center; }
  @media (max-width: 640px) { .grid-2 { grid-template-columns: 1fr; } .hero h1 { font-size: 1.35rem; } .lead-form .input-row { flex-direction: column; } }
`;

const FOOTER_HTML = `<div class="footer">Powered by <a href="https://naitive.cloud" target="_blank">NAITIVE AI</a></div>`;

const LEAD_FORM_HTML = `
  <div class="lead-form" id="lead-form">
    <h3>Want the full report?</h3>
    <p>Enter your email to get a personalized PDF with your results and actionable recommendations.</p>
    <div class="input-row">
      <input type="email" id="lead-email" placeholder="your@practice.com" style="padding:0.6rem 0.75rem;background:var(--bg);border:1px solid var(--border);border-radius:0.5rem;color:var(--text);font-size:0.875rem;outline:none;">
      <button class="btn" onclick="captureLead()">Send Report</button>
    </div>
    <div id="lead-success" class="success-msg hidden">Check your inbox — your personalized report is on its way.</div>
  </div>
  <script>
  function captureLead() {
    var email = document.getElementById('lead-email').value;
    if (email && email.includes('@')) {
      document.getElementById('lead-form').querySelector('.input-row').classList.add('hidden');
      document.getElementById('lead-form').querySelector('p').classList.add('hidden');
      document.getElementById('lead-success').classList.remove('hidden');
      document.getElementById('lead-form').querySelector('h3').textContent = 'Report sent!';
      // In production, this would POST to your CRM/email service
      console.log('Lead captured:', email);
    }
  }
  </script>
`;

function wrapPage(title: string, typeLabel: string, body: string): string {
  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"><title>${title} | NAITIVE</title><style>${BASE_STYLES}</style></head><body>
<div class="header"><span class="logo">NAITIVE</span><span class="badge">${typeLabel}</span></div>
${body}
${FOOTER_HTML}
</body></html>`;
}

function generateAcquisitionCalculator(artifact: any): string {
  return wrapPage(artifact.title, "Interactive Calculator", `
<div class="hero">
  <h1>${artifact.title}</h1>
  <p>${artifact.description || "Understand your true cost per new patient across every marketing channel."}</p>
</div>
<div class="main">
  <div class="card">
    <h3>Your Practice Details</h3>
    <div class="grid-2">
      <div class="form-group"><label>Monthly Marketing Budget</label><input type="number" id="budget" placeholder="5000" value="5000"></div>
      <div class="form-group"><label>New Patients / Month</label><input type="number" id="patients" placeholder="25" value="25"></div>
      <div class="form-group"><label>Google Ads Spend</label><input type="number" id="google" placeholder="2000" value="2000"></div>
      <div class="form-group"><label>Google Ads Patients</label><input type="number" id="googlePat" placeholder="10" value="10"></div>
      <div class="form-group"><label>Social Media Spend</label><input type="number" id="social" placeholder="1500" value="1500"></div>
      <div class="form-group"><label>Social Media Patients</label><input type="number" id="socialPat" placeholder="8" value="8"></div>
      <div class="form-group"><label>Referral Program Spend</label><input type="number" id="referral" placeholder="1000" value="1000"></div>
      <div class="form-group"><label>Referral Patients</label><input type="number" id="referralPat" placeholder="7" value="7"></div>
    </div>
    <button class="btn" onclick="calculate()" style="margin-top:1rem;">Calculate Cost Per Patient</button>
    <div id="results" class="hidden">
      <div class="grid-2" style="margin-top:1.5rem;">
        <div class="stat-card"><div class="value" id="r-overall">$0</div><div class="label">Overall Cost/Patient</div></div>
        <div class="stat-card"><div class="value" id="r-best">$0</div><div class="label">Best Channel</div></div>
      </div>
      <div class="result" style="margin-top:1rem;">
        <div class="result-row"><span class="result-label">Google Ads</span><span class="result-value" id="r-google">—</span></div>
        <div class="result-row"><span class="result-label">Social Media</span><span class="result-value" id="r-social">—</span></div>
        <div class="result-row"><span class="result-label">Referrals</span><span class="result-value" id="r-referral">—</span></div>
        <div class="result-row"><span class="result-label">Industry Average</span><span class="result-value">$200 – $500</span></div>
      </div>
    </div>
  </div>
  ${LEAD_FORM_HTML}
</div>
<script>
function calculate() {
  var b = +document.getElementById('budget').value || 0;
  var p = +document.getElementById('patients').value || 1;
  var gs = +document.getElementById('google').value || 0;
  var gp = +document.getElementById('googlePat').value || 0;
  var ss = +document.getElementById('social').value || 0;
  var sp = +document.getElementById('socialPat').value || 0;
  var rs = +document.getElementById('referral').value || 0;
  var rp = +document.getElementById('referralPat').value || 0;
  var overall = b / p;
  var gc = gp > 0 ? gs / gp : 0;
  var sc = sp > 0 ? ss / sp : 0;
  var rc = rp > 0 ? rs / rp : 0;
  document.getElementById('r-overall').textContent = '$' + Math.round(overall);
  document.getElementById('r-overall').className = 'value ' + (overall < 200 ? 'good' : overall < 400 ? 'warn' : 'bad');
  var channels = [{n:'Google',c:gc},{n:'Social',c:sc},{n:'Referral',c:rc}].filter(x=>x.c>0).sort((a,b)=>a.c-b.c);
  document.getElementById('r-best').textContent = channels.length > 0 ? channels[0].n + ' ($' + Math.round(channels[0].c) + ')' : '—';
  function fmt(v) { return v > 0 ? '$' + Math.round(v) + '/patient' : 'No data'; }
  function cls(v) { return v > 0 ? (v < 200 ? 'good' : v < 400 ? 'warn' : 'bad') : ''; }
  document.getElementById('r-google').textContent = fmt(gc); document.getElementById('r-google').className = 'result-value ' + cls(gc);
  document.getElementById('r-social').textContent = fmt(sc); document.getElementById('r-social').className = 'result-value ' + cls(sc);
  document.getElementById('r-referral').textContent = fmt(rc); document.getElementById('r-referral').className = 'result-value ' + cls(rc);
  document.getElementById('results').classList.remove('hidden');
}
</script>`);
}

function generateNoShowPlaybook(artifact: any): string {
  return wrapPage(artifact.title, "Playbook", `
<div class="hero">
  <h1>${artifact.title}</h1>
  <p>${artifact.description || ""}</p>
</div>
<div class="main">
  <div class="card">
    <h3>Calculate Your No-Show Cost</h3>
    <div class="grid-2">
      <div class="form-group"><label>Appointments / Week</label><input type="number" id="appts" value="120"></div>
      <div class="form-group"><label>No-Show Rate (%)</label><input type="number" id="rate" value="15"></div>
      <div class="form-group"><label>Avg Revenue / Visit</label><input type="number" id="revenue" value="350"></div>
      <div class="form-group"><label>Weeks / Year</label><input type="number" id="weeks" value="50"></div>
    </div>
    <button class="btn" onclick="calcNoShow()">See Your Annual Loss</button>
    <div id="results" class="hidden">
      <div class="grid-2" style="margin-top:1.5rem;">
        <div class="stat-card"><div class="value bad" id="r-loss">$0</div><div class="label">Annual Revenue Lost</div></div>
        <div class="stat-card"><div class="value warn" id="r-missed">0</div><div class="label">Missed Appointments / Year</div></div>
      </div>
    </div>
  </div>
  <div class="card">
    <h3>The 5-Step No-Show Reduction System</h3>
    <div style="font-size:0.85rem;color:var(--muted);line-height:1.7;">
      <p><strong style="color:var(--text);">1. 48-Hour Confirmation</strong> — Send automated SMS/email 48 hours before. Include appointment details and easy reschedule link. Reduces no-shows by 20-30%.</p><br>
      <p><strong style="color:var(--text);">2. Day-Of Reminder</strong> — Morning-of text with office address, parking info, and "Reply C to confirm." Patients who confirm are 85% less likely to no-show.</p><br>
      <p><strong style="color:var(--text);">3. Waitlist Backfill</strong> — Maintain a same-day waitlist. When cancellations happen, auto-notify waitlisted patients. Recovers 40-60% of cancelled slots.</p><br>
      <p><strong style="color:var(--text);">4. No-Show Policy</strong> — Implement a clear, compassionate policy: first no-show = reminder, second = $25 fee, third = prepayment required. Communicate upfront.</p><br>
      <p><strong style="color:var(--text);">5. Root Cause Tracking</strong> — Track why patients no-show (forgot, transportation, anxiety, cost). Address the top 3 reasons with targeted interventions.</p>
    </div>
  </div>
  ${LEAD_FORM_HTML}
</div>
<script>
function calcNoShow() {
  var a = +document.getElementById('appts').value||0;
  var r = +document.getElementById('rate').value||0;
  var rev = +document.getElementById('revenue').value||0;
  var w = +document.getElementById('weeks').value||0;
  var missed = Math.round(a * (r/100) * w);
  var loss = missed * rev;
  document.getElementById('r-loss').textContent = '$' + loss.toLocaleString();
  document.getElementById('r-missed').textContent = missed.toLocaleString();
  document.getElementById('results').classList.remove('hidden');
}
</script>`);
}

function generateTreatmentAcceptance(artifact: any): string {
  return wrapPage(artifact.title, "Assessment Tool", `
<div class="hero">
  <h1>${artifact.title}</h1>
  <p>${artifact.description || ""}</p>
</div>
<div class="main">
  <div class="card">
    <h3>Rate Your Treatment Presentation Process</h3>
    <p style="font-size:0.8rem;color:var(--muted);margin-bottom:1rem;">Score each area 1-5 (1 = never, 5 = always)</p>
    <div id="questions"></div>
    <button class="btn" onclick="scoreAssessment()" style="margin-top:1rem;">Get Your Score</button>
    <div id="results" class="hidden">
      <div class="grid-2" style="margin-top:1.5rem;">
        <div class="stat-card"><div class="value" id="r-score">0%</div><div class="label">Acceptance Score</div></div>
        <div class="stat-card"><div class="value" id="r-grade">—</div><div class="label">Grade</div></div>
      </div>
      <div class="result" style="margin-top:1rem;" id="r-recs"></div>
    </div>
  </div>
  ${LEAD_FORM_HTML}
</div>
<script>
var qs = [
  "We use visual aids (intraoral photos, diagrams) when presenting treatment",
  "We discuss financial options before the patient asks about cost",
  "We follow up with undecided patients within 48 hours",
  "We present treatment benefits in patient-friendly language (not clinical terms)",
  "We have a dedicated treatment coordinator or case presenter",
  "We address patient anxiety/concerns before presenting the treatment plan",
  "We offer multiple payment plans (in-house financing, CareCredit, etc.)",
  "We track our acceptance rate and review it monthly"
];
var container = document.getElementById('questions');
qs.forEach(function(q, i) {
  var div = document.createElement('div');
  div.className = 'form-group';
  div.innerHTML = '<label>' + q + '</label><select id="q'+i+'"><option value="1">1 — Never</option><option value="2">2 — Rarely</option><option value="3" selected>3 — Sometimes</option><option value="4">4 — Usually</option><option value="5">5 — Always</option></select>';
  container.appendChild(div);
});
function scoreAssessment() {
  var total = 0;
  for (var i = 0; i < qs.length; i++) total += +(document.getElementById('q'+i).value);
  var pct = Math.round((total / (qs.length * 5)) * 100);
  var grade = pct >= 85 ? 'A' : pct >= 70 ? 'B' : pct >= 55 ? 'C' : pct >= 40 ? 'D' : 'F';
  var cls = pct >= 70 ? 'good' : pct >= 50 ? 'warn' : 'bad';
  document.getElementById('r-score').textContent = pct + '%';
  document.getElementById('r-score').className = 'value ' + cls;
  document.getElementById('r-grade').textContent = 'Grade: ' + grade;
  document.getElementById('r-grade').className = 'value ' + cls;
  var recs = [];
  if (+document.getElementById('q0').value < 4) recs.push('Invest in intraoral cameras — visual treatment presentation increases acceptance by 30%.');
  if (+document.getElementById('q1').value < 4) recs.push('Present financial options proactively. Patients who know their options are 2x more likely to accept.');
  if (+document.getElementById('q2').value < 4) recs.push('Implement 48-hour follow-up calls for undecided patients. This alone can recover 15-20% of declined cases.');
  if (+document.getElementById('q4').value < 4) recs.push('Designate a treatment coordinator. Practices with dedicated coordinators see 25-40% higher acceptance.');
  if (+document.getElementById('q6').value < 4) recs.push('Add flexible payment options. 65% of treatment declines are cost-related, not need-related.');
  if (+document.getElementById('q7').value < 4) recs.push('Start tracking your acceptance rate monthly. You can only improve what you measure.');
  if (recs.length === 0) recs.push('Excellent work! Your treatment presentation process is strong. Focus on consistency and training new staff.');
  document.getElementById('r-recs').innerHTML = '<div style="font-size:0.8rem;color:var(--muted);text-transform:uppercase;letter-spacing:0.04em;margin-bottom:0.75rem;font-weight:500;">Recommendations</div>' + recs.map(function(r) { return '<p style="font-size:0.85rem;color:var(--text);margin-bottom:0.75rem;line-height:1.5;">→ ' + r + '</p>'; }).join('');
  document.getElementById('results').classList.remove('hidden');
}
</script>`);
}

function generateRevenueSeasonalityPlanner(artifact: any): string {
  return wrapPage(artifact.title, "Planning Tool", `
<div class="hero"><h1>${artifact.title}</h1><p>${artifact.description || ""}</p></div>
<div class="main">
  <div class="card">
    <h3>Enter Your Revenue by Season</h3>
    <div class="grid-2">
      <div class="form-group"><label>Peak Summer Revenue</label><input type="number" id="summer" value="85000"></div>
      <div class="form-group"><label>Peak Winter Revenue</label><input type="number" id="winter" value="80000"></div>
      <div class="form-group"><label>Spring (Shoulder) Revenue</label><input type="number" id="spring" value="55000"></div>
      <div class="form-group"><label>Fall (Shoulder) Revenue</label><input type="number" id="fall" value="50000"></div>
    </div>
    <button class="btn" onclick="planRevenue()">Analyze Seasonality</button>
    <div id="results" class="hidden">
      <div class="grid-2" style="margin-top:1.5rem;">
        <div class="stat-card"><div class="value" id="r-annual">$0</div><div class="label">Annual Revenue</div></div>
        <div class="stat-card"><div class="value warn" id="r-swing">0%</div><div class="label">Revenue Swing</div></div>
      </div>
      <div class="result" style="margin-top:1rem;" id="r-plan"></div>
    </div>
  </div>
  ${LEAD_FORM_HTML}
</div>
<script>
function planRevenue() {
  var s=+document.getElementById('summer').value||0, w=+document.getElementById('winter').value||0;
  var sp=+document.getElementById('spring').value||0, f=+document.getElementById('fall').value||0;
  var annual=(s+w+sp+f)*3;
  var peak=Math.max(s,w,sp,f), low=Math.min(s,w,sp,f);
  var swing=peak>0?Math.round(((peak-low)/peak)*100):0;
  document.getElementById('r-annual').textContent='$'+annual.toLocaleString();
  document.getElementById('r-swing').textContent=swing+'%';
  document.getElementById('r-swing').className='value '+(swing<30?'good':swing<50?'warn':'bad');
  var gap=peak-low;
  var tips=[];
  if(swing>40) tips.push('Your '+swing+'% revenue swing is above the 40% danger zone. Maintenance agreements are your best smoothing tool — they provide predictable recurring revenue during shoulder seasons.');
  if(sp<s*0.7||f<w*0.7) tips.push('Shoulder season revenue is significantly below peak. Launch spring/fall tune-up campaigns 6 weeks before each season starts. Offer early-bird pricing to pull demand forward.');
  tips.push('Target: reduce swing below 30%. This means growing shoulder revenue by ~$'+Math.round(gap*0.3).toLocaleString()+'/quarter through maintenance contracts and seasonal promotions.');
  tips.push('Consider offering "comfort club" memberships — $15-25/month for priority service, discounts on repairs, and seasonal tune-ups. Industry data shows 70% renewal rates.');
  document.getElementById('r-plan').innerHTML='<div style="font-size:0.8rem;color:var(--muted);text-transform:uppercase;letter-spacing:0.04em;margin-bottom:0.75rem;font-weight:500;">Seasonality Reduction Plan</div>'+tips.map(function(t){return '<p style="font-size:0.85rem;color:var(--text);margin-bottom:0.75rem;line-height:1.5;">→ '+t+'</p>';}).join('');
  document.getElementById('results').classList.remove('hidden');
}
</script>`);
}

function generateCompBenchmarker(artifact: any): string {
  return wrapPage(artifact.title, "Benchmarking Tool", `
<div class="hero"><h1>${artifact.title}</h1><p>${artifact.description || ""}</p></div>
<div class="main">
  <div class="card">
    <h3>Your Compensation Details</h3>
    <div class="grid-2">
      <div class="form-group"><label>Region</label><select id="region"><option value="west">West Coast</option><option value="south">South</option><option value="midwest">Midwest</option><option value="northeast">Northeast</option></select></div>
      <div class="form-group"><label>Role</label><select id="role"><option value="tech">HVAC Technician</option><option value="senior">Senior Technician</option><option value="lead">Lead / Foreman</option><option value="installer">Installer</option></select></div>
      <div class="form-group"><label>Current Hourly Rate ($)</label><input type="number" id="rate" value="28"></div>
      <div class="form-group"><label>Years Experience</label><input type="number" id="exp" value="5"></div>
    </div>
    <button class="btn" onclick="benchmark()">Compare to Market</button>
    <div id="results" class="hidden"></div>
  </div>
  ${LEAD_FORM_HTML}
</div>
<script>
var data={west:{tech:[24,32],senior:[30,40],lead:[35,48],installer:[22,30]},south:{tech:[20,28],senior:[26,35],lead:[30,42],installer:[18,26]},midwest:{tech:[22,30],senior:[28,37],lead:[32,44],installer:[20,28]},northeast:{tech:[26,35],senior:[32,42],lead:[38,52],installer:[24,32]}};
function benchmark(){
  var r=document.getElementById('region').value,ro=document.getElementById('role').value;
  var rate=+document.getElementById('rate').value||0,exp=+document.getElementById('exp').value||0;
  var range=data[r][ro];
  var adj=exp>10?1.1:exp>5?1.05:1;
  var low=Math.round(range[0]*adj),high=Math.round(range[1]*adj);
  var mid=Math.round((low+high)/2);
  var pos=rate<low?'below':rate>high?'above':'within';
  var cls=pos==='below'?'bad':pos==='above'?'good':'warn';
  var annual=Math.round(rate*2080);
  document.getElementById('results').innerHTML='<div class="grid-2" style="margin-top:1rem;"><div class="stat-card"><div class="value '+cls+'">$'+rate+'/hr</div><div class="label">'+pos.toUpperCase()+' Market Range</div></div><div class="stat-card"><div class="value">$'+low+' – $'+high+'</div><div class="label">Market Range</div></div></div><div class="result" style="margin-top:1rem;"><div class="result-row"><span class="result-label">Your Annual (est.)</span><span class="result-value">$'+annual.toLocaleString()+'</span></div><div class="result-row"><span class="result-label">Market Midpoint</span><span class="result-value">$'+mid+'/hr ($'+(mid*2080).toLocaleString()+'/yr)</span></div><div class="result-row"><span class="result-label">Recommendation</span><span class="result-value" style="font-size:0.8rem;font-weight:400;text-align:right;max-width:60%;">'+(pos==='below'?'Your rate is below market. Risk of losing this role to competitors. Consider adjusting to at least $'+low+'/hr.':pos==='above'?'Above market — strong retention position. Ensure performance justifies the premium.':'Within market range. Competitive but room to differentiate with benefits, training, or bonuses.')+'</span></div></div>';
  document.getElementById('results').classList.remove('hidden');
}
</script>`);
}

function generateInsuranceVerification(artifact: any): string {
  return wrapPage(artifact.title, "Interactive Guide", `
<div class="hero"><h1>${artifact.title}</h1><p>${artifact.description || ""}</p></div>
<div class="main">
  <div class="card">
    <h3>Estimate Your Verification Bottleneck</h3>
    <div class="grid-2">
      <div class="form-group"><label>Patients / Day</label><input type="number" id="patients" value="30"></div>
      <div class="form-group"><label>Minutes per Verification</label><input type="number" id="minutes" value="12"></div>
      <div class="form-group"><label>Front Desk Staff</label><input type="number" id="staff" value="2"></div>
      <div class="form-group"><label>Staff Hourly Rate ($)</label><input type="number" id="rate" value="22"></div>
    </div>
    <button class="btn" onclick="calcVerification()">Calculate Bottleneck</button>
    <div id="results" class="hidden"></div>
  </div>
  <div class="card">
    <h3>Automation Readiness Checklist</h3>
    <div style="font-size:0.85rem;line-height:2;color:var(--muted);">
      <label style="display:block;cursor:pointer;"><input type="checkbox" style="margin-right:0.5rem;"> Practice management system with API access</label>
      <label style="display:block;cursor:pointer;"><input type="checkbox" style="margin-right:0.5rem;"> Electronic eligibility verification enabled with payers</label>
      <label style="display:block;cursor:pointer;"><input type="checkbox" style="margin-right:0.5rem;"> Standard insurance information form (digital)</label>
      <label style="display:block;cursor:pointer;"><input type="checkbox" style="margin-right:0.5rem;"> Staff trained on batch verification workflows</label>
      <label style="display:block;cursor:pointer;"><input type="checkbox" style="margin-right:0.5rem;"> Real-time benefits check at scheduling</label>
    </div>
  </div>
  ${LEAD_FORM_HTML}
</div>
<script>
function calcVerification(){
  var p=+document.getElementById('patients').value||0,m=+document.getElementById('minutes').value||0;
  var s=+document.getElementById('staff').value||1,r=+document.getElementById('rate').value||0;
  var totalMin=p*m,hours=Math.round(totalMin/60*10)/10;
  var hoursPerStaff=Math.round(hours/s*10)/10;
  var dailyCost=Math.round(hours*r);
  var annualCost=dailyCost*250;
  var automated=Math.round(totalMin*0.2/60*10)/10;
  var savings=Math.round(annualCost*0.8);
  document.getElementById('results').innerHTML='<div class="grid-2" style="margin-top:1rem;"><div class="stat-card"><div class="value warn">'+hours+'h</div><div class="label">Daily Hours on Verification</div></div><div class="stat-card"><div class="value bad">$'+annualCost.toLocaleString()+'</div><div class="label">Annual Verification Cost</div></div></div><div class="result" style="margin-top:1rem;"><div class="result-row"><span class="result-label">Hours per staff member / day</span><span class="result-value">'+hoursPerStaff+'h</span></div><div class="result-row"><span class="result-label">With 80% automation</span><span class="result-value good">'+automated+'h / day</span></div><div class="result-row"><span class="result-label">Potential annual savings</span><span class="result-value good">$'+savings.toLocaleString()+'</span></div></div>';
  document.getElementById('results').classList.remove('hidden');
}
</script>`);
}

function generateDefaultLeadMagnet(artifact: any): string {
  return wrapPage(artifact.title, artifact.artifactType || "Lead Magnet", `
<div class="hero"><h1>${artifact.title}</h1><p>${artifact.description || ""}</p></div>
<div class="main">
  <div class="card" style="text-align:center;">
    <p style="color:var(--muted);font-size:0.9rem;line-height:1.6;">This interactive tool is being prepared by the NAITIVE AI Asset Factory. Enter your email below to get notified when it's ready.</p>
  </div>
  ${LEAD_FORM_HTML}
</div>`);
}
