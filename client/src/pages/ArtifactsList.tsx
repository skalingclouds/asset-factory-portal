import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import StatusBadge from "@/components/StatusBadge";
import NicheBadge from "@/components/NicheBadge";
import AssetTypeBadge from "@/components/AssetTypeBadge";
import EmptyState from "@/components/EmptyState";
import PageHeader from "@/components/PageHeader";
import { formatRelativeTime } from "@/lib/utils";
import { Link } from "wouter";
import { Timer, Package, ExternalLink, Rocket } from "lucide-react";
import type { Artifact, Niche } from "@shared/schema";

export default function ArtifactsList() {
  const [nicheFilter, setNicheFilter] = useState<string>("all");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const queryParams = new URLSearchParams();
  if (nicheFilter !== "all") queryParams.set("niche", nicheFilter);
  if (statusFilter !== "all") queryParams.set("status", statusFilter);
  if (typeFilter !== "all") queryParams.set("type", typeFilter);

  const qs = queryParams.toString();
  const url = `/api/artifacts${qs ? `?${qs}` : ""}`;

  const { data: niches } = useQuery<Niche[]>({
    queryKey: ["/api/niches"],
    queryFn: async () => {
      const res = await apiRequest("GET", "/api/niches");
      return res.json();
    },
  });

  const { data: artifacts, isLoading } = useQuery<Artifact[]>({
    queryKey: ["/api/artifacts", nicheFilter, typeFilter, statusFilter],
    queryFn: async () => {
      const res = await apiRequest("GET", url);
      return res.json();
    },
  });

  return (
    <div>
      <PageHeader title="Artifacts" description="All manufactured lead magnet assets" />

      {/* Filters */}
      <div className="flex items-center gap-3 mb-6">
        <Select value={nicheFilter} onValueChange={setNicheFilter}>
          <SelectTrigger data-testid="filter-niche" className="w-[140px] h-8 text-xs bg-card border-[hsl(0_0%_10%)]">
            <SelectValue placeholder="Niche" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Niches</SelectItem>
            {(niches || []).map((niche) => (
              <SelectItem key={niche.nicheId} value={niche.nicheId}>{niche.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger data-testid="filter-type" className="w-[160px] h-8 text-xs bg-card border-[hsl(0_0%_10%)]">
            <SelectValue placeholder="Asset Type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            <SelectItem value="widget">Widget</SelectItem>
            <SelectItem value="document">Document</SelectItem>
            <SelectItem value="mini-mvp">Mini MVP</SelectItem>
            <SelectItem value="micro-deliverable">Micro Deliverable</SelectItem>
          </SelectContent>
        </Select>

        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger data-testid="filter-status" className="w-[140px] h-8 text-xs bg-card border-[hsl(0_0%_10%)]">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="building">Building</SelectItem>
            <SelectItem value="review">Review</SelectItem>
            <SelectItem value="complete">Complete</SelectItem>
            <SelectItem value="deployed">Deployed</SelectItem>
            <SelectItem value="failed">Failed</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-48 rounded-lg" />
          ))}
        </div>
      ) : !artifacts || artifacts.length === 0 ? (
        <EmptyState icon={Package} title="No artifacts found" description="Adjust your filters or start a new factory run." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {artifacts.map((artifact) => (
            <Link key={artifact.artifactId} href={`/artifacts/${artifact.artifactId}`}>
              <div
                data-testid={`artifact-card-${artifact.artifactId}`}
                className="rounded-lg border border-[hsl(0_0%_10%)] bg-card p-4 hover:bg-[hsl(0_0%_9%)] transition-colors cursor-pointer h-full"
              >
                <div className="text-sm font-medium text-foreground mb-2 line-clamp-2">{artifact.title}</div>
                <div className="flex flex-wrap gap-1.5 mb-3">
                  <NicheBadge nicheId={artifact.niche} />
                  <AssetTypeBadge type={artifact.artifactType} />
                  <StatusBadge status={artifact.status} />
                </div>
                {artifact.description && (
                  <p className="text-xs text-muted-foreground mb-3 line-clamp-2">{artifact.description}</p>
                )}
                {artifact.resonanceHypothesis && (
                  <p className="text-[10px] text-muted-foreground/70 italic mb-3 line-clamp-2">
                    "{artifact.resonanceHypothesis}"
                  </p>
                )}
                {/* Deploy URL */}
                {artifact.deployUrl && (
                  <div className="flex items-center gap-1.5 mb-3 text-[10px]">
                    <Rocket className="h-3 w-3 text-emerald-400" />
                    <span
                      className="text-emerald-400 font-mono truncate"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        window.open(artifact.deployUrl!, "_blank");
                      }}
                      data-testid={`deploy-link-${artifact.artifactId}`}
                    >
                      {artifact.deployUrl.replace("https://", "")}
                    </span>
                    <ExternalLink className="h-2.5 w-2.5 text-emerald-400 flex-shrink-0" />
                  </div>
                )}

                <div className="flex items-center justify-between mt-auto pt-2 border-t border-[hsl(0_0%_10%)]">
                  <div className="flex items-center gap-3 text-[10px] text-muted-foreground tabular-nums">
                    {artifact.buildTimeMinutes != null && (
                      <span className="flex items-center gap-1">
                        <Timer className="h-3 w-3" />
                        {artifact.buildTimeMinutes}m
                      </span>
                    )}
                    <span>{formatRelativeTime(artifact.createdAt)}</span>
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
