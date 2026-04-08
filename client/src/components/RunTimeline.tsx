import { cn } from "@/lib/utils";

const stages = [
  "ideation",
  "gating",
  "researching",
  "architecting",
  "developing",
  "reviewing",
  "deploying",
  "complete",
];

export default function RunTimeline({ currentStage, status }: { currentStage: string | null | undefined; status: string | null | undefined }) {
  const currentIdx = stages.indexOf(currentStage || "ideation");
  const isFailed = status === "failed";

  return (
    <div data-testid="run-timeline" className="flex items-center gap-1 w-full overflow-visible py-2 px-2">
      {stages.map((stage, idx) => {
        const isPast = idx < currentIdx;
        const isCurrent = idx === currentIdx;
        const label = stage.charAt(0).toUpperCase() + stage.slice(1);

        return (
          <div key={stage} className="flex items-center flex-1 min-w-0">
            <div className="flex flex-col items-center flex-1 min-w-0">
              <div
                className={cn(
                  "h-2 w-2 rounded-full flex-shrink-0",
                  isFailed && isCurrent
                    ? "bg-red-500"
                    : isPast
                    ? "bg-emerald-500"
                    : isCurrent
                    ? "bg-purple-500 ring-2 ring-purple-500/30"
                    : "bg-zinc-700"
                )}
              />
              <span
                className={cn(
                  "text-[10px] mt-1 whitespace-nowrap",
                  isCurrent ? "text-foreground font-medium" : "text-muted-foreground"
                )}
              >
                {label}
              </span>
            </div>
            {idx < stages.length - 1 && (
              <div
                className={cn(
                  "h-px flex-1 min-w-2",
                  isPast ? "bg-emerald-500/50" : "bg-zinc-700"
                )}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
