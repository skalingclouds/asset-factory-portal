import { sqliteTable, text, integer, real } from "drizzle-orm/sqlite-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const niches = sqliteTable("niches", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  nicheId: text("niche_id").notNull().unique(),
  name: text("name").notNull(),
  description: text("description"),
  priority: integer("priority").default(1),
  status: text("status").default("active"),
  targetPersonas: text("target_personas"),
  knownPainPoints: text("known_pain_points"),
  jargonGlossary: text("jargon_glossary"),
  complianceNotes: text("compliance_notes"),
  createdAt: text("created_at").notNull(),
});

export const ideas = sqliteTable("ideas", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  ideaId: text("idea_id").notNull().unique(),
  nicheId: text("niche_id").notNull(),
  runId: text("run_id"),
  persona: text("persona"),
  painPoint: text("pain_point"),
  assetType: text("asset_type"),
  workingTitle: text("working_title").notNull(),
  problemStatement: text("problem_statement"),
  valueHypothesis: text("value_hypothesis"),
  buildComplexity: text("build_complexity"),
  businessImpactScore: real("business_impact_score"),
  technicalFeasibilityScore: real("technical_feasibility_score"),
  noveltyScore: real("novelty_score"),
  outboundUseCase: text("outbound_use_case"),
  status: text("status").default("draft"),
  iterationCount: integer("iteration_count").default(0),
  gateDecision: text("gate_decision"),
  gateFeedback: text("gate_feedback"),
  createdAt: text("created_at").notNull(),
});

export const runs = sqliteTable("runs", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  runId: text("run_id").notNull().unique(),
  nicheId: text("niche_id"),
  status: text("status").default("ideation"),
  currentStage: text("current_stage"),
  maxArtifacts: integer("max_artifacts").default(10),
  artifactsProduced: integer("artifacts_produced").default(0),
  errorCount: integer("error_count").default(0),
  widgetTypes: text("widget_types"),
  startedAt: text("started_at").notNull(),
  completedAt: text("completed_at"),
});

export const artifacts = sqliteTable("artifacts", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  artifactId: text("artifact_id").notNull().unique(),
  ideaId: text("idea_id"),
  runId: text("run_id"),
  slug: text("slug"),
  artifactType: text("artifact_type"),
  title: text("title").notNull(),
  description: text("description"),
  niche: text("niche"),
  status: text("status").default("building"),
  deployUrl: text("deploy_url"),
  previewUrl: text("preview_url"),
  version: integer("version").default(1),
  buildTimeMinutes: real("build_time_minutes"),
  gateMode: text("gate_mode").default("soft_gate"),
  resonanceHypothesis: text("resonance_hypothesis"),
  createdAt: text("created_at").notNull(),
});

export const reviews = sqliteTable("reviews", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  artifactId: text("artifact_id").notNull(),
  reviewerAgent: text("reviewer_agent"),
  decision: text("decision"),
  findings: text("findings"),
  requiredChanges: text("required_changes"),
  polishScore: integer("polish_score"),
  clearIn30Seconds: integer("clear_in_30_seconds"),
  createdAt: text("created_at").notNull(),
});

export const agentMemories = sqliteTable("agent_memories", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  runId: text("run_id"),
  agentName: text("agent_name").notNull(),
  memoryLine: text("memory_line").notNull(),
  lessonType: text("lesson_type"),
  createdAt: text("created_at").notNull(),
});

export const skillDocuments = sqliteTable("skill_documents", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  agentName: text("agent_name").notNull(),
  cycleNumber: integer("cycle_number").notNull(),
  content: text("content"),
  createdAt: text("created_at").notNull(),
});

export const deployments = sqliteTable("deployments", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  artifactId: text("artifact_id").notNull(),
  vercelProjectId: text("vercel_project_id"),
  vercelDeploymentId: text("vercel_deployment_id"),
  vercelProjectName: text("vercel_project_name"),
  status: text("status").default("queued"), // queued | uploading | building | ready | error
  deployUrl: text("deploy_url"),
  previewUrl: text("preview_url"),
  errorMessage: text("error_message"),
  createdAt: text("created_at").notNull(),
  completedAt: text("completed_at"),
});

export const leads = sqliteTable("leads", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  leadId: text("lead_id").notNull().unique(),
  artifactId: text("artifact_id"),
  email: text("email").notNull(),
  name: text("name"),
  company: text("company"),
  transcript: text("transcript"),
  capturedAt: text("captured_at").notNull(),
});

export const events = sqliteTable("events", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  artifactId: text("artifact_id"),
  event: text("event").notNull(),
  data: text("data"),
  ts: integer("ts"),
  createdAt: text("created_at").notNull(),
});

export const feedback = sqliteTable("feedback", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  feedbackId: text("feedback_id").notNull().unique(),
  artifactId: text("artifact_id").notNull(),
  runId: text("run_id"),
  widgetType: text("widget_type"),
  sentiment: text("sentiment"), // positive | negative | mixed
  category: text("category"),   // rendering | copy | functionality | ux | other
  message: text("message").notNull(),
  createdAt: text("created_at").notNull(),
});

// Insert schemas
export const insertNicheSchema = createInsertSchema(niches).omit({ id: true });
export const insertIdeaSchema = createInsertSchema(ideas).omit({ id: true });
export const insertRunSchema = createInsertSchema(runs).omit({ id: true });
export const insertArtifactSchema = createInsertSchema(artifacts).omit({ id: true });
export const insertReviewSchema = createInsertSchema(reviews).omit({ id: true });
export const insertAgentMemorySchema = createInsertSchema(agentMemories).omit({ id: true });
export const insertSkillDocumentSchema = createInsertSchema(skillDocuments).omit({ id: true });
export const insertDeploymentSchema = createInsertSchema(deployments).omit({ id: true });
export const insertLeadSchema = createInsertSchema(leads).omit({ id: true });
export const insertEventSchema = createInsertSchema(events).omit({ id: true });
export const insertFeedbackSchema = createInsertSchema(feedback).omit({ id: true });

// Types
export type InsertNiche = z.infer<typeof insertNicheSchema>;
export type Niche = typeof niches.$inferSelect;

export type InsertIdea = z.infer<typeof insertIdeaSchema>;
export type Idea = typeof ideas.$inferSelect;

export type InsertRun = z.infer<typeof insertRunSchema>;
export type Run = typeof runs.$inferSelect;

export type InsertArtifact = z.infer<typeof insertArtifactSchema>;
export type Artifact = typeof artifacts.$inferSelect;

export type InsertReview = z.infer<typeof insertReviewSchema>;
export type Review = typeof reviews.$inferSelect;

export type InsertAgentMemory = z.infer<typeof insertAgentMemorySchema>;
export type AgentMemory = typeof agentMemories.$inferSelect;

export type InsertSkillDocument = z.infer<typeof insertSkillDocumentSchema>;
export type SkillDocument = typeof skillDocuments.$inferSelect;

export type InsertDeployment = z.infer<typeof insertDeploymentSchema>;
export type Deployment = typeof deployments.$inferSelect;

export type InsertLead = z.infer<typeof insertLeadSchema>;
export type Lead = typeof leads.$inferSelect;

export type InsertEvent = z.infer<typeof insertEventSchema>;
export type Event = typeof events.$inferSelect;

export type InsertFeedback = z.infer<typeof insertFeedbackSchema>;
export type Feedback = typeof feedback.$inferSelect;
