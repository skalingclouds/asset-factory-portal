import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Skeleton } from "@/components/ui/skeleton";
import StatusBadge from "@/components/StatusBadge";
import NicheBadge from "@/components/NicheBadge";
import EmptyState from "@/components/EmptyState";
import PageHeader from "@/components/PageHeader";
import { formatRelativeTime } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { CheckCircle, AlertTriangle, XCircle, ClipboardCheck } from "lucide-react";
import type { Artifact } from "@shared/schema";

export default function ReviewsQueue() {
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogAction, setDialogAction] = useState<"revise" | "reject">("revise");
  const [selectedArtifact, setSelectedArtifact] = useState<Artifact | null>(null);
  const [whatWentWrong, setWhatWentWrong] = useState("");
  const [whatShouldChange, setWhatShouldChange] = useState("");
  const [lessonForFuture, setLessonForFuture] = useState("");

  const { data: pendingArtifacts, isLoading } = useQuery<Artifact[]>({
    queryKey: ["/api/reviews/pending"],
  });

  const submitReview = useMutation({
    mutationFn: async (data: { artifactId: string; decision: string; findings?: string[]; requiredChanges?: string[] }) => {
      const res = await apiRequest("POST", "/api/reviews", data);
      return res.json();
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["/api/reviews/pending"] });
      queryClient.invalidateQueries({ queryKey: ["/api/artifacts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/metrics/factory"] });
      queryClient.invalidateQueries({ queryKey: ["/api/memories"] });
      queryClient.invalidateQueries({ queryKey: ["/api/memories/stats"] });

      if (variables.decision === "revise" || variables.decision === "reject") {
        toast({
          title: "Feedback captured and added to agent memory",
          description: "Agents will learn from this feedback in future builds.",
        });
      } else {
        toast({ title: "Review submitted", description: "Artifact approved." });
      }

      setDialogOpen(false);
      setWhatWentWrong("");
      setWhatShouldChange("");
      setLessonForFuture("");
      setSelectedArtifact(null);
    },
  });

  const handleApprove = (artifact: Artifact) => {
    submitReview.mutate({
      artifactId: artifact.artifactId,
      decision: "ship",
      findings: ["Approved by human reviewer"],
    });
  };

  const openDialog = (artifact: Artifact, action: "revise" | "reject") => {
    setSelectedArtifact(artifact);
    setDialogAction(action);
    setDialogOpen(true);
  };

  const handleDialogSubmit = () => {
    if (!selectedArtifact) return;
    const findings = whatWentWrong.split("\n").filter(l => l.trim());
    const changes = whatShouldChange.split("\n").filter(l => l.trim());
    if (lessonForFuture.trim()) {
      findings.push(`Lesson: ${lessonForFuture.trim()}`);
    }
    submitReview.mutate({
      artifactId: selectedArtifact.artifactId,
      decision: dialogAction,
      findings: findings.length > 0 ? findings : [`${dialogAction === "revise" ? "Revision" : "Rejection"} requested by human reviewer`],
      requiredChanges: changes.length > 0 ? changes : undefined,
    });
  };

  const needsHumanReview = pendingArtifacts?.filter(a => a.status === "needs_human_review") || [];
  const inReview = pendingArtifacts?.filter(a => a.status === "review") || [];

  return (
    <div>
      <PageHeader title="Reviews" description="Human-in-the-loop review queue" />

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-32 rounded-lg" />
          ))}
        </div>
      ) : (!pendingArtifacts || pendingArtifacts.length === 0) ? (
        <EmptyState icon={ClipboardCheck} title="Queue empty" description="No artifacts need review right now." />
      ) : (
        <div className="space-y-8">
          {/* Needs Human Review */}
          {needsHumanReview.length > 0 && (
            <div>
              <h2 className="text-sm font-semibold text-amber-400 mb-3 flex items-center gap-1.5">
                <AlertTriangle className="h-4 w-4" />
                Needs Human Review ({needsHumanReview.length})
              </h2>
              <div className="space-y-3">
                {needsHumanReview.map(artifact => (
                  <ReviewCard
                    key={artifact.artifactId}
                    artifact={artifact}
                    onApprove={handleApprove}
                    onRevise={(a) => openDialog(a, "revise")}
                    onReject={(a) => openDialog(a, "reject")}
                    isPending={submitReview.isPending}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Pending Reviews */}
          {inReview.length > 0 && (
            <div>
              <h2 className="text-sm font-semibold text-foreground mb-3">
                Pending Reviews ({inReview.length})
              </h2>
              <div className="space-y-3">
                {inReview.map(artifact => (
                  <ReviewCard
                    key={artifact.artifactId}
                    artifact={artifact}
                    onApprove={handleApprove}
                    onRevise={(a) => openDialog(a, "revise")}
                    onReject={(a) => openDialog(a, "reject")}
                    isPending={submitReview.isPending}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Feedback Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="bg-card border-[hsl(0_0%_10%)] max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-foreground">
              {dialogAction === "revise" ? "Request Revision" : "Reject Artifact"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              {selectedArtifact?.title}
            </p>

            <div>
              <label className="text-xs font-medium text-foreground mb-1.5 block">
                What went wrong?
              </label>
              <Textarea
                data-testid="input-what-went-wrong"
                placeholder="Describe the issues found (one per line)..."
                value={whatWentWrong}
                onChange={(e) => setWhatWentWrong(e.target.value)}
                className="min-h-[80px] bg-background border-[hsl(0_0%_12%)]"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-foreground mb-1.5 block">
                What should change?
              </label>
              <Textarea
                data-testid="input-what-should-change"
                placeholder="Required changes (one per line)..."
                value={whatShouldChange}
                onChange={(e) => setWhatShouldChange(e.target.value)}
                className="min-h-[80px] bg-background border-[hsl(0_0%_12%)]"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1.5 block">
                Lesson for future artifacts <span className="text-muted-foreground/50">(optional)</span>
              </label>
              <Textarea
                data-testid="input-lesson"
                placeholder="What should agents remember for next time?"
                value={lessonForFuture}
                onChange={(e) => setLessonForFuture(e.target.value)}
                className="min-h-[60px] bg-background border-[hsl(0_0%_12%)]"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setDialogOpen(false)} data-testid="button-cancel">
              Cancel
            </Button>
            <Button
              data-testid="button-submit-review"
              onClick={handleDialogSubmit}
              disabled={submitReview.isPending}
              className={dialogAction === "revise" ? "bg-amber-600 hover:bg-amber-700" : "bg-red-600 hover:bg-red-700"}
            >
              {dialogAction === "revise" ? "Request Revision" : "Reject"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ReviewCard({
  artifact,
  onApprove,
  onRevise,
  onReject,
  isPending,
}: {
  artifact: Artifact;
  onApprove: (a: Artifact) => void;
  onRevise: (a: Artifact) => void;
  onReject: (a: Artifact) => void;
  isPending: boolean;
}) {
  return (
    <div
      data-testid={`review-card-${artifact.artifactId}`}
      className="rounded-lg border border-[hsl(0_0%_10%)] bg-card p-4"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="text-sm font-medium text-foreground mb-1">{artifact.title}</div>
          <div className="flex items-center gap-2 mb-2">
            <NicheBadge nicheId={artifact.niche} />
            <StatusBadge status={artifact.status} />
          </div>
          {artifact.description && (
            <p className="text-xs text-muted-foreground line-clamp-2">{artifact.description}</p>
          )}
          <div className="text-[10px] text-muted-foreground mt-2">
            Created {formatRelativeTime(artifact.createdAt)}
          </div>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <Button
            size="sm"
            onClick={() => onApprove(artifact)}
            disabled={isPending}
            className="bg-emerald-600 hover:bg-emerald-700 text-white h-8 text-xs"
            data-testid={`button-approve-${artifact.artifactId}`}
          >
            <CheckCircle className="h-3.5 w-3.5 mr-1" />
            Approve
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => onRevise(artifact)}
            disabled={isPending}
            className="border-amber-600/30 text-amber-400 hover:bg-amber-600/10 h-8 text-xs"
            data-testid={`button-revise-${artifact.artifactId}`}
          >
            <AlertTriangle className="h-3.5 w-3.5 mr-1" />
            Revise
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => onReject(artifact)}
            disabled={isPending}
            className="border-red-600/30 text-red-400 hover:bg-red-600/10 h-8 text-xs"
            data-testid={`button-reject-${artifact.artifactId}`}
          >
            <XCircle className="h-3.5 w-3.5 mr-1" />
            Reject
          </Button>
        </div>
      </div>
    </div>
  );
}
