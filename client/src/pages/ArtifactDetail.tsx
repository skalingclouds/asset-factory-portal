import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useRoute, Link } from "wouter";
import { Skeleton } from "@/components/ui/skeleton";
import StatusBadge from "@/components/StatusBadge";
import NicheBadge from "@/components/NicheBadge";
import AssetTypeBadge from "@/components/AssetTypeBadge";
import PageHeader from "@/components/PageHeader";
import EmptyState from "@/components/EmptyState";
import { formatRelativeTime, formatDate, parseJsonSafe } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Timer, CheckCircle, XCircle, AlertTriangle, Rocket, ExternalLink, Loader2, Cloud, CloudOff, Settings, Eye, MessageSquarePlus, ThumbsUp, ThumbsDown, MinusCircle } from "lucide-react";
import type { Artifact, Review, Deployment, Feedback } from "@shared/schema";
import { useState, useEffect } from "react";

const decisionIcons: Record<string, typeof CheckCircle> = {
  ship: CheckCircle,
  revise: AlertTriangle,
  reject: XCircle,
};

const deployStatusLabels: Record<string, string> = {
  queued: "Queued",
  uploading: "Uploading files...",
  building: "Building on Vercel...",
  ready: "Deployed",
  error: "Failed",
};

type GatewayStatus = {
  configuredBaseUrl: string | null;
  latestGatewayUrl: string | null;
  activeBaseUrl: string;
  usingEnvOverride: boolean;
  usingLocalFallback: boolean;
  projectName: string;
  deployment: Deployment | null;
};

export default function ArtifactDetail() {
  const [, params] = useRoute("/artifacts/:id");
  const artifactId = params?.id || "";
  const { toast } = useToast();
  const [isPolling, setIsPolling] = useState(false);
  const [configDialogOpen, setConfigDialogOpen] = useState(false);

  const { data: artifact, isLoading } = useQuery<Artifact>({
    queryKey: ["/api/artifacts", artifactId],
    queryFn: async () => {
      const res = await apiRequest("GET", `/api/artifacts/${artifactId}`);
      return res.json();
    },
    enabled: !!artifactId,
    refetchInterval: isPolling ? 2000 : false,
  });

  const { data: reviewsList } = useQuery<Review[]>({
    queryKey: ["/api/reviews", artifactId],
    queryFn: async () => {
      const res = await apiRequest("GET", `/api/reviews?artifactId=${artifactId}`);
      return res.json();
    },
    enabled: !!artifactId,
  });

  const { data: deployments } = useQuery<Deployment[]>({
    queryKey: ["/api/deployments", artifactId],
    queryFn: async () => {
      const res = await apiRequest("GET", `/api/deployments?artifactId=${artifactId}`);
      return res.json();
    },
    enabled: !!artifactId,
    refetchInterval: isPolling ? 2000 : false,
  });

  const { data: vercelStatus } = useQuery<{ connected: boolean; username?: string; email?: string; name?: string }>({
    queryKey: ["/api/vercel/status"],
    queryFn: async () => {
      const res = await apiRequest("GET", "/api/vercel/status");
      return res.json();
    },
  });

  const { data: gatewayStatus } = useQuery<GatewayStatus>({
    queryKey: ["/api/gateway/status"],
    queryFn: async () => {
      const res = await apiRequest("GET", "/api/gateway/status");
      return res.json();
    },
    refetchInterval: isPolling ? 2000 : false,
  });

  const { data: feedbackList } = useQuery<Feedback[]>({
    queryKey: ["/api/artifacts", artifactId, "feedback"],
    queryFn: async () => {
      const res = await apiRequest("GET", `/api/artifacts/${artifactId}/feedback`);
      return res.json();
    },
    enabled: !!artifactId,
  });

  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [fbMessage, setFbMessage] = useState("");
  const [fbSentiment, setFbSentiment] = useState<"positive" | "negative" | "mixed">("mixed");
  const [fbCategory, setFbCategory] = useState<"rendering" | "copy" | "functionality" | "ux" | "other">("other");

  const submitFeedback = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", `/api/artifacts/${artifactId}/feedback`, {
        message: fbMessage,
        sentiment: fbSentiment,
        category: fbCategory,
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/artifacts", artifactId, "feedback"] });
      toast({
        title: "Feedback recorded",
        description: "Folded into builder-agent + qa-agent memory. Next run will use the updated skill.",
      });
      setFeedbackOpen(false);
      setFbMessage("");
      setFbSentiment("mixed");
      setFbCategory("other");
    },
    onError: (err: any) => {
      toast({
        title: "Failed to submit feedback",
        description: err?.message || "Try again",
        variant: "destructive",
      });
    },
  });

  const latestDeploy = deployments?.[0];
  const isDeploying = latestDeploy && !["ready", "error"].includes(latestDeploy.status || "");
  const isGatewayDeploying = gatewayStatus?.deployment && !["ready", "error"].includes(gatewayStatus.deployment.status || "");

  // Poll while deploying
  useEffect(() => {
    if (isDeploying || isGatewayDeploying) {
      setIsPolling(true);
    } else {
      setIsPolling(false);
    }
  }, [isDeploying, isGatewayDeploying]);

  const deployMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", `/api/artifacts/${artifactId}/deploy`);
      return res.json();
    },
    onSuccess: () => {
      setIsPolling(true);
      queryClient.invalidateQueries({ queryKey: ["/api/deployments", artifactId] });
      queryClient.invalidateQueries({ queryKey: ["/api/artifacts", artifactId] });
      toast({
        title: "Deployment started",
        description: "Deploying to Vercel...",
      });
    },
    onError: (err: any) => {
      toast({
        title: "Deploy failed",
        description: err.message || "Something went wrong",
        variant: "destructive",
      });
    },
  });

  const gatewayDeployMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/gateway/deploy");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/gateway/status"] });
      queryClient.invalidateQueries({ queryKey: ["/api/deployments"] });
      toast({
        title: "Gateway deployed",
        description: "Central widget gateway is ready on Vercel.",
      });
    },
    onError: (err: any) => {
      toast({
        title: "Gateway deploy failed",
        description: err.message || "Something went wrong",
        variant: "destructive",
      });
    },
  });

  const handleDeployClick = () => {
    if (vercelStatus?.connected) {
      deployMutation.mutate();
    } else {
      setConfigDialogOpen(true);
    }
  };

  if (isLoading) {
    return (
      <div>
        <Skeleton className="h-8 w-48 mb-4" />
        <Skeleton className="h-64 rounded-lg" />
      </div>
    );
  }

  if (!artifact) {
    return <EmptyState title="Artifact not found" />;
  }

  const canDeploy = (artifact.status === "complete" || artifact.status === "deployed") && !isDeploying;
  const isDeployed = artifact.status === "deployed" && artifact.deployUrl;

  return (
    <div>
      <div className="mb-4">
        <Link href="/artifacts">
          <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground -ml-2" data-testid="button-back">
            <ArrowLeft className="h-4 w-4 mr-1" />
            Back to Artifacts
          </Button>
        </Link>
      </div>

      <PageHeader
        title={artifact.title}
        actions={
          isDeployed ? (
            <div className="flex items-center gap-2">
              <a href={`/api/artifacts/${artifactId}/preview`} target="_blank" rel="noopener noreferrer">
                <Button size="sm" variant="outline" className="border-[hsl(0_0%_20%)]" data-testid="button-preview-header">
                  <Eye className="h-3.5 w-3.5 mr-1.5" />
                  Preview
                </Button>
              </a>
              <a href={artifact.deployUrl!} target="_blank" rel="noopener noreferrer">
                <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700" data-testid="button-view-live">
                  <ExternalLink className="h-3.5 w-3.5 mr-1.5" />
                  View Live
                </Button>
              </a>
              <Button
                size="sm"
                variant="outline"
                onClick={handleDeployClick}
                disabled={deployMutation.isPending || !!isDeploying}
                className="border-purple-500/30 text-purple-400 hover:bg-purple-500/10"
                data-testid="button-redeploy-header"
              >
                <Rocket className="h-3.5 w-3.5 mr-1.5" />
                Redeploy
              </Button>
            </div>
          ) : canDeploy ? (
            <div className="flex items-center gap-2">
              <a href={`/api/artifacts/${artifactId}/preview`} target="_blank" rel="noopener noreferrer">
                <Button size="sm" variant="outline" className="border-[hsl(0_0%_20%)]" data-testid="button-preview-header">
                  <Eye className="h-3.5 w-3.5 mr-1.5" />
                  Preview
                </Button>
              </a>
              <Button
                size="sm"
                onClick={handleDeployClick}
                disabled={deployMutation.isPending}
                className="bg-primary hover:bg-primary/90"
                data-testid="button-deploy"
              >
                {deployMutation.isPending ? (
                  <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                ) : (
                  <Rocket className="h-3.5 w-3.5 mr-1.5" />
                )}
                Deploy to Vercel
              </Button>
            </div>
          ) : isDeploying ? (
            <div className="flex items-center gap-2">
              <a href={`/api/artifacts/${artifactId}/preview`} target="_blank" rel="noopener noreferrer">
                <Button size="sm" variant="outline" className="border-[hsl(0_0%_20%)]" data-testid="button-preview-header">
                  <Eye className="h-3.5 w-3.5 mr-1.5" />
                  Preview
                </Button>
              </a>
              <Button size="sm" disabled className="opacity-70 cursor-not-allowed" data-testid="button-deploying">
                <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                Deploying...
              </Button>
            </div>
          ) : (
            <a href={`/api/artifacts/${artifactId}/preview`} target="_blank" rel="noopener noreferrer">
              <Button size="sm" variant="outline" className="border-[hsl(0_0%_20%)]" data-testid="button-preview-header">
                <Eye className="h-3.5 w-3.5 mr-1.5" />
                Preview
              </Button>
            </a>
          )
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main info */}
        <div className="lg:col-span-2 space-y-4">
          {/* Metadata card */}
          <div className="rounded-lg border border-[hsl(0_0%_10%)] bg-card p-4">
            <div className="flex flex-wrap items-center gap-2 mb-4">
              <StatusBadge status={artifact.status} />
              <NicheBadge nicheId={artifact.niche} />
              <AssetTypeBadge type={artifact.artifactType} />
            </div>
            {artifact.description && (
              <p className="text-sm text-muted-foreground mb-4">{artifact.description}</p>
            )}
            {artifact.resonanceHypothesis && (
              <div className="bg-[hsl(0_0%_6%)] rounded-md p-3 mb-4">
                <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">Resonance Hypothesis</div>
                <p className="text-sm text-foreground italic">"{artifact.resonanceHypothesis}"</p>
              </div>
            )}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div>
                <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-0.5">Slug</div>
                <div className="text-foreground font-mono text-xs">{artifact.slug || "—"}</div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-0.5">Version</div>
                <div className="text-foreground tabular-nums">v{artifact.version}</div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-0.5">Build Time</div>
                <div className="text-foreground tabular-nums flex items-center gap-1">
                  <Timer className="h-3 w-3 text-muted-foreground" />
                  {artifact.buildTimeMinutes != null ? `${artifact.buildTimeMinutes}m` : "—"}
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-0.5">Created</div>
                <div className="text-foreground text-xs">{formatDate(artifact.createdAt)}</div>
              </div>
            </div>
          </div>

          {/* Vercel deployment section */}
          {(artifact.status === "complete" || artifact.status === "deployed") && (
            <div className="rounded-lg border border-[hsl(0_0%_10%)] bg-card p-4">
              <div className="flex items-center gap-2 mb-3">
                <Cloud className="h-4 w-4 text-muted-foreground" />
                <h3 className="text-sm font-semibold text-foreground">Vercel Deployment</h3>
                {vercelStatus?.connected ? (
                  <span className="text-[10px] text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full ml-auto" data-testid="vercel-connected">
                    Connected as @{vercelStatus.username}
                  </span>
                ) : (
                  <span className="text-[10px] text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-full ml-auto" data-testid="vercel-disconnected">
                    <CloudOff className="h-3 w-3 inline mr-1" />
                    Not connected
                  </span>
                )}
              </div>

              {gatewayStatus && (
                <div className="mb-3 rounded-md border border-[hsl(0_0%_10%)] bg-[hsl(0_0%_6%)] p-3">
                  <div className="flex items-start gap-3">
                    <div className={`h-8 w-8 rounded-md flex items-center justify-center flex-shrink-0 ${
                      gatewayStatus.usingLocalFallback ? "bg-amber-500/10" :
                      gatewayStatus.deployment?.status === "error" ? "bg-red-500/10" :
                      "bg-emerald-500/10"
                    }`}>
                      {isGatewayDeploying ? (
                        <Loader2 className="h-4 w-4 text-violet-400 animate-spin" />
                      ) : gatewayStatus.usingLocalFallback || gatewayStatus.deployment?.status === "error" ? (
                        <AlertTriangle className="h-4 w-4 text-amber-400" />
                      ) : (
                        <Cloud className="h-4 w-4 text-emerald-400" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <div className="text-sm font-medium text-foreground">Central Gateway</div>
                        <span className="text-[10px] text-muted-foreground font-mono truncate">
                          {gatewayStatus.projectName}
                        </span>
                      </div>
                      <div className="mt-1 text-xs text-muted-foreground">
                        {gatewayStatus.usingEnvOverride
                          ? "Using API_BASE_PROD_URL"
                          : gatewayStatus.latestGatewayUrl
                            ? "Using deployed Vercel gateway"
                            : "Gateway will be created during deploy"}
                      </div>
                      <a
                        href={gatewayStatus.activeBaseUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 block text-xs text-violet-400 hover:text-violet-300 font-mono truncate"
                        data-testid="gateway-url"
                      >
                        {gatewayStatus.activeBaseUrl}
                      </a>
                      {gatewayStatus.deployment?.errorMessage && (
                        <div className="text-xs text-amber-400 mt-1">{gatewayStatus.deployment.errorMessage}</div>
                      )}
                    </div>
                    {!gatewayStatus.usingEnvOverride && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="border-violet-500/30 text-violet-400 hover:bg-violet-500/10"
                        onClick={() => gatewayDeployMutation.mutate()}
                        disabled={!vercelStatus?.connected || gatewayDeployMutation.isPending || !!isGatewayDeploying}
                        data-testid="button-deploy-gateway"
                      >
                        {gatewayDeployMutation.isPending || isGatewayDeploying ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          "Deploy Gateway"
                        )}
                      </Button>
                    )}
                  </div>
                </div>
              )}

              {/* Latest deployment status */}
              {latestDeploy ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-3 bg-[hsl(0_0%_6%)] rounded-md p-3">
                    <div className={`h-8 w-8 rounded-md flex items-center justify-center flex-shrink-0 ${
                      latestDeploy.status === "ready" ? "bg-emerald-500/10" :
                      latestDeploy.status === "error" ? "bg-red-500/10" :
                      "bg-violet-500/10"
                    }`}>
                      {latestDeploy.status === "ready" ? (
                        <CheckCircle className="h-4 w-4 text-emerald-400" />
                      ) : latestDeploy.status === "error" ? (
                        <XCircle className="h-4 w-4 text-red-400" />
                      ) : (
                        <Loader2 className="h-4 w-4 text-violet-400 animate-spin" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-foreground">
                        {deployStatusLabels[latestDeploy.status || ""] || latestDeploy.status}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {latestDeploy.vercelProjectName && (
                          <span className="font-mono">{latestDeploy.vercelProjectName}</span>
                        )}
                        {latestDeploy.completedAt && (
                          <span className="ml-2">{formatRelativeTime(latestDeploy.completedAt)}</span>
                        )}
                      </div>
                      {latestDeploy.errorMessage && (
                        <div className="text-xs text-red-400 mt-1">{latestDeploy.errorMessage}</div>
                      )}
                    </div>
                    {latestDeploy.deployUrl && (
                      <a href={latestDeploy.deployUrl} target="_blank" rel="noopener noreferrer">
                        <Button size="sm" variant="outline" className="border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/10" data-testid="button-open-deploy">
                          <ExternalLink className="h-3.5 w-3.5 mr-1" />
                          Open
                        </Button>
                      </a>
                    )}
                  </div>

                  {/* Deploy URL display */}
                  {latestDeploy.deployUrl && (
                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-muted-foreground">URL:</span>
                      <a
                        href={latestDeploy.deployUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-violet-400 hover:text-violet-300 font-mono truncate"
                        data-testid="deploy-url"
                      >
                        {latestDeploy.deployUrl}
                      </a>
                    </div>
                  )}

                  {/* Redeploy button if already deployed */}
                  {latestDeploy.status === "ready" && (
                    <div className="flex justify-end">
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-muted-foreground hover:text-foreground text-xs"
                        onClick={handleDeployClick}
                        disabled={deployMutation.isPending}
                        data-testid="button-redeploy"
                      >
                        <Rocket className="h-3 w-3 mr-1" />
                        Redeploy
                      </Button>
                    </div>
                  )}

                  {/* Error retry */}
                  {latestDeploy.status === "error" && (
                    <div className="flex justify-end">
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-red-400 hover:text-red-300 text-xs"
                        onClick={handleDeployClick}
                        disabled={deployMutation.isPending}
                        data-testid="button-retry-deploy"
                      >
                        <Rocket className="h-3 w-3 mr-1" />
                        Retry
                      </Button>
                    </div>
                  )}
                </div>
              ) : !vercelStatus?.connected ? (
                <div className="bg-[hsl(0_0%_6%)] rounded-md p-4">
                  <div className="flex items-start gap-3">
                    <div className="h-8 w-8 rounded-md bg-amber-500/10 flex items-center justify-center flex-shrink-0">
                      <Settings className="h-4 w-4 text-amber-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-foreground mb-1">Vercel not configured</div>
                      <div className="text-xs text-muted-foreground mb-3">
                        Set the following environment variables and restart the server to enable deployments:
                      </div>
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2 text-xs">
                          <code className="bg-[hsl(0_0%_10%)] px-2 py-0.5 rounded font-mono text-amber-400">VERCEL_TOKEN</code>
                          <span className="text-muted-foreground">— Your Vercel API token</span>
                        </div>
                        <div className="flex items-center gap-2 text-xs">
                          <code className="bg-[hsl(0_0%_10%)] px-2 py-0.5 rounded font-mono text-amber-400">VERCEL_TEAM_ID</code>
                          <span className="text-muted-foreground">— Your Vercel team ID (optional)</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-3 bg-[hsl(0_0%_6%)] rounded-md p-3">
                  <div className="h-8 w-8 rounded-md bg-violet-500/10 flex items-center justify-center flex-shrink-0">
                    <Rocket className="h-4 w-4 text-violet-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-foreground">Ready to deploy</div>
                    <div className="text-xs text-muted-foreground">
                      This artifact passed review. Deploy it to Vercel to make it live.
                    </div>
                  </div>
                  <Button
                    size="sm"
                    onClick={handleDeployClick}
                    disabled={deployMutation.isPending}
                    data-testid="button-deploy-action"
                  >
                    {deployMutation.isPending ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      "Deploy"
                    )}
                  </Button>
                </div>
              )}

              {/* Deployment history */}
              {deployments && deployments.length > 1 && (
                <div className="mt-3 pt-3 border-t border-[hsl(0_0%_10%)]">
                  <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-2">Previous Deployments</div>
                  <div className="space-y-1.5">
                    {deployments.slice(1).map((dep) => (
                      <div key={dep.id} className="flex items-center gap-2 text-xs text-muted-foreground">
                        <span className={`h-1.5 w-1.5 rounded-full ${
                          dep.status === "ready" ? "bg-emerald-400" :
                          dep.status === "error" ? "bg-red-400" : "bg-amber-400"
                        }`} />
                        <span className="font-mono">{dep.vercelProjectName || "—"}</span>
                        <span className="ml-auto">{formatRelativeTime(dep.createdAt)}</span>
                        {dep.deployUrl && (
                          <a href={dep.deployUrl} target="_blank" rel="noopener noreferrer" className="text-violet-400 hover:text-violet-300">
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Review + Feedback sidebar */}
        <div className="space-y-6">
          <h3 className="text-sm font-semibold text-foreground mb-3">Review History</h3>
          <div className="space-y-3">
            {!reviewsList || reviewsList.length === 0 ? (
              <EmptyState title="No reviews yet" description="Reviews will appear here." />
            ) : (
              reviewsList.map((review) => {
                const Icon = decisionIcons[review.decision || ""] || AlertTriangle;
                const findings = parseJsonSafe<string[]>(review.findings, []);
                const changes = parseJsonSafe<string[]>(review.requiredChanges, []);
                return (
                  <div
                    key={review.id}
                    data-testid={`review-${review.id}`}
                    className="rounded-lg border border-[hsl(0_0%_10%)] bg-card p-3"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-1.5">
                        <Icon className="h-3.5 w-3.5" />
                        <StatusBadge status={review.decision} />
                      </div>
                      <span className="text-[10px] text-muted-foreground">{formatRelativeTime(review.createdAt)}</span>
                    </div>
                    <div className="text-[10px] text-muted-foreground mb-1">
                      by {review.reviewerAgent || "unknown"}
                      {review.polishScore != null && (
                        <span className="ml-2 tabular-nums">Polish: {review.polishScore}/100</span>
                      )}
                    </div>
                    {findings.length > 0 && (
                      <ul className="text-xs text-muted-foreground mt-2 space-y-0.5">
                        {findings.map((f, i) => (
                          <li key={i} className="flex items-start gap-1">
                            <span className="text-muted-foreground/50">•</span>
                            {f}
                          </li>
                        ))}
                      </ul>
                    )}
                    {changes.length > 0 && (
                      <div className="mt-2 pt-2 border-t border-[hsl(0_0%_10%)]">
                        <div className="text-[10px] text-amber-400/70 uppercase tracking-wider mb-1">Required Changes</div>
                        <ul className="text-xs text-muted-foreground space-y-0.5">
                          {changes.map((c, i) => (
                            <li key={i} className="flex items-start gap-1">
                              <span className="text-amber-400/50">→</span>
                              {c}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Feedback section */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-foreground">User Feedback</h3>
              <Button
                size="sm"
                variant="outline"
                className="h-7 text-xs border-[hsl(0_0%_20%)]"
                onClick={() => setFeedbackOpen(true)}
                data-testid="button-open-feedback"
              >
                <MessageSquarePlus className="h-3 w-3 mr-1" />
                Add
              </Button>
            </div>
            <div className="space-y-2">
              {!feedbackList || feedbackList.length === 0 ? (
                <div className="rounded-lg border border-dashed border-[hsl(0_0%_15%)] bg-card p-3 text-xs text-muted-foreground">
                  No feedback yet. Your feedback feeds into the builder-agent skill doc and the next pipeline run.
                </div>
              ) : (
                feedbackList.map((fb) => {
                  const Icon =
                    fb.sentiment === "positive"
                      ? ThumbsUp
                      : fb.sentiment === "negative"
                      ? ThumbsDown
                      : MinusCircle;
                  const sentimentColor =
                    fb.sentiment === "positive"
                      ? "text-emerald-400"
                      : fb.sentiment === "negative"
                      ? "text-red-400"
                      : "text-amber-400";
                  return (
                    <div
                      key={fb.feedbackId}
                      data-testid={`feedback-${fb.feedbackId}`}
                      className="rounded-lg border border-[hsl(0_0%_10%)] bg-card p-3"
                    >
                      <div className="flex items-center gap-2 mb-1.5">
                        <Icon className={`h-3.5 w-3.5 ${sentimentColor}`} />
                        <span className={`text-[10px] uppercase tracking-wider font-medium ${sentimentColor}`}>
                          {fb.sentiment}
                        </span>
                        <span className="text-[10px] text-muted-foreground">•</span>
                        <span className="text-[10px] text-muted-foreground capitalize">
                          {fb.category}
                        </span>
                        <span className="text-[10px] text-muted-foreground ml-auto">
                          {formatRelativeTime(fb.createdAt)}
                        </span>
                      </div>
                      <p className="text-xs text-foreground whitespace-pre-wrap">{fb.message}</p>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Feedback Dialog */}
      <Dialog open={feedbackOpen} onOpenChange={setFeedbackOpen}>
        <DialogContent className="bg-card border-[hsl(0_0%_10%)]">
          <DialogHeader>
            <DialogTitle className="text-foreground flex items-center gap-2">
              <MessageSquarePlus className="h-4 w-4" />
              Add Feedback
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-xs text-muted-foreground">
              This feedback is written to builder-agent and qa-agent memory, and immediately folded into the next
              skill document. The next pipeline run will use it.
            </p>
            <div>
              <label className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1.5 block">
                Sentiment
              </label>
              <div className="flex gap-2">
                {(["positive", "mixed", "negative"] as const).map((s) => {
                  const Icon = s === "positive" ? ThumbsUp : s === "negative" ? ThumbsDown : MinusCircle;
                  const active = fbSentiment === s;
                  return (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setFbSentiment(s)}
                      data-testid={`feedback-sentiment-${s}`}
                      className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-md border text-xs font-medium capitalize transition-colors ${
                        active
                          ? s === "positive"
                            ? "border-emerald-500/50 bg-emerald-500/10 text-emerald-400"
                            : s === "negative"
                            ? "border-red-500/50 bg-red-500/10 text-red-400"
                            : "border-amber-500/50 bg-amber-500/10 text-amber-400"
                          : "border-[hsl(0_0%_15%)] text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {s}
                    </button>
                  );
                })}
              </div>
            </div>
            <div>
              <label className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1.5 block">
                Category
              </label>
              <select
                value={fbCategory}
                onChange={(e) => setFbCategory(e.target.value as any)}
                data-testid="feedback-category"
                className="w-full px-3 py-2 rounded-md bg-background border border-[hsl(0_0%_15%)] text-sm text-foreground outline-none focus:border-purple-500/50"
              >
                <option value="rendering">Rendering (e.g., markdown not rendered)</option>
                <option value="copy">Copy / wording</option>
                <option value="functionality">Functionality / logic</option>
                <option value="ux">UX / layout</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1.5 block">
                Message
              </label>
              <textarea
                value={fbMessage}
                onChange={(e) => setFbMessage(e.target.value)}
                rows={5}
                maxLength={2000}
                placeholder="Example: AI chat responses contain markdown (** and bullets) but the widget renders them as raw text instead of formatted HTML."
                data-testid="feedback-message"
                className="w-full px-3 py-2 rounded-md bg-background border border-[hsl(0_0%_15%)] text-sm text-foreground outline-none focus:border-purple-500/50 resize-none"
              />
              <div className="text-[10px] text-muted-foreground mt-1 tabular-nums">
                {fbMessage.length}/2000
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setFeedbackOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => submitFeedback.mutate()}
              disabled={!fbMessage.trim() || submitFeedback.isPending}
              data-testid="button-submit-feedback"
            >
              {submitFeedback.isPending ? (
                <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
              ) : null}
              Submit
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Vercel Config Instructions Dialog */}
      <Dialog open={configDialogOpen} onOpenChange={setConfigDialogOpen}>
        <DialogContent className="bg-card border-[hsl(0_0%_10%)]">
          <DialogHeader>
            <DialogTitle className="text-foreground flex items-center gap-2">
              <Settings className="h-4 w-4" />
              Configure Vercel Deployment
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              To deploy artifacts to Vercel, configure the following environment variables and restart the server:
            </p>
            <div className="space-y-3">
              <div className="bg-[hsl(0_0%_6%)] rounded-md p-3">
                <div className="text-xs font-medium text-foreground mb-1">VERCEL_TOKEN</div>
                <div className="text-xs text-muted-foreground">
                  Your Vercel API token. Generate one at{" "}
                  <span className="text-violet-400 font-mono">vercel.com/account/tokens</span>
                </div>
              </div>
              <div className="bg-[hsl(0_0%_6%)] rounded-md p-3">
                <div className="text-xs font-medium text-foreground mb-1">VERCEL_TEAM_ID <span className="text-muted-foreground font-normal">(optional)</span></div>
                <div className="text-xs text-muted-foreground">
                  Your Vercel team ID. Required if deploying under a team scope.
                </div>
              </div>
            </div>
            <div className="bg-[hsl(0_0%_6%)] rounded-md p-3">
              <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1.5">Example</div>
              <code className="text-xs text-emerald-400 font-mono block">
                VERCEL_TOKEN=your_token_here VERCEL_TEAM_ID=team_xxx npm start
              </code>
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setConfigDialogOpen(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
