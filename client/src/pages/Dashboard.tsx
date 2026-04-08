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
} from "lucide-react";
import type { Artifact, Run } from "@shared/schema";

export default function Dashboard() {
  const { data: metrics, isLoading: metricsLoading } = useQuery<{
    totalArtifacts: number;
    deployedArtifacts: number;
    gatePassRate: number;
    avgBuildTime: number;
    activeRuns: number;
    pendingReviews: number;
    artifactsThisCycle: number;
  }>({ queryKey: ["/api/metrics/factory"] });

  const { data: nichePerf, isLoading: nicheLoading } = useQuery<{
    nicheId: string;
    name: string;
    ideasGenerated: number;
    artifactsDeployed: number;
    passRate: number;
  }[]>({ queryKey: ["/api/metrics/niches"] });

  const { data: allArtifacts, isLoading: artifactsLoading } = useQuery<Artifact[]>({
    queryKey: ["/api/artifacts"],
  });

  const { data: allRuns, isLoading: runsLoading } = useQuery<Run[]>({
    queryKey: ["/api/runs"],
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
              value={`${metrics.artifactsThisCycle}/10`}
              icon={Layers}
              subtitle="Artifacts produced"
              testId="metric-this-cycle"
            />
          </>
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
