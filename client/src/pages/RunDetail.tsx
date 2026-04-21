import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useRoute, Link } from "wouter";
import { Skeleton } from "@/components/ui/skeleton";
import StatusBadge from "@/components/StatusBadge";
import NicheBadge from "@/components/NicheBadge";
import AssetTypeBadge from "@/components/AssetTypeBadge";
import RunTimeline from "@/components/RunTimeline";
import EmptyState from "@/components/EmptyState";
import PageHeader from "@/components/PageHeader";
import { formatRelativeTime, formatDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Timer, AlertTriangle } from "lucide-react";
import type { Run, Idea, Artifact } from "@shared/schema";

export default function RunDetail() {
  const [, params] = useRoute("/runs/:id");
  const runId = params?.id || "";

  const { data: run, isLoading } = useQuery<Run>({
    queryKey: ["/api/runs", runId],
    queryFn: async () => {
      const res = await apiRequest("GET", `/api/runs/${runId}`);
      return res.json();
    },
    enabled: !!runId,
    refetchInterval: (q) => {
      const r = q.state.data as Run | undefined;
      if (!r) return 3000;
      const terminal = r.status === "complete" || r.status === "failed";
      return terminal ? false : 3000;
    },
  });

  const isActive = !!run && run.status !== "complete" && run.status !== "failed";

  const { data: ideas } = useQuery<Idea[]>({
    queryKey: ["/api/ideas", "runId", runId],
    queryFn: async () => {
      const res = await apiRequest("GET", `/api/ideas?runId=${runId}`);
      return res.json();
    },
    enabled: !!runId,
    refetchInterval: isActive ? 3000 : false,
  });

  const { data: allArtifacts } = useQuery<Artifact[]>({
    queryKey: ["/api/artifacts"],
    refetchInterval: isActive ? 3000 : false,
  });

  const runArtifacts = allArtifacts?.filter(a => a.runId === runId) || [];

  if (isLoading) {
    return (
      <div>
        <Skeleton className="h-8 w-48 mb-4" />
        <Skeleton className="h-48 rounded-lg" />
      </div>
    );
  }

  if (!run) {
    return <EmptyState title="Run not found" />;
  }

  const durationMs = run.completedAt
    ? new Date(run.completedAt).getTime() - new Date(run.startedAt).getTime()
    : Date.now() - new Date(run.startedAt).getTime();
  const durationMin = Math.round(durationMs / 60000);

  return (
    <div>
      <div className="mb-4">
        <Link href="/runs">
          <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground -ml-2" data-testid="button-back">
            <ArrowLeft className="h-4 w-4 mr-1" />
            Back to Runs
          </Button>
        </Link>
      </div>

      <PageHeader title={run.runId} />

      {/* Metadata Card */}
      <div className="rounded-lg border border-[hsl(0_0%_10%)] bg-card p-4 mb-6">
        <div className="flex items-center gap-3 mb-4">
          <StatusBadge status={run.status} />
          <NicheBadge nicheId={run.nicheId} />
          <span className="text-xs text-muted-foreground ml-auto">
            Started {formatDate(run.startedAt)}
          </span>
        </div>

        {/* Timeline */}
        <div className="mb-4">
          <RunTimeline currentStage={run.currentStage} status={run.status} />
        </div>

        {(run.errorCount ?? 0) > 0 && (
          <div className="mb-4 rounded-md border border-amber-500/20 bg-amber-500/10 px-3 py-2 text-xs text-amber-300 flex items-start gap-2">
            <AlertTriangle className="h-4 w-4 mt-0.5 flex-shrink-0" />
            <div>
              <div className="font-medium text-amber-200">Pipeline filtered or deferred some work</div>
              <div className="text-amber-300/80">This run rejected or deferred {run.errorCount} idea{(run.errorCount ?? 0) === 1 ? "" : "s"} during gating/review. Check the ideas list and memory log for details.</div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <div>
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-0.5">Artifacts</div>
            <div className="text-lg font-semibold tabular-nums">{run.artifactsProduced}/{run.maxArtifacts}</div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-0.5">Errors</div>
            <div className={`text-lg font-semibold tabular-nums ${(run.errorCount ?? 0) > 0 ? "text-red-400" : ""}`}>
              {run.errorCount}
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-0.5">Duration</div>
            <div className="text-lg font-semibold tabular-nums flex items-center gap-1">
              <Timer className="h-4 w-4 text-muted-foreground" />
              {durationMin}m
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-0.5">Ideas</div>
            <div className="text-lg font-semibold tabular-nums">{ideas?.length || 0}</div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-0.5">Stage</div>
            <div className="text-sm text-foreground capitalize">{run.currentStage}</div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Ideas */}
        <div>
          <h3 className="text-sm font-semibold text-foreground mb-3">Ideas ({ideas?.length || 0})</h3>
          <div className="space-y-2">
            {!ideas || ideas.length === 0 ? (
              <EmptyState title="No ideas yet" />
            ) : (
              ideas.map((idea) => (
                <div
                  key={idea.ideaId}
                  data-testid={`idea-card-${idea.ideaId}`}
                  className="rounded-lg border border-[hsl(0_0%_10%)] bg-card p-3"
                >
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <span className="text-sm font-medium text-foreground">{idea.workingTitle}</span>
                    <StatusBadge status={idea.status} />
                  </div>
                  <div className="flex items-center gap-2 mb-2">
                    <AssetTypeBadge type={idea.assetType} />
                    {idea.gateDecision && <StatusBadge status={idea.gateDecision} />}
                  </div>
                  {idea.problemStatement && (
                    <p className="text-xs text-muted-foreground line-clamp-2">{idea.problemStatement}</p>
                  )}
                  <div className="flex gap-3 mt-2 text-[10px] text-muted-foreground tabular-nums">
                    {idea.businessImpactScore != null && <span>Impact: {idea.businessImpactScore}</span>}
                    {idea.noveltyScore != null && <span>Novelty: {idea.noveltyScore}</span>}
                    <span className="capitalize">{idea.buildComplexity} complexity</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Artifacts */}
        <div>
          <h3 className="text-sm font-semibold text-foreground mb-3">Artifacts ({runArtifacts.length})</h3>
          <div className="space-y-2">
            {runArtifacts.length === 0 ? (
              <EmptyState title="No artifacts yet" />
            ) : (
              runArtifacts.map((artifact) => (
                <Link key={artifact.artifactId} href={`/artifacts/${artifact.artifactId}`}>
                  <div
                    data-testid={`artifact-card-${artifact.artifactId}`}
                    className="rounded-lg border border-[hsl(0_0%_10%)] bg-card p-3 hover:bg-[hsl(0_0%_9%)] transition-colors cursor-pointer"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-sm font-medium text-foreground">{artifact.title}</span>
                      <StatusBadge status={artifact.status} />
                    </div>
                    <div className="flex items-center gap-2 mt-1 text-[10px] text-muted-foreground tabular-nums">
                      <AssetTypeBadge type={artifact.artifactType} />
                      {artifact.buildTimeMinutes != null && (
                        <span className="flex items-center gap-0.5">
                          <Timer className="h-3 w-3" />
                          {artifact.buildTimeMinutes}m
                        </span>
                      )}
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
