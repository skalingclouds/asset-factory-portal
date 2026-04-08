import { cn } from "@/lib/utils";

const typeColors: Record<string, string> = {
  widget: "bg-violet-500/15 text-violet-400 border-violet-500/20",
  document: "bg-sky-500/15 text-sky-400 border-sky-500/20",
  "mini-mvp": "bg-rose-500/15 text-rose-400 border-rose-500/20",
  "micro-deliverable": "bg-teal-500/15 text-teal-400 border-teal-500/20",
};

const typeLabels: Record<string, string> = {
  widget: "Widget",
  document: "Document",
  "mini-mvp": "Mini MVP",
  "micro-deliverable": "Micro Deliverable",
};

export default function AssetTypeBadge({ type, className }: { type: string | null | undefined; className?: string }) {
  if (!type) return null;
  const colorClass = typeColors[type] || "bg-zinc-500/15 text-zinc-400 border-zinc-500/20";
  const label = typeLabels[type] || type;

  return (
    <span
      data-testid={`badge-type-${type}`}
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
