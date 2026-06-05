import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Skeleton } from "@/components/ui/skeleton";
import MetricCard from "@/components/MetricCard";
import StatusBadge from "@/components/StatusBadge";
import NicheBadge from "@/components/NicheBadge";
import RunTimeline from "@/components/RunTimeline";
import EmptyState from "@/components/EmptyState";
import PageHeader from "@/components/PageHeader";
import { formatRelativeTime } from "@/lib/utils";
import { Link } from "wouter";
import {
  Package,
  ShieldCheck,
  Timer,
  Activity,
  ClipboardCheck,
  Layers,
  Brain,
  TrendingUp,
} from "lucide-react";
import type { Artifact, Run } from "@shared/schema";

type LearningMetrics = {
  currentScore: number;
  previousScore: number;
  scoreDelta: number;
  direction: "improving" | "flat" | "regressing";
  confidence: "low" | "medium" | "high";
  currentSkillVersion: number;
  latestSkillAgent: string | null;
  newMemoriesSinceLatestSkill: number;
  agentVersions: { agentName: string; cycleNumber: number; memoryCount: number; newMemories: number }[];
  trend: { label: string; score: number; delta: number; version: number; createdAt: string }[];
};

export default function Dashboard() {
  const { data: metrics, isLoading: metricsLoading } = useQuery<{
    totalArtifacts: number;
    deployedArtifacts: number;
    gatePassRate: number;
    avgBuildTime: number;
    activeRuns: number;
    pendingReviews: number;
    artifactsThisCycle: number;
    artifactsThisCycleTarget: number;
  }>({
    queryKey: ["/api/metrics/factory"],
    refetchInterval: 3000,
  });

  const { data: nichePerf, isLoading: nicheLoading } = useQuery<{
    nicheId: string;
    name: string;
    ideasGenerated: number;
    artifactsDeployed: number;
    passRate: number;
  }[]>({
    queryKey: ["/api/metrics/niches"],
    refetchInterval: 3000,
  });

  const { data: allArtifacts, isLoading: artifactsLoading } = useQuery<Artifact[]>({
    queryKey: ["/api/artifacts"],
    refetchInterval: 3000,
  });

  const { data: allRuns, isLoading: runsLoading } = useQuery<Run[]>({
    queryKey: ["/api/runs"],
    refetchInterval: 3000,
  });

  const { data: learning, isLoading: learningLoading } = useQuery<LearningMetrics>({
    queryKey: ["/api/metrics/learning"],
    refetchInterval: 3000,
  });

  const recentArtifacts = allArtifacts?.slice(0, 5) || [];
  const activeRuns = allRuns?.filter(r => !["complete", "failed"].includes(r.status || "")) || [];

  return (
    <div>
      <PageHeader title="Dashboard" description="Asset Factory pipeline overview" />

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
        {metricsLoading ? (
          Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-lg" />
          ))
        ) : metrics ? (
          <>
            <MetricCard
              label="Complete"
              value={metrics.deployedArtifacts}
              icon={Package}
              subtitle={`${metrics.totalArtifacts} total`}
              testId="metric-complete"
            />
            <MetricCard
              label="Pass Rate"
              value={`${Math.round(metrics.gatePassRate)}%`}
              icon={ShieldCheck}
              subtitle="Gate decisions"
              testId="metric-pass-rate"
            />
            <MetricCard
              label="Avg Build"
              value={`${metrics.avgBuildTime}m`}
              icon={Timer}
              subtitle="Per artifact"
              testId="metric-avg-build"
            />
            <MetricCard
              label="Active Runs"
              value={metrics.activeRuns}
              icon={Activity}
              testId="metric-active-runs"
            />
            <MetricCard
              label="Pending Reviews"
              value={metrics.pendingReviews}
              icon={ClipboardCheck}
              testId="metric-pending-reviews"
            />
            <MetricCard
              label="This Cycle"
              value={`${metrics.artifactsThisCycle}/${metrics.artifactsThisCycleTarget || 0}`}
              icon={Layers}
              subtitle="Artifacts produced"
              testId="metric-this-cycle"
            />
          </>
        ) : null}
      </div>

      {/* Learning Loop */}
      <div className="mb-6">
        <h2 className="text-sm font-semibold text-foreground mb-3">Learning Loop</h2>
        {learningLoading ? (
          <Skeleton className="h-40 rounded-lg" />
        ) : learning ? (
          <div data-testid="learning-loop-panel" className="rounded-lg border border-[hsl(0_0%_10%)] bg-card p-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
              <div>
                <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-muted-foreground mb-1">
                  <TrendingUp className="h-3 w-3" />
                  Compass
                </div>
                <div
                  className={
                    learning.scoreDelta > 0
                      ? "text-xl font-semibold text-emerald-400 tabular-nums"
                      : learning.scoreDelta < 0
                      ? "text-xl font-semibold text-red-400 tabular-nums"
                      : "text-xl font-semibold text-foreground tabular-nums"
                  }
                  data-testid="learning-score-delta"
                >
                  {learning.scoreDelta > 0 ? "+" : ""}{learning.scoreDelta}
                </div>
                <div className="text-xs text-muted-foreground capitalize">{learning.direction}</div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">Current Score</div>
                <div className="text-xl font-semibold text-foreground tabular-nums" data-testid="learning-current-score">
                  {learning.currentScore}
                </div>
                <div className="text-xs text-muted-foreground">Prior {learning.previousScore}</div>
              </div>
              <div>
                <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-muted-foreground mb-1">
                  <Brain className="h-3 w-3" />
                  Skill Version
                </div>
                <div className="text-xl font-semibold text-foreground tabular-nums" data-testid="learning-skill-version">
                  v{learning.currentSkillVersion}
                </div>
                <div className="text-xs text-muted-foreground">{learning.latestSkillAgent || "No skill docs yet"}</div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">Pending Learning</div>
                <div className="text-xl font-semibold text-foreground tabular-nums" data-testid="learning-new-memories">
                  {learning.newMemoriesSinceLatestSkill}
                </div>
                <div className="text-xs text-muted-foreground">{learning.confidence} confidence</div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div>
                <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-2">Agent Skill Files</div>
                <div className="space-y-1.5">
                  {learning.agentVersions.map((agent) => (
                    <div key={agent.agentName} className="flex items-center gap-2 rounded-md bg-[hsl(0_0%_6%)] px-3 py-2 text-xs">
                      <span className="text-foreground">{agent.agentName}</span>
                      <span className="ml-auto text-muted-foreground tabular-nums">v{agent.cycleNumber}</span>
                      <span className="text-muted-foreground tabular-nums">{agent.memoryCount} memories</span>
                      {agent.newMemories > 0 && <span className="text-amber-300 tabular-nums">+{agent.newMemories}</span>}
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-2">Trend</div>
                <div className="space-y-1.5">
                  {learning.trend.length === 0 ? (
                    <div className="rounded-md bg-[hsl(0_0%_6%)] px-3 py-2 text-xs text-muted-foreground">
                      Synthesize memories to create the first skill-file trend point.
                    </div>
                  ) : (
                    learning.trend.map((point, index) => (
                      <div key={`${point.label}-${point.version}-${index}`} className="flex items-center gap-2 rounded-md bg-[hsl(0_0%_6%)] px-3 py-2 text-xs">
                        <span className="text-foreground">{point.label}</span>
                        <span className="text-muted-foreground tabular-nums">v{point.version}</span>
                        <span className="ml-auto text-muted-foreground tabular-nums">{point.score}</span>
                        <span className={point.delta >= 0 ? "text-emerald-400 tabular-nums" : "text-red-400 tabular-nums"}>
                          {point.delta >= 0 ? "+" : ""}{point.delta}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </div>

      {/* Niche Performance */}
      <div className="mb-6">
        <h2 className="text-sm font-semibold text-foreground mb-3">Niche Performance</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {nicheLoading ? (
            Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-28 rounded-lg" />
            ))
          ) : nichePerf?.map((niche) => (
            <div
              key={niche.nicheId}
              data-testid={`niche-card-${niche.nicheId}`}
              className="rounded-lg border border-[hsl(0_0%_10%)] bg-card p-4"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-medium text-foreground">{niche.name}</span>
                <NicheBadge nicheId={niche.nicheId} />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <div className="text-lg font-semibold text-foreground tabular-nums">{niche.ideasGenerated}</div>
                  <div className="text-[10px] text-muted-foreground">Ideas</div>
                </div>
                <div>
                  <div className="text-lg font-semibold text-foreground tabular-nums">{niche.artifactsDeployed}</div>
                  <div className="text-[10px] text-muted-foreground">Complete</div>
                </div>
                <div>
                  <div className="text-lg font-semibold text-foreground tabular-nums">{niche.passRate}%</div>
                  <div className="text-[10px] text-muted-foreground">Pass Rate</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Artifacts */}
        <div>
          <h2 className="text-sm font-semibold text-foreground mb-3">Recent Artifacts</h2>
          <div className="space-y-2">
            {artifactsLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-16 rounded-lg" />
              ))
            ) : recentArtifacts.length === 0 ? (
              <EmptyState title="No artifacts yet" description="Artifacts will appear here after factory runs." />
            ) : (
              recentArtifacts.map((artifact) => (
                <Link key={artifact.artifactId} href={`/artifacts/${artifact.artifactId}`}>
                  <div
                    data-testid={`artifact-card-${artifact.artifactId}`}
                    className="rounded-lg border border-[hsl(0_0%_10%)] bg-card p-3 hover:bg-[hsl(0_0%_9%)] transition-colors cursor-pointer"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-medium text-foreground truncate">{artifact.title}</div>
                        <div className="flex items-center gap-2 mt-1">
                          <NicheBadge nicheId={artifact.niche} />
                          <StatusBadge status={artifact.status} />
                          <span className="text-[10px] text-muted-foreground">
                            {formatRelativeTime(artifact.createdAt)}
                          </span>
                        </div>
                      </div>

                    </div>
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>

        {/* Active Runs */}
        <div>
          <h2 className="text-sm font-semibold text-foreground mb-3">Active Runs</h2>
          <div className="space-y-2">
            {runsLoading ? (
              Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-20 rounded-lg" />
              ))
            ) : activeRuns.length === 0 ? (
              <EmptyState title="No active runs" description="Start a new factory run to see progress here." />
            ) : (
              activeRuns.map((run) => (
                <Link key={run.runId} href={`/runs/${run.runId}`}>
                  <div
                    data-testid={`run-card-${run.runId}`}
                    className="rounded-lg border border-[hsl(0_0%_10%)] bg-card p-3 hover:bg-[hsl(0_0%_9%)] transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium text-foreground font-mono">{run.runId}</span>
                      <StatusBadge status={run.status} />
                    </div>
                    <RunTimeline currentStage={run.currentStage} status={run.status} />
                    <div className="flex items-center gap-3 mt-1 text-[10px] text-muted-foreground tabular-nums">
                      <span>{run.artifactsProduced}/{run.maxArtifacts} artifacts</span>
                      <span>{run.errorCount} errors</span>
                      <span>{formatRelativeTime(run.startedAt)}</span>
                    </div>
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
