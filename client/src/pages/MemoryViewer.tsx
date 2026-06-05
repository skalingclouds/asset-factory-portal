import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Skeleton } from "@/components/ui/skeleton";
import EmptyState from "@/components/EmptyState";
import PageHeader from "@/components/PageHeader";
import { useToast } from "@/hooks/use-toast";
import { formatRelativeTime, parseJsonSafe } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { Brain, RefreshCw } from "lucide-react";
import type { AgentMemory, SkillDocument } from "@shared/schema";

const lessonTypeColors: Record<string, string> = {
  what_works: "bg-emerald-500/15 text-emerald-400 border-emerald-500/20",
  what_fails: "bg-red-500/15 text-red-400 border-red-500/20",
  scope_insight: "bg-blue-500/15 text-blue-400 border-blue-500/20",
  niche_pattern: "bg-purple-500/15 text-purple-400 border-purple-500/20",
  stack_preference: "bg-cyan-500/15 text-cyan-400 border-cyan-500/20",
  deploy_shortcut: "bg-teal-500/15 text-teal-400 border-teal-500/20",
  review_flag: "bg-amber-500/15 text-amber-400 border-amber-500/20",
};

export default function MemoryViewer() {
  const [selectedAgent, setSelectedAgent] = useState<string | null>(null);
  const { toast } = useToast();

  const { data: stats, isLoading: statsLoading } = useQuery<{ agentName: string; count: number }[]>({
    queryKey: ["/api/memories/stats"],
  });

  const { data: memories, isLoading: memoriesLoading } = useQuery<AgentMemory[]>({
    queryKey: ["/api/memories", selectedAgent],
    queryFn: async () => {
      const url = selectedAgent ? `/api/memories?agent=${selectedAgent}` : "/api/memories";
      const res = await apiRequest("GET", url);
      return res.json();
    },
  });

  const { data: skillDoc } = useQuery<SkillDocument>({
    queryKey: ["/api/skills", selectedAgent],
    queryFn: async () => {
      const res = await apiRequest("GET", `/api/skills/${selectedAgent}`);
      return res.json();
    },
    enabled: !!selectedAgent,
    retry: false,
  });

  const synthesize = useMutation({
    mutationFn: async () => {
      if (!selectedAgent) throw new Error("Select one agent before synthesizing its skill document.");
      const agent = selectedAgent;
      const res = await apiRequest("POST", `/api/skills/${agent}/synthesize`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/skills", selectedAgent] });
      queryClient.invalidateQueries({ queryKey: ["/api/metrics/learning"] });
      toast({
        title: "Skill document synthesized",
        description: `${selectedAgent} has a refreshed skill document.`,
      });
    },
    onError: (err: any) => {
      toast({
        title: "Synthesis failed",
        description: err?.message || "Select an agent with memories and try again.",
        variant: "destructive",
      });
    },
  });

  const consolidateAll = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/skills/consolidate-all");
      return res.json();
    },
    onSuccess: () => {
      setSelectedAgent("ideation-agent");
      queryClient.invalidateQueries({ queryKey: ["/api/skills"] });
      queryClient.invalidateQueries({ queryKey: ["/api/memories/stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/metrics/learning"] });
      toast({
        title: "All agent skills consolidated",
        description: "Skill versions and learning metrics have been refreshed.",
      });
    },
    onError: (err: any) => {
      toast({
        title: "Consolidation failed",
        description: err?.message || "Check AI configuration and memory state.",
        variant: "destructive",
      });
    },
  });

  // Group memories by lesson type
  const grouped = memories?.reduce<Record<string, AgentMemory[]>>((acc, mem) => {
    const type = mem.lessonType || "uncategorized";
    if (!acc[type]) acc[type] = [];
    acc[type].push(mem);
    return acc;
  }, {}) || {};

  const skillContent = parseJsonSafe<any>(skillDoc?.content, null);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <PageHeader title="Memory" description="Agent learning and accumulated knowledge" />
        <div className="flex items-center gap-2">
          <button
            onClick={() => synthesize.mutate()}
            disabled={!selectedAgent || synthesize.isPending}
            className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-primary/15 hover:bg-primary/25 text-primary text-xs font-medium transition-colors disabled:opacity-50"
          >
            <Brain className="h-3.5 w-3.5" />
            {synthesize.isPending ? "Synthesizing..." : "Synthesize Selected"}
          </button>
          <button
            onClick={() => consolidateAll.mutate()}
            disabled={consolidateAll.isPending}
            className="flex items-center gap-2 px-3 py-1.5 rounded-md border border-[hsl(0_0%_18%)] hover:bg-[hsl(0_0%_10%)] text-muted-foreground hover:text-foreground text-xs font-medium transition-colors disabled:opacity-50"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", consolidateAll.isPending && "animate-spin")} />
            {consolidateAll.isPending ? "Consolidating..." : "Consolidate All"}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Agent list */}
        <div className="lg:col-span-1">
          <h3 className="text-sm font-semibold text-foreground mb-3">Agents</h3>
          {statsLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-10 rounded-lg" />
              ))}
            </div>
          ) : !stats || stats.length === 0 ? (
            <EmptyState icon={Brain} title="No agent memories" />
          ) : (
            <div className="space-y-1">
              <button
                data-testid="agent-all"
                onClick={() => setSelectedAgent(null)}
                className={cn(
                  "w-full flex items-center justify-between px-3 py-2 rounded-md text-sm transition-colors",
                  !selectedAgent
                    ? "bg-primary/15 text-white"
                    : "text-muted-foreground hover:text-foreground hover:bg-[hsl(0_0%_12%)]"
                )}
              >
                <span>All Agents</span>
                <span className="tabular-nums text-xs">{memories?.length || 0}</span>
              </button>
              {stats.map((s) => (
                <button
                  key={s.agentName}
                  data-testid={`agent-${s.agentName}`}
                  onClick={() => setSelectedAgent(s.agentName)}
                  className={cn(
                    "w-full flex items-center justify-between px-3 py-2 rounded-md text-sm transition-colors",
                    selectedAgent === s.agentName
                      ? "bg-primary/15 text-white"
                      : "text-muted-foreground hover:text-foreground hover:bg-[hsl(0_0%_12%)]"
                  )}
                >
                  <span className="truncate">{s.agentName}</span>
                  <span className="tabular-nums text-xs ml-2">{s.count}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Memory content */}
        <div className="lg:col-span-3">
          {memoriesLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-16 rounded-lg" />
              ))}
            </div>
          ) : Object.keys(grouped).length === 0 ? (
            <EmptyState icon={Brain} title="No memories" description="Select an agent or wait for memories to accumulate." />
          ) : (
            <div className="space-y-6">
              {Object.entries(grouped).map(([type, mems]) => {
                const colorClass = lessonTypeColors[type] || "bg-zinc-500/15 text-zinc-400 border-zinc-500/20";
                const label = type.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase());
                return (
                  <div key={type}>
                    <div className="flex items-center gap-2 mb-2">
                      <span className={cn("inline-flex items-center px-2 py-0.5 text-xs font-medium rounded-md border", colorClass)}>
                        {label}
                      </span>
                      <span className="text-[10px] text-muted-foreground tabular-nums">{mems.length} memories</span>
                    </div>
                    <div className="space-y-1.5">
                      {mems.map((mem) => (
                        <div
                          key={mem.id}
                          data-testid={`memory-${mem.id}`}
                          className="rounded-md border border-[hsl(0_0%_10%)] bg-card px-3 py-2"
                        >
                          <p className="text-sm text-foreground">{mem.memoryLine}</p>
                          <div className="flex items-center gap-3 mt-1 text-[10px] text-muted-foreground">
                            <span>{mem.agentName}</span>
                            {mem.runId && <span className="font-mono">{mem.runId}</span>}
                            <span>{formatRelativeTime(mem.createdAt)}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}

              {/* Skill Document */}
              {skillContent && (
                <div className="mt-6 pt-4 border-t border-[hsl(0_0%_10%)]">
                  <h3 className="text-sm font-semibold text-foreground mb-3">
                    Latest Skill Document — Cycle {skillDoc?.cycleNumber}
                  </h3>
                  <div className="rounded-lg border border-[hsl(0_0%_10%)] bg-[hsl(0_0%_6%)] p-4 space-y-3">
                    {skillContent.summary && (
                      <p className="text-sm text-foreground">{skillContent.summary}</p>
                    )}
                    {skillContent.rules && skillContent.rules.length > 0 && (
                      <div>
                        <div className="text-[10px] uppercase tracking-wider text-emerald-400/70 mb-1">Rules</div>
                        <ul className="space-y-1">
                          {skillContent.rules.map((l: string, i: number) => (
                            <li key={i} className="text-xs text-muted-foreground flex items-start gap-1.5">
                              <span className="text-emerald-400/50">✓</span>{l}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {skillContent.avoidPatterns && skillContent.avoidPatterns.length > 0 && (
                      <div>
                        <div className="text-[10px] uppercase tracking-wider text-red-400/70 mb-1">Avoid</div>
                        <ul className="space-y-1">
                          {skillContent.avoidPatterns.map((l: string, i: number) => (
                            <li key={i} className="text-xs text-muted-foreground flex items-start gap-1.5">
                              <span className="text-red-400/50">✗</span>{l}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {skillContent.lessons && skillContent.lessons.length > 0 && (
                      <div>
                        <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">Lessons</div>
                        <ul className="space-y-1">
                          {skillContent.lessons.map((l: string, i: number) => (
                            <li key={i} className="text-xs text-muted-foreground flex items-start gap-1.5">
                              <span className="text-emerald-400/50">•</span>{l}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {skillContent.stackNotes && (
                      <div>
                        <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">Stack Notes</div>
                        <p className="text-xs text-muted-foreground">{skillContent.stackNotes}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
