import { useQuery } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import StatusBadge from "@/components/StatusBadge";
import NicheBadge from "@/components/NicheBadge";
import EmptyState from "@/components/EmptyState";
import PageHeader from "@/components/PageHeader";
import { formatRelativeTime } from "@/lib/utils";
import { Link } from "wouter";
import { Play, ExternalLink } from "lucide-react";
import type { Run } from "@shared/schema";

export default function RunsList() {
  const { data: runsList, isLoading } = useQuery<Run[]>({
    queryKey: ["/api/runs"],
    refetchInterval: (q) => {
      const list = q.state.data as Run[] | undefined;
      if (!list || list.length === 0) return false;
      const anyActive = list.some((r) => r.status !== "complete" && r.status !== "failed");
      return anyActive ? 3000 : false;
    },
  });

  return (
    <div>
      <PageHeader title="Runs" description="Factory pipeline execution history" />

      {isLoading ? (
        <Skeleton className="h-64 rounded-lg" />
      ) : !runsList || runsList.length === 0 ? (
        <EmptyState icon={Play} title="No runs yet" description="Start a new factory run to see results here." />
      ) : (
        <div className="rounded-lg border border-[hsl(0_0%_10%)] overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[hsl(0_0%_10%)] bg-[hsl(0_0%_6%)]">
                <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wider">Run ID</th>
                <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wider">Niche</th>
                <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wider">Status</th>
                <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wider">Stage</th>
                <th className="text-right px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wider">Artifacts</th>
                <th className="text-right px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wider">Filtered</th>
                <th className="text-right px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wider">Started</th>
                <th className="text-right px-4 py-2.5 text-xs font-medium text-muted-foreground uppercase tracking-wider">Details</th>
              </tr>
            </thead>
            <tbody>
              {runsList.map((run) => (
                <tr
                  key={run.runId}
                  data-testid={`row-run-${run.runId}`}
                  className="border-b border-[hsl(0_0%_10%)] last:border-0 hover:bg-[hsl(0_0%_7%)] transition-colors"
                >
                  <td className="px-4 py-3">
                    <Link href={`/runs/${run.runId}`}>
                      <span className="text-purple-400 hover:text-purple-300 font-mono text-xs cursor-pointer" data-testid={`link-run-${run.runId}`}>
                        {run.runId}
                      </span>
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    <NicheBadge nicheId={run.nicheId} />
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={run.status} />
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-xs text-muted-foreground capitalize">{run.currentStage || "—"}</span>
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-xs text-foreground">
                    {run.artifactsProduced}/{run.maxArtifacts}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-xs">
                    <span className={run.errorCount && run.errorCount > 0 ? "text-red-400" : "text-foreground"}>
                      {run.errorCount}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right text-xs text-muted-foreground">
                    {formatRelativeTime(run.startedAt)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link href={`/runs/${run.runId}`}>
                      <span className="inline-flex items-center text-xs text-purple-400 hover:text-purple-300 cursor-pointer" data-testid={`link-detail-${run.runId}`}>
                        <ExternalLink className="h-3 w-3 mr-1" />
                        View
                      </span>
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
