import {
  type Niche, type InsertNiche, niches,
  type Idea, type InsertIdea, ideas,
  type Run, type InsertRun, runs,
  type Artifact, type InsertArtifact, artifacts,
  type Review, type InsertReview, reviews,
  type AgentMemory, type InsertAgentMemory, agentMemories,
  type SkillDocument, type InsertSkillDocument, skillDocuments,
  type Deployment, type InsertDeployment, deployments,
  type Lead, type InsertLead, leads,
  type Event, type InsertEvent, events,
  type Feedback, type InsertFeedback, feedback,
} from "@shared/schema";
import { drizzle } from "drizzle-orm/better-sqlite3";
import Database from "better-sqlite3";
import { eq, and, desc, sql, count, avg, inArray } from "drizzle-orm";

const sqlite = new Database("data.db");
sqlite.pragma("journal_mode = WAL");

export const db = drizzle(sqlite);

export interface IStorage {
  // Niches
  listNiches(): Niche[];
  getNicheById(nicheId: string): Niche | undefined;
  createNiche(niche: InsertNiche): Niche;
  updateNiche(nicheId: string, data: Partial<InsertNiche>): Niche | undefined;

  // Ideas
  listIdeas(filters?: { nicheId?: string; status?: string; runId?: string }): Idea[];
  getIdeaById(ideaId: string): Idea | undefined;
  createIdea(idea: InsertIdea): Idea;
  updateIdea(ideaId: string, data: Partial<InsertIdea>): Idea | undefined;
  getIdeasByRunId(runId: string): Idea[];

  // Runs
  listRuns(filters?: { status?: string }): Run[];
  getRunById(runId: string): Run | undefined;
  createRun(run: InsertRun): Run;
  updateRun(runId: string, data: Partial<InsertRun>): Run | undefined;
  getActiveRuns(): Run[];

  // Artifacts
  listArtifacts(filters?: { niche?: string; status?: string; artifactType?: string }): Artifact[];
  getArtifactById(artifactId: string): Artifact | undefined;
  createArtifact(artifact: InsertArtifact): Artifact;
  updateArtifact(artifactId: string, data: Partial<InsertArtifact>): Artifact | undefined;

  // Reviews
  listReviewsByArtifactId(artifactId: string): Review[];
  createReview(review: InsertReview): Review;
  getPendingReviews(): Artifact[];

  // Agent Memories
  listMemoriesByAgent(agentName: string): AgentMemory[];
  listAllMemories(): AgentMemory[];
  createMemory(memory: InsertAgentMemory): AgentMemory;
  getMemoryStats(): { agentName: string; count: number }[];

  // Skill Documents
  getLatestSkillDocument(agentName: string): SkillDocument | undefined;
  listSkillDocumentsByAgent(agentName: string): SkillDocument[];
  createSkillDocument(doc: InsertSkillDocument): SkillDocument;

  // Deployments
  listDeployments(artifactId?: string): Deployment[];
  getDeploymentById(id: number): Deployment | undefined;
  getLatestDeployment(artifactId: string): Deployment | undefined;
  createDeployment(deployment: InsertDeployment): Deployment;
  updateDeployment(id: number, data: Partial<InsertDeployment>): Deployment | undefined;

  // Leads
  createLead(lead: InsertLead): Lead;
  listLeads(artifactId?: string): Lead[];

  // Events
  createEvent(event: InsertEvent): Event;

  // Feedback
  createFeedback(f: InsertFeedback): Feedback;
  listFeedbackByArtifactId(artifactId: string): Feedback[];
  listAllFeedback(): Feedback[];

  // Analytics
  getFactoryMetrics(): {
    totalArtifacts: number;
    deployedArtifacts: number;
    gatePassRate: number;
    avgBuildTime: number;
    activeRuns: number;
    pendingReviews: number;
    artifactsThisCycle: number;
  };
  getNichePerformance(): {
    nicheId: string;
    name: string;
    ideasGenerated: number;
    artifactsDeployed: number;
    passRate: number;
  }[];
}

export class DatabaseStorage implements IStorage {
  // Niches
  listNiches(): Niche[] {
    return db.select().from(niches).all();
  }

  getNicheById(nicheId: string): Niche | undefined {
    return db.select().from(niches).where(eq(niches.nicheId, nicheId)).get();
  }

  createNiche(niche: InsertNiche): Niche {
    return db.insert(niches).values(niche).returning().get();
  }

  updateNiche(nicheId: string, data: Partial<InsertNiche>): Niche | undefined {
    return db.update(niches).set(data).where(eq(niches.nicheId, nicheId)).returning().get();
  }

  // Ideas
  listIdeas(filters?: { nicheId?: string; status?: string; runId?: string }): Idea[] {
    let query = db.select().from(ideas);
    const conditions = [];
    if (filters?.nicheId) conditions.push(eq(ideas.nicheId, filters.nicheId));
    if (filters?.status) conditions.push(eq(ideas.status, filters.status));
    if (filters?.runId) conditions.push(eq(ideas.runId, filters.runId));
    if (conditions.length > 0) {
      return query.where(and(...conditions)).orderBy(desc(ideas.id)).all();
    }
    return query.orderBy(desc(ideas.id)).all();
  }

  getIdeaById(ideaId: string): Idea | undefined {
    return db.select().from(ideas).where(eq(ideas.ideaId, ideaId)).get();
  }

  createIdea(idea: InsertIdea): Idea {
    return db.insert(ideas).values(idea).returning().get();
  }

  updateIdea(ideaId: string, data: Partial<InsertIdea>): Idea | undefined {
    return db.update(ideas).set(data).where(eq(ideas.ideaId, ideaId)).returning().get();
  }

  getIdeasByRunId(runId: string): Idea[] {
    return db.select().from(ideas).where(eq(ideas.runId, runId)).all();
  }

  // Runs
  listRuns(filters?: { status?: string }): Run[] {
    if (filters?.status) {
      return db.select().from(runs).where(eq(runs.status, filters.status)).orderBy(desc(runs.id)).all();
    }
    return db.select().from(runs).orderBy(desc(runs.id)).all();
  }

  getRunById(runId: string): Run | undefined {
    return db.select().from(runs).where(eq(runs.runId, runId)).get();
  }

  createRun(run: InsertRun): Run {
    return db.insert(runs).values(run).returning().get();
  }

  updateRun(runId: string, data: Partial<InsertRun>): Run | undefined {
    return db.update(runs).set(data).where(eq(runs.runId, runId)).returning().get();
  }

  getActiveRuns(): Run[] {
    return db.select().from(runs).where(
      and(
        sql`${runs.status} NOT IN ('complete', 'failed')`
      )
    ).orderBy(desc(runs.id)).all();
  }

  // Artifacts
  listArtifacts(filters?: { niche?: string; status?: string; artifactType?: string }): Artifact[] {
    const conditions = [];
    if (filters?.niche) conditions.push(eq(artifacts.niche, filters.niche));
    if (filters?.status) conditions.push(eq(artifacts.status, filters.status));
    if (filters?.artifactType) conditions.push(eq(artifacts.artifactType, filters.artifactType));
    if (conditions.length > 0) {
      return db.select().from(artifacts).where(and(...conditions)).orderBy(desc(artifacts.id)).all();
    }
    return db.select().from(artifacts).orderBy(desc(artifacts.id)).all();
  }

  getArtifactById(artifactId: string): Artifact | undefined {
    return db.select().from(artifacts).where(eq(artifacts.artifactId, artifactId)).get();
  }

  createArtifact(artifact: InsertArtifact): Artifact {
    return db.insert(artifacts).values(artifact).returning().get();
  }

  updateArtifact(artifactId: string, data: Partial<InsertArtifact>): Artifact | undefined {
    return db.update(artifacts).set(data).where(eq(artifacts.artifactId, artifactId)).returning().get();
  }

  // Reviews
  listReviewsByArtifactId(artifactId: string): Review[] {
    return db.select().from(reviews).where(eq(reviews.artifactId, artifactId)).orderBy(desc(reviews.id)).all();
  }

  createReview(review: InsertReview): Review {
    return db.insert(reviews).values(review).returning().get();
  }

  getPendingReviews(): Artifact[] {
    return db.select().from(artifacts).where(
      sql`${artifacts.status} IN ('review', 'needs_human_review')`
    ).orderBy(desc(artifacts.id)).all();
  }

  // Agent Memories
  listMemoriesByAgent(agentName: string): AgentMemory[] {
    return db.select().from(agentMemories).where(eq(agentMemories.agentName, agentName)).orderBy(desc(agentMemories.id)).all();
  }

  listAllMemories(): AgentMemory[] {
    return db.select().from(agentMemories).orderBy(desc(agentMemories.id)).all();
  }

  createMemory(memory: InsertAgentMemory): AgentMemory {
    return db.insert(agentMemories).values(memory).returning().get();
  }

  getMemoryStats(): { agentName: string; count: number }[] {
    return db.select({
      agentName: agentMemories.agentName,
      count: count(),
    }).from(agentMemories).groupBy(agentMemories.agentName).all();
  }

  // Skill Documents
  getLatestSkillDocument(agentName: string): SkillDocument | undefined {
    return db.select().from(skillDocuments)
      .where(eq(skillDocuments.agentName, agentName))
      .orderBy(desc(skillDocuments.cycleNumber))
      .get();
  }

  listSkillDocumentsByAgent(agentName: string): SkillDocument[] {
    return db.select().from(skillDocuments)
      .where(eq(skillDocuments.agentName, agentName))
      .orderBy(desc(skillDocuments.cycleNumber))
      .all();
  }

  createSkillDocument(doc: InsertSkillDocument): SkillDocument {
    return db.insert(skillDocuments).values(doc).returning().get();
  }

  // Deployments
  listDeployments(artifactId?: string): Deployment[] {
    if (artifactId) {
      return db.select().from(deployments).where(eq(deployments.artifactId, artifactId)).orderBy(desc(deployments.id)).all();
    }
    return db.select().from(deployments).orderBy(desc(deployments.id)).all();
  }

  getDeploymentById(id: number): Deployment | undefined {
    return db.select().from(deployments).where(eq(deployments.id, id)).get();
  }

  getLatestDeployment(artifactId: string): Deployment | undefined {
    return db.select().from(deployments).where(eq(deployments.artifactId, artifactId)).orderBy(desc(deployments.id)).get();
  }

  createDeployment(deployment: InsertDeployment): Deployment {
    return db.insert(deployments).values(deployment).returning().get();
  }

  updateDeployment(id: number, data: Partial<InsertDeployment>): Deployment | undefined {
    return db.update(deployments).set(data).where(eq(deployments.id, id)).returning().get();
  }

  // Leads
  createLead(lead: InsertLead): Lead {
    return db.insert(leads).values(lead).returning().get();
  }

  listLeads(artifactId?: string): Lead[] {
    if (artifactId) {
      return db.select().from(leads).where(eq(leads.artifactId, artifactId)).all();
    }
    return db.select().from(leads).orderBy(desc(leads.capturedAt)).all();
  }

  // Events
  createEvent(event: InsertEvent): Event {
    return db.insert(events).values(event).returning().get();
  }

  // Feedback
  createFeedback(f: InsertFeedback): Feedback {
    return db.insert(feedback).values(f).returning().get();
  }

  listFeedbackByArtifactId(artifactId: string): Feedback[] {
    return db
      .select()
      .from(feedback)
      .where(eq(feedback.artifactId, artifactId))
      .orderBy(desc(feedback.id))
      .all();
  }

  listAllFeedback(): Feedback[] {
    return db.select().from(feedback).orderBy(desc(feedback.id)).all();
  }

  // Analytics
  getFactoryMetrics() {
    const allArtifacts = db.select().from(artifacts).all();
    const deployedArtifacts = allArtifacts.filter(a => a.status === "complete" || a.status === "deployed");
    const allIdeas = db.select().from(ideas).all();
    const passedIdeas = allIdeas.filter(i => i.gateDecision === "PASS");
    const activeRunsList = this.getActiveRuns();
    const pendingReviewsList = this.getPendingReviews();

    const buildTimes = allArtifacts
      .filter(a => a.buildTimeMinutes != null)
      .map(a => a.buildTimeMinutes!);
    const avgBuildTime = buildTimes.length > 0
      ? buildTimes.reduce((s, t) => s + t, 0) / buildTimes.length
      : 0;

    // Artifacts this cycle = from the latest active run
    const latestRun = activeRunsList[0];
    const artifactsThisCycle = latestRun ? (latestRun.artifactsProduced ?? 0) : 0;

    return {
      totalArtifacts: allArtifacts.length,
      deployedArtifacts: deployedArtifacts.length,
      gatePassRate: allIdeas.length > 0 ? (passedIdeas.length / allIdeas.length) * 100 : 0,
      avgBuildTime: Math.round(avgBuildTime * 10) / 10,
      activeRuns: activeRunsList.length,
      pendingReviews: pendingReviewsList.length,
      artifactsThisCycle,
    };
  }

  getNichePerformance() {
    const allNiches = this.listNiches();
    const allIdeas = db.select().from(ideas).all();
    const allArtifacts = db.select().from(artifacts).all();

    return allNiches.filter(n => n.status === "active").map(n => {
      const nicheIdeas = allIdeas.filter(i => i.nicheId === n.nicheId);
      const nicheArtifacts = allArtifacts.filter(a => a.niche === n.nicheId);
      const deployed = nicheArtifacts.filter(a => a.status === "complete" || a.status === "deployed");
      const passed = nicheIdeas.filter(i => i.gateDecision === "PASS");

      return {
        nicheId: n.nicheId,
        name: n.name,
        ideasGenerated: nicheIdeas.length,
        artifactsDeployed: deployed.length,
        passRate: nicheIdeas.length > 0 ? Math.round((passed.length / nicheIdeas.length) * 100) : 0,
      };
    });
  }
}

export const storage = new DatabaseStorage();

// Seed data
function seedDatabase() {
  const existing = db.select().from(niches).all();
  if (existing.length > 0) return;

  const now = new Date().toISOString();

  // Seed niches
  db.insert(niches).values({
    nicheId: "niche-001",
    name: "Dental Practices",
    description: "Lead magnets for dental offices, orthodontists, and oral health professionals targeting patient acquisition and retention.",
    priority: 1,
    status: "active",
    targetPersonas: JSON.stringify(["Practice Owner/Dentist", "Office Manager", "Dental Marketing Coordinator"]),
    knownPainPoints: JSON.stringify([
      "Patient no-shows and cancellations",
      "New patient acquisition cost too high",
      "Insurance verification bottlenecks",
      "Staff turnover in front desk roles",
      "Online reviews management",
      "Treatment plan acceptance rates below 60%"
    ]),
    jargonGlossary: JSON.stringify({
      "PPO": "Preferred Provider Organization",
      "CDT": "Code on Dental Procedures and Nomenclature",
      "UCR": "Usual, Customary, and Reasonable fees",
      "HIPAA": "Health Insurance Portability and Accountability Act",
      "Case acceptance": "Percentage of patients who proceed with recommended treatment"
    }),
    complianceNotes: JSON.stringify(["HIPAA compliance required", "Cannot make specific health claims", "Must include proper disclaimers"]),
    createdAt: now,
  }).run();

  db.insert(niches).values({
    nicheId: "niche-002",
    name: "HVAC Contractors",
    description: "Assets for heating, ventilation, and air conditioning businesses focused on residential and commercial service lead generation.",
    priority: 2,
    status: "active",
    targetPersonas: JSON.stringify(["HVAC Business Owner", "Service Manager", "Dispatch Coordinator"]),
    knownPainPoints: JSON.stringify([
      "Seasonal revenue fluctuations",
      "Technician recruitment and retention",
      "Emergency call routing inefficiency",
      "Maintenance agreement renewal rates",
      "Competing on price vs. service quality",
      "Estimating job costs accurately"
    ]),
    jargonGlossary: JSON.stringify({
      "SEER": "Seasonal Energy Efficiency Ratio",
      "AFUE": "Annual Fuel Utilization Efficiency",
      "HSPF": "Heating Seasonal Performance Factor",
      "Load calc": "Manual J calculation for sizing equipment",
      "Flat rate": "Fixed pricing model vs time-and-material"
    }),
    complianceNotes: JSON.stringify(["EPA Section 608 certification references", "State licensing requirements vary"]),
    createdAt: now,
  }).run();

  db.insert(niches).values({
    nicheId: "niche-003",
    name: "Legal Services",
    description: "Lead generation assets for law firms, solo practitioners, and legal service companies targeting client acquisition.",
    priority: 1,
    status: "active",
    targetPersonas: JSON.stringify(["Managing Partner", "Solo Practitioner", "Legal Marketing Director", "Intake Coordinator"]),
    knownPainPoints: JSON.stringify([
      "Client intake qualification inefficiency",
      "High cost per lead from paid advertising",
      "Referral pipeline inconsistency",
      "Competing with legal tech disruptors",
      "Retainer billing vs. flat fee pressure",
      "Client communication expectations"
    ]),
    jargonGlossary: JSON.stringify({
      "Intake": "Initial client screening and onboarding process",
      "Matter": "A specific legal case or project",
      "Billable hour": "Time spent on client work that can be charged",
      "Retainer": "Advance payment for legal services",
      "CLE": "Continuing Legal Education"
    }),
    complianceNotes: JSON.stringify(["Cannot guarantee outcomes", "State bar advertising rules apply", "Attorney-client privilege disclaimers needed"]),
    createdAt: now,
  }).run();

  // Seed runs
  // run-001: Dental, complete — finished 3 days ago
  db.insert(runs).values({
    runId: "run-001",
    nicheId: "niche-001",
    status: "complete",
    currentStage: "complete",
    maxArtifacts: 10,
    artifactsProduced: 4,
    errorCount: 1,
    startedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
    completedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
  }).run();

  // run-002: HVAC, reviewing — started 6h ago, currently at reviewing stage
  db.insert(runs).values({
    runId: "run-002",
    nicheId: "niche-002",
    status: "reviewing",
    currentStage: "reviewing",
    maxArtifacts: 10,
    artifactsProduced: 2,
    errorCount: 0,
    startedAt: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(),
  }).run();

  // run-003: Legal, researching — started 30m ago
  db.insert(runs).values({
    runId: "run-003",
    nicheId: "niche-003",
    status: "researching",
    currentStage: "researching",
    maxArtifacts: 5,
    artifactsProduced: 0,
    errorCount: 0,
    startedAt: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
  }).run();

  // Seed ideas
  const ideaSeed = [
    { ideaId: "idea-001", nicheId: "niche-001", runId: "run-001", persona: "Practice Owner/Dentist", painPoint: "New patient acquisition cost too high", assetType: "widget", workingTitle: "Patient Acquisition Cost Calculator", problemStatement: "Dentists spend $200-$500 per new patient but lack visibility into true acquisition costs across channels.", valueHypothesis: "Interactive calculator showing cost-per-patient by marketing channel builds trust and captures high-intent leads.", buildComplexity: "low", businessImpactScore: 8.5, technicalFeasibilityScore: 9.0, noveltyScore: 7.0, outboundUseCase: "Cold email to dental practice owners who advertise on Google Ads", status: "deployed", iterationCount: 2, gateDecision: "PASS", gateFeedback: "Strong value proposition, clear target audience", createdAt: now },
    { ideaId: "idea-002", nicheId: "niche-001", runId: "run-001", persona: "Office Manager", painPoint: "Patient no-shows and cancellations", assetType: "document", workingTitle: "No-Show Reduction Playbook", problemStatement: "Dental practices lose $50K-$150K annually from patient no-shows.", valueHypothesis: "Actionable PDF playbook with scripts and automation templates converts office managers into qualified leads.", buildComplexity: "medium", businessImpactScore: 7.5, technicalFeasibilityScore: 8.0, noveltyScore: 6.0, outboundUseCase: "LinkedIn outreach to dental office managers", status: "gated", iterationCount: 1, gateDecision: "PASS", gateFeedback: "Good concept, needs more specific data points", createdAt: now },
    { ideaId: "idea-003", nicheId: "niche-002", runId: "run-002", persona: "HVAC Business Owner", painPoint: "Seasonal revenue fluctuations", assetType: "widget", workingTitle: "Revenue Seasonality Planner", problemStatement: "HVAC businesses experience 40-60% revenue swings between peak and off-seasons.", valueHypothesis: "Interactive planning tool helps HVAC owners smooth revenue and positions us as operational advisors.", buildComplexity: "medium", businessImpactScore: 8.0, technicalFeasibilityScore: 7.5, noveltyScore: 8.0, outboundUseCase: "Email to HVAC contractors during shoulder season", status: "in_development", iterationCount: 0, gateDecision: "PASS", gateFeedback: "Unique angle, strong resonance potential", createdAt: now },
    { ideaId: "idea-004", nicheId: "niche-002", runId: "run-002", persona: "Service Manager", painPoint: "Technician recruitment and retention", assetType: "micro-deliverable", workingTitle: "Tech Compensation Benchmarker", problemStatement: "HVAC companies struggle to set competitive pay rates and lose technicians to competitors.", valueHypothesis: "Salary benchmarking tool with regional data captures HR-focused leads.", buildComplexity: "low", businessImpactScore: 6.5, technicalFeasibilityScore: 8.5, noveltyScore: 7.5, outboundUseCase: "Outreach to HVAC companies with open job postings", status: "researched", iterationCount: 1, gateDecision: "PASS", gateFeedback: "Solid but narrow audience", createdAt: now },
    { ideaId: "idea-005", nicheId: "niche-003", runId: "run-003", persona: "Managing Partner", painPoint: "Client intake qualification inefficiency", assetType: "mini-mvp", workingTitle: "Intake Qualifier Chatbot", problemStatement: "Law firms spend 5+ hours weekly on intake calls that don't convert.", valueHypothesis: "AI-powered intake qualifier demonstrates our tech capability while solving a real pain point.", buildComplexity: "high", businessImpactScore: 9.0, technicalFeasibilityScore: 6.0, noveltyScore: 9.0, outboundUseCase: "Demo to law firm managing partners", status: "draft", iterationCount: 0, gateDecision: null, gateFeedback: null, createdAt: now },
    { ideaId: "idea-006", nicheId: "niche-001", runId: "run-001", persona: "Dental Marketing Coordinator", painPoint: "Online reviews management", assetType: "widget", workingTitle: "Review Response Generator", problemStatement: "Dental practices average 2.3 star reviews from unmanaged profiles.", valueHypothesis: "Tool that generates professional review responses captures marketing-focused leads.", buildComplexity: "low", businessImpactScore: 7.0, technicalFeasibilityScore: 9.0, noveltyScore: 5.0, outboundUseCase: "Email to practices with low Google ratings", status: "failed", iterationCount: 3, gateDecision: "FAIL", gateFeedback: "Too many similar tools exist, low novelty", createdAt: now },
  ];

  for (const idea of ideaSeed) {
    db.insert(ideas).values(idea).run();
  }

  // Seed artifacts
  const artifactSeed = [
    { artifactId: "art-001", ideaId: "idea-001", runId: "run-001", slug: "dental-acquisition-calculator", artifactType: "widget", title: "Patient Acquisition Cost Calculator", description: "Interactive calculator that helps dental practices understand their true cost per new patient across marketing channels.", niche: "niche-001", status: "complete", deployUrl: null, previewUrl: null, version: 2, buildTimeMinutes: 45.5, resonanceHypothesis: "Dentists obsess over ROI — a tool that quantifies acquisition cost per channel will be irresistible to share.", createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString() },
    { artifactId: "art-002", ideaId: "idea-001", runId: "run-001", slug: "no-show-playbook", artifactType: "document", title: "The $150K Problem: Dental No-Show Reduction Playbook", description: "Comprehensive guide with scripts, templates, and automation workflows for reducing patient no-shows.", niche: "niche-001", status: "complete", deployUrl: null, previewUrl: null, version: 1, buildTimeMinutes: 120.0, resonanceHypothesis: "Framing the problem in dollar terms creates urgency; actionable templates make it a must-download.", createdAt: new Date(Date.now() - 2.5 * 24 * 60 * 60 * 1000).toISOString() },
    // art-003: IN REVIEW — stays in the review queue for HITL
    { artifactId: "art-003", ideaId: "idea-003", runId: "run-002", slug: "hvac-revenue-planner", artifactType: "widget", title: "HVAC Revenue Seasonality Planner", description: "Planning tool that helps HVAC businesses forecast and smooth seasonal revenue fluctuations.", niche: "niche-002", status: "review", deployUrl: null, previewUrl: null, version: 1, buildTimeMinutes: 68.0, resonanceHypothesis: "Off-season anxiety is a universal HVAC pain — a planning tool that shows the path to stable revenue will convert.", createdAt: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString() },
    { artifactId: "art-004", ideaId: "idea-004", runId: "run-002", slug: "hvac-comp-benchmarker", artifactType: "micro-deliverable", title: "HVAC Tech Compensation Benchmarker", description: "Regional salary benchmarking tool for HVAC technician roles.", niche: "niche-002", status: "building", deployUrl: null, previewUrl: null, version: 1, buildTimeMinutes: null, resonanceHypothesis: "Hiring pain is acute in trades — data-driven comp guidance is highly valuable.", createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString() },
    { artifactId: "art-005", ideaId: "idea-001", runId: "run-001", slug: "dental-treatment-acceptance", artifactType: "widget", title: "Treatment Acceptance Rate Optimizer", description: "Interactive assessment that helps dental practices identify gaps in their treatment presentation process.", niche: "niche-001", status: "complete", deployUrl: null, previewUrl: null, version: 1, buildTimeMinutes: 55.0, resonanceHypothesis: "Case acceptance is a top 3 metric for every dentist — diagnostic tools in this area will resonate.", createdAt: new Date(Date.now() - 1.5 * 24 * 60 * 60 * 1000).toISOString() },
    { artifactId: "art-006", ideaId: "idea-006", runId: "run-001", slug: "review-response-gen", artifactType: "widget", title: "Review Response Generator", description: "AI-powered tool for generating professional responses to patient reviews.", niche: "niche-001", status: "failed", deployUrl: null, previewUrl: null, version: 1, buildTimeMinutes: 30.0, resonanceHypothesis: "Low novelty — many free alternatives exist.", createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString() },
    // art-007: NEW — needs_human_review, dental, widget — awaiting human approval
    { artifactId: "art-007", ideaId: "idea-001", runId: "run-001", slug: "insurance-verification-guide", artifactType: "widget", title: "Insurance Verification Automation Guide", description: "Step-by-step interactive guide helping dental offices automate insurance verification workflows to reduce front-desk bottlenecks.", niche: "niche-001", status: "needs_human_review", deployUrl: null, previewUrl: null, version: 1, buildTimeMinutes: 52.0, resonanceHypothesis: "Insurance verification is a top-3 time sink for dental front desk — automation guidance converts practice managers.", createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString() },
  ];

  for (const artifact of artifactSeed) {
    db.insert(artifacts).values(artifact).run();
  }

  // Seed reviews
  // art-001: qa-agent approved (ship) — polish 92
  db.insert(reviews).values({
    artifactId: "art-001", reviewerAgent: "qa-agent", decision: "ship",
    findings: JSON.stringify(["Clean UI", "Fast load time", "Mobile responsive", "Clear value proposition"]),
    requiredChanges: null, polishScore: 92, clearIn30Seconds: 1,
    createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
  }).run();

  // art-002: qa-agent sent back (revise) first, then approved (ship) — polish 75 then 88
  db.insert(reviews).values({
    artifactId: "art-002", reviewerAgent: "qa-agent", decision: "revise",
    findings: JSON.stringify(["Good content structure", "Missing data citations", "PDF formatting needs work"]),
    requiredChanges: JSON.stringify(["Add source citations for statistics", "Fix page break in section 3"]),
    polishScore: 75, clearIn30Seconds: 1,
    createdAt: new Date(Date.now() - 2.5 * 24 * 60 * 60 * 1000).toISOString(),
  }).run();

  db.insert(reviews).values({
    artifactId: "art-002", reviewerAgent: "qa-agent", decision: "ship",
    findings: JSON.stringify(["Citations added", "Formatting fixed", "Professional quality"]),
    requiredChanges: null, polishScore: 88, clearIn30Seconds: 1,
    createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
  }).run();

  // art-005: qa-agent approved (ship) — polish 85
  db.insert(reviews).values({
    artifactId: "art-005", reviewerAgent: "qa-agent", decision: "ship",
    findings: JSON.stringify(["Clear assessment flow", "Good mobile layout", "Actionable recommendations"]),
    requiredChanges: null, polishScore: 85, clearIn30Seconds: 1,
    createdAt: new Date(Date.now() - 1.5 * 24 * 60 * 60 * 1000).toISOString(),
  }).run();

  // art-006: qa-agent rejected — polish 40
  db.insert(reviews).values({
    artifactId: "art-006", reviewerAgent: "qa-agent", decision: "reject",
    findings: JSON.stringify(["Too many free alternatives exist", "No unique value proposition", "Low differentiation"]),
    requiredChanges: null, polishScore: 40, clearIn30Seconds: 0,
    createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
  }).run();

  // art-003: qa-agent review with specific feedback (revise) — but art-003 stays in "review" status
  // This review records QA findings but the artifact remains in the review queue for human decision
  db.insert(reviews).values({
    artifactId: "art-003", reviewerAgent: "qa-agent", decision: "revise",
    findings: JSON.stringify(["NaN displayed on empty inputs", "Poor mobile layout below 768px", "Good concept and value prop", "Calculation logic has edge case bugs"]),
    requiredChanges: JSON.stringify(["Fix NaN display on empty inputs", "Add input validation for all numeric fields", "Improve mobile responsive layout", "Add loading states for calculations"]),
    polishScore: 65, clearIn30Seconds: 0,
    createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
  }).run();

  // art-007: NO reviews yet — waiting for human

  // Seed agent memories — includes denial-sourced learnings
  const memorySeed = [
    // Original operational memories
    { runId: "run-001", agentName: "ideation-agent", memoryLine: "Dental practices respond best to tools that quantify financial impact — cost calculators outperform generic content.", lessonType: "what_works", createdAt: now },
    { runId: "run-001", agentName: "ideation-agent", memoryLine: "Review response generators have too many free competitors — avoid low-novelty tool categories.", lessonType: "what_fails", createdAt: now },
    { runId: "run-001", agentName: "builder-agent", memoryLine: "Widget build times average 45-60 minutes; documents take 2x longer due to content research phase.", lessonType: "scope_insight", createdAt: now },
    { runId: "run-001", agentName: "builder-agent", memoryLine: "React + Tailwind stack produces the fastest build times for interactive widgets.", lessonType: "stack_preference", createdAt: now },
    { runId: "run-001", agentName: "qa-agent", memoryLine: "Always check for NaN display on calculator widgets — empty input handling is a common miss.", lessonType: "review_flag", createdAt: now },
    { runId: "run-002", agentName: "ideation-agent", memoryLine: "HVAC contractors are most active online during shoulder seasons (spring/fall) — time outreach accordingly.", lessonType: "niche_pattern", createdAt: now },
    { runId: "run-002", agentName: "builder-agent", memoryLine: "Vercel deployment is fastest for widget artifacts; use Cloudflare Pages for document hosting.", lessonType: "deploy_shortcut", createdAt: now },
    { runId: "run-001", agentName: "gate-agent", memoryLine: "Minimum novelty score of 6.0 should be enforced — below this, free alternatives likely exist.", lessonType: "what_works", createdAt: now },

    // Denial-sourced memories — compounding learnings from past rejections/revisions
    { runId: "run-001", agentName: "qa-agent", memoryLine: "Artifact 'Review Response Generator' rejected — saturated market with too many free tools. Gate-agent should enforce novelty > 6.0.", lessonType: "review_flag", createdAt: now },
    { runId: "run-001", agentName: "builder-agent", memoryLine: "Reflection: Review Response Generator took 30m to build but was rejected for low novelty. Lesson: validate competitive landscape before committing build time.", lessonType: "reflection", createdAt: now },
    { runId: "run-001", agentName: "builder-agent", memoryLine: "Building artifacts in categories with established free tools leads to rejection. Check 'free alternatives exist' before building.", lessonType: "what_fails", createdAt: now },
    { runId: "run-002", agentName: "qa-agent", memoryLine: "HVAC Revenue Seasonality Planner v1 sent back — NaN on empty inputs, poor mobile layout. Always test edge cases and mobile view.", lessonType: "review_flag", createdAt: now },
    { runId: "run-002", agentName: "builder-agent", memoryLine: "Revenue Seasonality Planner needed revision for NaN handling and mobile. Add input validation and responsive checks to build checklist.", lessonType: "reflection", createdAt: now },
  ];

  for (const mem of memorySeed) {
    db.insert(agentMemories).values(mem).run();
  }

  // Seed skill documents
  db.insert(skillDocuments).values({
    agentName: "builder-agent",
    cycleNumber: 1,
    content: JSON.stringify({
      summary: "First production cycle complete. 4 artifacts built, 3 deployed successfully.",
      lessons: [
        "Interactive widgets have highest engagement potential",
        "Document artifacts need dedicated research phase",
        "Mobile-first design reduces revision cycles"
      ],
      stackNotes: "React + Tailwind CSS + Vite is the optimal stack for widget artifacts. Next cycle: experiment with Svelte for simpler widgets.",
      qualityThresholds: { minPolishScore: 80, maxBuildTimeMinutes: 120 }
    }),
    createdAt: now,
  }).run();
}

seedDatabase();
