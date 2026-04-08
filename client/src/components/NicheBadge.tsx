import { cn } from "@/lib/utils";

const nicheColors: Record<string, string> = {
  "niche-001": "bg-blue-500/15 text-blue-400 border-blue-500/20",
  "niche-002": "bg-orange-500/15 text-orange-400 border-orange-500/20",
  "niche-003": "bg-purple-500/15 text-purple-400 border-purple-500/20",
};

const nicheLabels: Record<string, string> = {
  "niche-001": "Dental",
  "niche-002": "HVAC",
  "niche-003": "Legal",
};

export default function NicheBadge({ nicheId, className }: { nicheId: string | null | undefined; className?: string }) {
  if (!nicheId) return null;
  const colorClass = nicheColors[nicheId] || "bg-zinc-500/15 text-zinc-400 border-zinc-500/20";
  const label = nicheLabels[nicheId] || nicheId;

  return (
    <span
      data-testid={`badge-niche-${nicheId}`}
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
