import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";

interface MetricCardProps {
  label: string;
  value: string | number;
  icon: LucideIcon;
  subtitle?: string;
  testId?: string;
}

export default function MetricCard({ label, value, icon: Icon, subtitle, testId }: MetricCardProps) {
  return (
    <div
      data-testid={testId || `metric-${label.toLowerCase().replace(/\s+/g, "-")}`}
      className="rounded-lg border border-[hsl(0_0%_10%)] bg-card p-4"
    >
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{label}</span>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </div>
      <div className="text-xl font-semibold text-foreground tabular-nums">{value}</div>
      {subtitle && (
        <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>
      )}
    </div>
  );
}
