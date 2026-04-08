import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import StatusBadge from "@/components/StatusBadge";
import EmptyState from "@/components/EmptyState";
import PageHeader from "@/components/PageHeader";
import { parseJsonSafe } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { Globe, ChevronDown, ChevronRight, Plus, Pencil, Lightbulb, Sparkles } from "lucide-react";
import type { Niche } from "@shared/schema";

// === Discover Niches suggestions ===
const DISCOVER_SUGGESTIONS = [
  {
    name: "Real Estate Agents",
    description: "Lead generation tools for realtors and brokerages targeting buyer/seller acquisition.",
    painPoints: [
      "Lead follow-up response time too slow",
      "Competing with discount brokerages",
      "Open house conversion rates below 5%",
    ],
  },
  {
    name: "Financial Advisors",
    description: "Assets for independent financial advisors and RIAs focused on client acquisition.",
    painPoints: [
      "Compliance-restricted marketing channels",
      "Difficulty reaching younger demographics",
      "Referral pipeline inconsistency",
    ],
  },
  {
    name: "Chiropractors & Physical Therapy",
    description: "Patient acquisition and retention tools for chiropractic and PT practices.",
    painPoints: [
      "Insurance reimbursement rates declining",
      "Patient plan completion rates under 50%",
      "New patient acquisition cost too high",
    ],
  },
  {
    name: "Auto Repair / Body Shops",
    description: "Lead magnets for automotive repair shops targeting customer retention and new business.",
    painPoints: [
      "Customer trust deficit around repair estimates",
      "Competition from dealer service departments",
      "Seasonal slowdowns in repair volume",
    ],
  },
  {
    name: "Veterinary Clinics",
    description: "Marketing tools for vet clinics to drive pet owner acquisition and retention.",
    painPoints: [
      "Pet owner price sensitivity on preventive care",
      "Vet tech staffing shortages",
      "Competing with low-cost vaccine clinics",
    ],
  },
  {
    name: "Insurance Agents",
    description: "Lead generation assets for independent insurance agents across P&C and life lines.",
    painPoints: [
      "Direct-to-consumer carrier competition",
      "Policy renewal retention rates dropping",
      "Cross-selling conversion rates below 10%",
    ],
  },
];

// === Form state type ===
interface NicheFormData {
  name: string;
  description: string;
  priority: number;
  targetPersonas: string;
  knownPainPoints: string;
  complianceNotes: string;
}

const emptyForm: NicheFormData = {
  name: "",
  description: "",
  priority: 3,
  targetPersonas: "",
  knownPainPoints: "",
  complianceNotes: "",
};

export default function NichesPage() {
  const { data: nichesList, isLoading } = useQuery<Niche[]>({
    queryKey: ["/api/niches"],
  });

  const { data: nichePerf } = useQuery<{
    nicheId: string;
    name: string;
    ideasGenerated: number;
    artifactsDeployed: number;
    passRate: number;
  }[]>({ queryKey: ["/api/metrics/niches"] });

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingNicheId, setEditingNicheId] = useState<string | null>(null);
  const [formData, setFormData] = useState<NicheFormData>(emptyForm);

  const openAddDialog = (prefill?: Partial<NicheFormData>) => {
    setEditingNicheId(null);
    setFormData({ ...emptyForm, ...(prefill || {}) });
    setDialogOpen(true);
  };

  const openEditDialog = (niche: Niche) => {
    setEditingNicheId(niche.nicheId);
    const personas = parseJsonSafe<string[]>(niche.targetPersonas, []);
    const painPoints = parseJsonSafe<string[]>(niche.knownPainPoints, []);
    const compliance = parseJsonSafe<string[]>(niche.complianceNotes, []);
    setFormData({
      name: niche.name,
      description: niche.description || "",
      priority: niche.priority ?? 3,
      targetPersonas: personas.join(", "),
      knownPainPoints: painPoints.join("\n"),
      complianceNotes: compliance.join("\n"),
    });
    setDialogOpen(true);
  };

  return (
    <div>
      <PageHeader
        title="Niches"
        description="Target verticals and their configuration"
        actions={
          <Button
            size="sm"
            className="bg-primary hover:bg-primary/90"
            onClick={() => openAddDialog()}
            data-testid="button-add-niche"
          >
            <Plus className="h-3.5 w-3.5 mr-1.5" />
            Add Niche
          </Button>
        }
      />

      {isLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-64 rounded-lg" />
          ))}
        </div>
      ) : !nichesList || nichesList.length === 0 ? (
        <EmptyState icon={Globe} title="No niches configured" />
      ) : (
        <div className="space-y-4">
          {nichesList.filter(n => n.status !== "archived").map((niche) => {
            const perf = nichePerf?.find(p => p.nicheId === niche.nicheId);
            return (
              <NicheCard
                key={niche.nicheId}
                niche={niche}
                performance={perf}
                onEdit={() => openEditDialog(niche)}
              />
            );
          })}
        </div>
      )}

      {/* Discover Niches Section */}
      <div className="mt-10">
        <div className="flex items-center gap-2 mb-4">
          <Sparkles className="h-4 w-4 text-purple-400" />
          <h2 className="text-sm font-semibold text-foreground">Discover Niches</h2>
          <span className="text-xs text-muted-foreground">Suggested B2B verticals</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {DISCOVER_SUGGESTIONS.map((suggestion) => (
            <div
              key={suggestion.name}
              data-testid={`discover-card-${suggestion.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}
              className="rounded-lg border border-[hsl(0_0%_10%)] bg-card p-4 flex flex-col"
            >
              <div className="flex items-start justify-between gap-2 mb-2">
                <div className="flex items-center gap-2">
                  <Lightbulb className="h-3.5 w-3.5 text-amber-400 flex-shrink-0" />
                  <h3 className="text-sm font-medium text-foreground">{suggestion.name}</h3>
                </div>
              </div>
              <p className="text-xs text-muted-foreground mb-3">{suggestion.description}</p>
              <ul className="space-y-1 mb-4 flex-1">
                {suggestion.painPoints.map((point, i) => (
                  <li key={i} className="text-xs text-foreground/70 flex items-start gap-1.5">
                    <span className="text-red-400/50 mt-0.5">•</span>
                    {point}
                  </li>
                ))}
              </ul>
              <Button
                size="sm"
                variant="outline"
                className="w-full border-purple-500/30 text-purple-400 hover:bg-purple-500/10 hover:text-purple-300"
                onClick={() => openAddDialog({
                  name: suggestion.name,
                  description: suggestion.description,
                  knownPainPoints: suggestion.painPoints.join("\n"),
                })}
                data-testid={`button-add-pipeline-${suggestion.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}
              >
                <Plus className="h-3 w-3 mr-1" />
                Add to Pipeline
              </Button>
            </div>
          ))}
        </div>
      </div>

      {/* Add / Edit Dialog */}
      <NicheFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        formData={formData}
        setFormData={setFormData}
        editingNicheId={editingNicheId}
      />
    </div>
  );
}

// === NicheCard component ===
function NicheCard({
  niche,
  performance,
  onEdit,
}: {
  niche: Niche;
  performance?: { ideasGenerated: number; artifactsDeployed: number; passRate: number };
  onEdit: () => void;
}) {
  const [glossaryOpen, setGlossaryOpen] = useState(false);

  const painPoints = parseJsonSafe<string[]>(niche.knownPainPoints, []);
  const personas = parseJsonSafe<string[]>(niche.targetPersonas, []);
  const glossary = parseJsonSafe<Record<string, string>>(niche.jargonGlossary, {});
  const compliance = parseJsonSafe<string[]>(niche.complianceNotes, []);

  return (
    <div
      data-testid={`niche-card-${niche.nicheId}`}
      className="rounded-lg border border-[hsl(0_0%_10%)] bg-card p-5"
    >
      <div className="flex items-start justify-between gap-4 mb-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h3 className="text-base font-semibold text-foreground">{niche.name}</h3>
            <StatusBadge status={niche.status} />
            <span className="text-[10px] text-muted-foreground tabular-nums">Priority: {niche.priority}</span>
          </div>
          {niche.description && (
            <p className="text-sm text-muted-foreground">{niche.description}</p>
          )}
        </div>

        <div className="flex items-center gap-3 flex-shrink-0">
          {/* Performance metrics */}
          {performance && (
            <div className="flex gap-6">
              <div className="text-center">
                <div className="text-lg font-semibold text-foreground tabular-nums">{performance.ideasGenerated}</div>
                <div className="text-[10px] text-muted-foreground">Ideas</div>
              </div>
              <div className="text-center">
                <div className="text-lg font-semibold text-foreground tabular-nums">{performance.artifactsDeployed}</div>
                <div className="text-[10px] text-muted-foreground">Complete</div>
              </div>
              <div className="text-center">
                <div className="text-lg font-semibold text-foreground tabular-nums">{performance.passRate}%</div>
                <div className="text-[10px] text-muted-foreground">Pass Rate</div>
              </div>
            </div>
          )}
          <Button
            size="sm"
            variant="ghost"
            onClick={onEdit}
            className="h-7 px-2 text-muted-foreground hover:text-foreground"
            data-testid={`button-edit-niche-${niche.nicheId}`}
          >
            <Pencil className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Pain Points */}
        <div>
          <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">Pain Points</h4>
          <ul className="space-y-1">
            {painPoints.map((point, i) => (
              <li key={i} className="text-xs text-foreground flex items-start gap-1.5">
                <span className="text-red-400/60 mt-0.5">•</span>
                {point}
              </li>
            ))}
          </ul>
        </div>

        {/* Personas */}
        <div>
          <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">Target Personas</h4>
          <div className="flex flex-wrap gap-1.5">
            {personas.map((persona, i) => (
              <span
                key={i}
                className="inline-flex items-center px-2 py-0.5 text-xs rounded-md bg-[hsl(0_0%_12%)] text-foreground"
              >
                {persona}
              </span>
            ))}
          </div>

          {compliance.length > 0 && (
            <div className="mt-3">
              <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">Compliance</h4>
              <ul className="space-y-1">
                {compliance.map((note, i) => (
                  <li key={i} className="text-xs text-amber-400/80 flex items-start gap-1.5">
                    <span className="text-amber-400/40 mt-0.5">⚠</span>
                    {note}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* Jargon Glossary */}
      {Object.keys(glossary).length > 0 && (
        <div className="mt-4 pt-3 border-t border-[hsl(0_0%_10%)]">
          <button
            onClick={() => setGlossaryOpen(!glossaryOpen)}
            className="flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
            data-testid={`toggle-glossary-${niche.nicheId}`}
          >
            {glossaryOpen ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
            Jargon Glossary ({Object.keys(glossary).length} terms)
          </button>
          {glossaryOpen && (
            <div className="mt-2 grid grid-cols-1 md:grid-cols-2 gap-1.5">
              {Object.entries(glossary).map(([term, def]) => (
                <div key={term} className="text-xs">
                  <span className="font-medium text-foreground">{term}</span>
                  <span className="text-muted-foreground"> — {def}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// === Niche Form Dialog ===
function NicheFormDialog({
  open,
  onOpenChange,
  formData,
  setFormData,
  editingNicheId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  formData: NicheFormData;
  setFormData: (data: NicheFormData) => void;
  editingNicheId: string | null;
}) {
  const { toast } = useToast();

  const createMutation = useMutation({
    mutationFn: async (data: NicheFormData) => {
      const body = {
        name: data.name,
        description: data.description || null,
        priority: data.priority,
        targetPersonas: data.targetPersonas
          ? data.targetPersonas.split(",").map(s => s.trim()).filter(Boolean)
          : [],
        knownPainPoints: data.knownPainPoints
          ? data.knownPainPoints.split("\n").map(s => s.trim()).filter(Boolean)
          : [],
        complianceNotes: data.complianceNotes
          ? data.complianceNotes.split("\n").map(s => s.trim()).filter(Boolean)
          : [],
      };
      const res = await apiRequest("POST", "/api/niches", body);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/niches"] });
      queryClient.invalidateQueries({ queryKey: ["/api/metrics/niches"] });
      onOpenChange(false);
      toast({ title: "Niche created" });
    },
    onError: (err: Error) => {
      toast({ title: "Failed to create niche", description: err.message, variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (data: NicheFormData) => {
      const body = {
        name: data.name,
        description: data.description || null,
        priority: data.priority,
        targetPersonas: data.targetPersonas
          ? data.targetPersonas.split(",").map(s => s.trim()).filter(Boolean)
          : [],
        knownPainPoints: data.knownPainPoints
          ? data.knownPainPoints.split("\n").map(s => s.trim()).filter(Boolean)
          : [],
        complianceNotes: data.complianceNotes
          ? data.complianceNotes.split("\n").map(s => s.trim()).filter(Boolean)
          : [],
      };
      const res = await apiRequest("PATCH", `/api/niches/${editingNicheId}`, body);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/niches"] });
      queryClient.invalidateQueries({ queryKey: ["/api/metrics/niches"] });
      onOpenChange(false);
      toast({ title: "Niche updated" });
    },
    onError: (err: Error) => {
      toast({ title: "Failed to update niche", description: err.message, variant: "destructive" });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return;
    if (editingNicheId) {
      updateMutation.mutate(formData);
    } else {
      createMutation.mutate(formData);
    }
  };

  const isPending = createMutation.isPending || updateMutation.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg bg-[hsl(0_0%_7%)] border-[hsl(0_0%_12%)]">
        <DialogHeader>
          <DialogTitle className="text-foreground">
            {editingNicheId ? "Edit Niche" : "Add Niche"}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4" data-testid="niche-form">
          <div>
            <Label htmlFor="niche-name" className="text-xs text-muted-foreground">Name *</Label>
            <Input
              id="niche-name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g., Dental Practices"
              className="mt-1 bg-[hsl(0_0%_5%)] border-[hsl(0_0%_12%)]"
              data-testid="input-niche-name"
              required
            />
          </div>

          <div>
            <Label htmlFor="niche-desc" className="text-xs text-muted-foreground">Description</Label>
            <Textarea
              id="niche-desc"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Brief description of this vertical..."
              rows={2}
              className="mt-1 bg-[hsl(0_0%_5%)] border-[hsl(0_0%_12%)]"
              data-testid="input-niche-description"
            />
          </div>

          <div>
            <Label className="text-xs text-muted-foreground">Priority: {formData.priority}</Label>
            <Slider
              value={[formData.priority]}
              onValueChange={(v) => setFormData({ ...formData, priority: v[0] })}
              min={1}
              max={5}
              step={1}
              className="mt-2"
              data-testid="slider-priority"
            />
            <div className="flex justify-between text-[10px] text-muted-foreground mt-1">
              <span>Low</span>
              <span>High</span>
            </div>
          </div>

          <div>
            <Label htmlFor="niche-personas" className="text-xs text-muted-foreground">Target Personas (comma-separated)</Label>
            <Input
              id="niche-personas"
              value={formData.targetPersonas}
              onChange={(e) => setFormData({ ...formData, targetPersonas: e.target.value })}
              placeholder="Practice Owner, Office Manager, Marketing Director"
              className="mt-1 bg-[hsl(0_0%_5%)] border-[hsl(0_0%_12%)]"
              data-testid="input-niche-personas"
            />
          </div>

          <div>
            <Label htmlFor="niche-pain" className="text-xs text-muted-foreground">Known Pain Points (one per line)</Label>
            <Textarea
              id="niche-pain"
              value={formData.knownPainPoints}
              onChange={(e) => setFormData({ ...formData, knownPainPoints: e.target.value })}
              placeholder={"Patient no-shows\nHigh acquisition costs\nStaff turnover"}
              rows={3}
              className="mt-1 bg-[hsl(0_0%_5%)] border-[hsl(0_0%_12%)]"
              data-testid="input-niche-pain-points"
            />
          </div>

          <div>
            <Label htmlFor="niche-compliance" className="text-xs text-muted-foreground">Compliance Notes (one per line)</Label>
            <Textarea
              id="niche-compliance"
              value={formData.complianceNotes}
              onChange={(e) => setFormData({ ...formData, complianceNotes: e.target.value })}
              placeholder="HIPAA compliance required"
              rows={2}
              className="mt-1 bg-[hsl(0_0%_5%)] border-[hsl(0_0%_12%)]"
              data-testid="input-niche-compliance"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
              className="text-muted-foreground"
              data-testid="button-cancel-niche"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isPending || !formData.name.trim()}
              className="bg-primary hover:bg-primary/90"
              data-testid="button-save-niche"
            >
              {isPending ? "Saving..." : editingNicheId ? "Update Niche" : "Create Niche"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
