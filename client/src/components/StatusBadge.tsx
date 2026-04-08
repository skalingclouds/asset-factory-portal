import { cn } from "@/lib/utils";

const statusColors: Record<string, string> = {
  // Artifact statuses
  building: "bg-blue-500/15 text-blue-400 border-blue-500/20",
  review: "bg-amber-500/15 text-amber-400 border-amber-500/20",
  revision: "bg-amber-500/15 text-amber-400 border-amber-500/20",
  deployed: "bg-emerald-500/15 text-emerald-400 border-emerald-500/20",
  failed: "bg-red-500/15 text-red-400 border-red-500/20",
  needs_human_review: "bg-purple-500/15 text-purple-400 border-purple-500/20",
  // Run statuses
  ideation: "bg-purple-500/15 text-purple-400 border-purple-500/20",
  gating: "bg-amber-500/15 text-amber-400 border-amber-500/20",
  researching: "bg-blue-500/15 text-blue-400 border-blue-500/20",
  architecting: "bg-blue-500/15 text-blue-400 border-blue-500/20",
  developing: "bg-cyan-500/15 text-cyan-400 border-cyan-500/20",
  reviewing: "bg-amber-500/15 text-amber-400 border-amber-500/20",
  deploying: "bg-emerald-500/15 text-emerald-400 border-emerald-500/20",
  complete: "bg-emerald-500/15 text-emerald-400 border-emerald-500/20",
  // Idea statuses
  draft: "bg-zinc-500/15 text-zinc-400 border-zinc-500/20",
  gated: "bg-amber-500/15 text-amber-400 border-amber-500/20",
  researched: "bg-blue-500/15 text-blue-400 border-blue-500/20",
  architected: "bg-blue-500/15 text-blue-400 border-blue-500/20",
  in_development: "bg-cyan-500/15 text-cyan-400 border-cyan-500/20",
  in_review: "bg-amber-500/15 text-amber-400 border-amber-500/20",
  // Niche statuses
  active: "bg-emerald-500/15 text-emerald-400 border-emerald-500/20",
  paused: "bg-amber-500/15 text-amber-400 border-amber-500/20",
  retired: "bg-zinc-500/15 text-zinc-400 border-zinc-500/20",
  // Gate decisions
  PASS: "bg-emerald-500/15 text-emerald-400 border-emerald-500/20",
  REVISE: "bg-amber-500/15 text-amber-400 border-amber-500/20",
  FAIL: "bg-red-500/15 text-red-400 border-red-500/20",
  // Review decisions
  ship: "bg-emerald-500/15 text-emerald-400 border-emerald-500/20",
  revise: "bg-amber-500/15 text-amber-400 border-amber-500/20",
  reject: "bg-red-500/15 text-red-400 border-red-500/20",
};

export default function StatusBadge({ status, className }: { status: string | null | undefined; className?: string }) {
  if (!status) return null;
  const colorClass = statusColors[status] || "bg-zinc-500/15 text-zinc-400 border-zinc-500/20";
  const label = status.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase());

  return (
    <span
      data-testid={`badge-status-${status}`}
      className={cn(
        "inline-flex items-center px-2 py-0.5 text-xs font-medium rounded-md border",
        colorClass,
        className
      )}
    >
      {label}
    </span>
  );
}
