import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Skeleton } from "@/components/ui/skeleton";
import { Checkbox } from "@/components/ui/checkbox";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import PageHeader from "@/components/PageHeader";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import { Rocket, Loader2 } from "lucide-react";
import type { Niche } from "@shared/schema";

export default function NewRun() {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [selectedNiches, setSelectedNiches] = useState<string[]>([]);
  const [maxArtifacts, setMaxArtifacts] = useState(10);
  const [selectedTypes, setSelectedTypes] = useState<string[]>([]);

  const { data: niches, isLoading } = useQuery<Niche[]>({
    queryKey: ["/api/niches"],
  });

  const activeNiches = niches?.filter(n => n.status === "active") || [];

  const createRun = useMutation({
    mutationFn: async (data: { nicheId: string; maxArtifacts: number; widgetTypes: string[] }) => {
      const res = await apiRequest("POST", "/api/runs", data);
      return res.json();
    },
    onSuccess: (run) => {
      queryClient.invalidateQueries({ queryKey: ["/api/runs"] });
      queryClient.invalidateQueries({ queryKey: ["/api/metrics/factory"] });
      const warnings = Array.isArray(run.warnings) ? run.warnings : [];
      toast({
        title: run.aiConfigured ? "Factory run started" : "Factory run started with fallback mode",
        description: warnings[0] || `Run ${run.runId} created successfully.`,
      });
      setLocation(`/runs/${run.runId}`);
    },
    onError: (err: any) => {
      toast({
        title: "Failed to start run",
        description: err.message,
        variant: "destructive",
      });
    },
  });

  const handleStartRun = () => {
    if (selectedNiches.length === 0) {
      toast({
        title: "Select at least one niche",
        variant: "destructive",
      });
      return;
    }

    // Create a run for each selected niche
    for (const nicheId of selectedNiches) {
      createRun.mutate({ nicheId, maxArtifacts, widgetTypes: selectedTypes });
    }
  };

  const toggleNiche = (nicheId: string) => {
    setSelectedNiches(prev =>
      prev.includes(nicheId)
        ? prev.filter(id => id !== nicheId)
        : [...prev, nicheId]
    );
  };

  const toggleType = (type: string) => {
    setSelectedTypes(prev =>
      prev.includes(type)
        ? prev.filter(t => t !== type)
        : [...prev, type]
    );
  };

  const assetTypes = [
    { id: "ai-chat", label: "AI Chat Widget", description: "Live AI assistant for your niche" },
    { id: "ai-scorer", label: "AI Scorer", description: "AI analyzes & scores user input" },
    { id: "ai-simulator", label: "AI Simulator", description: "Role-play AI scenarios" },
    { id: "calculator", label: "Calculator", description: "Math-based ROI or cost tool" },
    { id: "assessment", label: "Assessment", description: "Multi-question scoring tool" },
    { id: "report-funnel", label: "Report Funnel", description: "Q&A → personalized report" },
  ];

  return (
    <div className="max-w-2xl">
      <PageHeader
        title="New Factory Run"
        description="Configure and start a new asset manufacturing pipeline"
      />

      <div className="space-y-6">
        {/* Niche Selection */}
        <div className="rounded-lg border border-[hsl(0_0%_10%)] bg-card p-5">
          <h3 className="text-sm font-medium text-foreground mb-3">Select Niches</h3>
          {isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-12 rounded-md" />
              ))}
            </div>
          ) : (
            <div className="space-y-2">
              {activeNiches.map((niche) => (
                <label
                  key={niche.nicheId}
                  data-testid={`checkbox-niche-${niche.nicheId}`}
                  className="flex items-center gap-3 p-3 rounded-md border border-[hsl(0_0%_10%)] hover:bg-[hsl(0_0%_9%)] transition-colors cursor-pointer"
                >
                  <Checkbox
                    checked={selectedNiches.includes(niche.nicheId)}
                    onCheckedChange={() => toggleNiche(niche.nicheId)}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-foreground">{niche.name}</div>
                    <div className="text-xs text-muted-foreground truncate">{niche.description}</div>
                  </div>
                </label>
              ))}
            </div>
          )}
        </div>

        {/* Max Artifacts */}
        <div className="rounded-lg border border-[hsl(0_0%_10%)] bg-card p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-medium text-foreground">Max Artifacts</h3>
            <span className="text-sm font-semibold text-primary tabular-nums" data-testid="text-max-artifacts">
              {maxArtifacts}
            </span>
          </div>
          <Slider
            data-testid="slider-max-artifacts"
            value={[maxArtifacts]}
            onValueChange={([v]) => setMaxArtifacts(v)}
            min={1}
            max={20}
            step={1}
            className="w-full"
          />
          <div className="flex justify-between text-[10px] text-muted-foreground mt-1 tabular-nums">
            <span>1</span>
            <span>20</span>
          </div>
        </div>

        {/* Asset Type Preference */}
        <div className="rounded-lg border border-[hsl(0_0%_10%)] bg-card p-5">
          <h3 className="text-sm font-medium text-foreground mb-1">Asset Type Preference</h3>
          <p className="text-xs text-muted-foreground mb-3">Optional — leave empty for all types</p>
          <div className="grid grid-cols-2 gap-2">
            {assetTypes.map((type) => (
              <label
                key={type.id}
                data-testid={`checkbox-type-${type.id}`}
                className="flex items-center gap-2.5 p-2.5 rounded-md border border-[hsl(0_0%_10%)] hover:bg-[hsl(0_0%_9%)] transition-colors cursor-pointer"
              >
                <Checkbox
                  checked={selectedTypes.includes(type.id)}
                  onCheckedChange={() => toggleType(type.id)}
                />
                <div>
                  <div className="text-xs font-medium text-foreground">{type.label}</div>
                  <div className="text-[10px] text-muted-foreground">{type.description}</div>
                </div>
              </label>
            ))}
          </div>
        </div>

        {/* Start Button */}
        <Button
          data-testid="button-start-run"
          onClick={handleStartRun}
          disabled={createRun.isPending || selectedNiches.length === 0}
          size="lg"
          className="w-full bg-primary hover:bg-primary/90 text-white h-12 text-sm font-semibold"
        >
          {createRun.isPending ? (
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
          ) : (
            <Rocket className="h-4 w-4 mr-2" />
          )}
          Start Factory Run
        </Button>
      </div>
    </div>
  );
}
