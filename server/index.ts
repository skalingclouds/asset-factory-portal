import "./env";
import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes";
import { serveStatic } from "./static";
import { createServer } from "http";
import cors from "cors";
import rateLimit from "express-rate-limit";
import { storage, storageReady } from "./storage";
import { runPipeline } from "./pipeline";
import { researchProviderStatus } from "./research";

export const app = express();
const httpServer = createServer(app);

declare module "http" {
  interface IncomingMessage {
    rawBody: unknown;
  }
}

// CORS — allow same-origin + Vercel deployments for AI widget callbacks
app.use(cors({
  origin: (origin, cb) => {
    if (!origin || origin.endsWith(".vercel.app") || origin.startsWith("http://localhost")) {
      cb(null, true);
    } else {
      cb(null, false);
    }
  },
  methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
}));

// Protect mutation and AI callback endpoints without throttling dashboard polling
// or prospect-facing preview pages.
app.use(rateLimit({
  windowMs: 60_000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.method === "GET" || req.method === "HEAD" || req.method === "OPTIONS",
}));

app.use(
  express.json({
    verify: (req, _res, buf) => {
      req.rawBody = buf;
    },
  }),
);

app.use(express.urlencoded({ extended: false }));

export function log(message: string, source = "express") {
  const formattedTime = new Date().toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });

  console.log(`${formattedTime} [${source}] ${message}`);
}

app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }

      log(logLine);
    }
  });

  next();
});

export const appReady = (async () => {
  await storageReady;
  await registerRoutes(httpServer, app);

  app.use((err: any, _req: Request, res: Response, next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";

    console.error("Internal Server Error:", err);

    if (res.headersSent) {
      return next(err);
    }

    return res.status(status).json({ message });
  });

  // importantly only setup vite in development and after
  // setting up all the other routes so the catch-all route
  // doesn't interfere with the other routes
  if (process.env.NODE_ENV === "production" && !process.env.VERCEL) {
    serveStatic(app);
  } else if (process.env.NODE_ENV !== "production") {
    const { setupVite } = await import("./vite");
    await setupVite(httpServer, app);
  }

  // ALWAYS serve the app on the port specified in the environment variable PORT
  // Other ports are firewalled. Default to 5000 if not specified.
  // this serves both the API and the client.
  // It is the only port that is not firewalled.
  if (!process.env.VERCEL) {
    const port = parseInt(process.env.PORT || "5000", 10);
    httpServer.listen(
      {
        port,
        host: "0.0.0.0",
      },
      () => {
        log(`serving on port ${port}`);
        logEnvSummary();
        resumeStuckRuns().catch((err) => log(`resumeStuckRuns error: ${err?.message || err}`, "resume"));
      },
    );
  } else {
    logEnvSummary();
    resumeStuckRuns().catch((err) => log(`resumeStuckRuns error: ${err?.message || err}`, "resume"));
  }
})();

function mask(value: string | undefined): string {
  if (!value) return "MISSING";
  if (value.length <= 8) return `set (${value.length} chars)`;
  return `set (${value.slice(0, 4)}…${value.slice(-2)})`;
}

function logEnvSummary() {
  log(`env: ANTHROPIC_API_KEY=${mask(process.env.ANTHROPIC_API_KEY)}`, "env");
  log(`env: VERCEL_TOKEN=${mask(process.env.VERCEL_TOKEN)}`, "env");
  log(`env: VERCEL_TEAM_ID=${process.env.VERCEL_TEAM_ID ? "set" : "unset"}`, "env");
  log(`env: API_BASE_URL=${process.env.API_BASE_URL || "http://localhost:5000"}`, "env");
  log(`env: API_BASE_PROD_URL=${process.env.API_BASE_PROD_URL || "unset"}`, "env");
  log(`env: research provider: ${researchProviderStatus()}`, "env");
}

async function resumeStuckRuns() {
  try {
    const repaired = await storage.repairLegacyArtifactCopy();
    if (repaired.updated > 0) log(`repaired legacy artifact copy: updated=${repaired.updated}`, "startup");
    const reconciled = await storage.reconcileStaleRuns();
    if (reconciled.completed.length || reconciled.failed.length) {
      log(
        `reconciled stale runs: completed=${reconciled.completed.length}, failed=${reconciled.failed.length}`,
        "resume",
      );
    }
    const all = await storage.listRuns();
    const stuck = all.filter(
      (r) =>
        (r.status === "ideation" || r.currentStage === "ideation") &&
        (r.artifactsProduced ?? 0) === 0 &&
        (r.errorCount ?? 0) === 0 &&
        !r.completedAt,
    );
    if (stuck.length === 0) {
      log(`no stuck runs to resume`, "resume");
      return;
    }
    log(`found ${stuck.length} stuck run(s); resuming in background`, "resume");
    (async () => {
      for (const r of stuck) {
        try {
          log(`resuming ${r.runId}`, "resume");
          await runPipeline(r.runId);
          log(`resumed ${r.runId} complete`, "resume");
        } catch (err: any) {
          log(`resume failed for ${r.runId}: ${err?.message || err}`, "resume");
          try {
            await storage.updateRun(r.runId, {
              status: "failed",
              errorCount: (r.errorCount ?? 0) + 1,
            } as any);
          } catch {}
        }
      }
    })();
  } catch (err: any) {
    log(`resumeStuckRuns error: ${err?.message || err}`, "resume");
  }
}
