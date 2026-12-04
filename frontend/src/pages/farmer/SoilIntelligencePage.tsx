import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { AlertTriangle, Plus, Sparkles, Sprout, Trash2 } from "lucide-react";
import { cropApi, farmApi, soilApi } from "@/api/services";
import { useToast } from "@/context/ToastContext";
import { extractErrorMessage, formatDate } from "@/utils/format";
import { Badge, Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, Select, Textarea } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { Breadcrumbs, EmptyState } from "@/components/ui/Feedback";

function parseOptional(v: unknown): number | null {
  if (v === null || v === undefined) return null;
  const s = String(v).trim();
  if (s === "") return null;
  const n = Number(s);
  return Number.isNaN(n) ? null : n;
}

export function SoilIntelligencePage() {
  const queryClient = useQueryClient();
  const { success, error } = useToast();
  const [tab, setTab] = useState<"soil" | "observations" | "suitability" | "knowledge">("soil");
  const [soilModal, setSoilModal] = useState(false);
  const [obsModal, setObsModal] = useState(false);
  const [suitSoil, setSuitSoil] = useState("Red Sandy Loam");
  const [suitPh, setSuitPh] = useState(6.8);
  const [analyzeRecordId, setAnalyzeRecordId] = useState<string | null>(null);

  const { data: farms } = useQuery({ queryKey: ["farms", "all"], queryFn: () => farmApi.list(undefined, 0, 50) });
  const { data: crops } = useQuery({ queryKey: ["crops", "all"], queryFn: () => cropApi.list(undefined, 0, 50) });
  const { data: soilRecords } = useQuery({ queryKey: ["soil", "records"], queryFn: () => soilApi.listRecords(0, 50) });
  const { data: observations } = useQuery({
    queryKey: ["soil", "observations"],
    queryFn: () => soilApi.listObservations(0, 50),
  });
  const { data: knowledge } = useQuery({ queryKey: ["soil", "knowledge"], queryFn: () => soilApi.knowledgeBase() });
  const { data: suitability } = useQuery({
    queryKey: ["soil", "suitability", suitSoil, suitPh],
    queryFn: () => soilApi.suitability(suitSoil, suitPh),
  });
  const { data: soilAssessment } = useQuery({
    queryKey: ["soil", "analyze", analyzeRecordId],
    queryFn: () => soilApi.analyzeRecord(analyzeRecordId!),
    enabled: Boolean(analyzeRecordId),
  });

  const soilForm = useForm({
    defaultValues: {
      farmId: "",
      soilType: "Red Sandy Loam",
      ph: "6.8",
      nitrogen: "",
      phosphorus: "",
      potassium: "",
      organicCarbonPct: "",
      moisturePct: "",
      fertilityRating: "GOOD",
      testDate: new Date().toISOString().slice(0, 10),
      observations: "",
    },
  });

  const obsForm = useForm({
    defaultValues: {
      farmId: "",
      farmCropId: "",
      observationType: "PEST",
      severity: "MEDIUM",
      title: "",
      symptoms: "",
      affectedAreaPct: 10,
      recommendedAction: "",
      observedAt: new Date().toISOString().slice(0, 10),
    },
  });

  const createSoil = useMutation({
    mutationFn: (v: Record<string, unknown>) =>
      soilApi.createRecord({
        farmId: v.farmId,
        soilType: v.soilType,
        ph: Number(v.ph),
        nitrogen: parseOptional(v.nitrogen),
        phosphorus: parseOptional(v.phosphorus),
        potassium: parseOptional(v.potassium),
        organicCarbonPct: parseOptional(v.organicCarbonPct),
        moisturePct: parseOptional(v.moisturePct),
        fertilityRating: v.fertilityRating,
        testDate: v.testDate,
        observations: v.observations || null,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["soil", "records"] });
      setSoilModal(false);
      soilForm.reset();
      success("Manual soil reading saved");
    },
    onError: (err) => error("Failed to save soil reading", extractErrorMessage(err)),
  });

  const deleteSoil = useMutation({
    mutationFn: soilApi.deleteRecord,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["soil", "records"] }),
  });

  const createObs = useMutation({
    mutationFn: (v: Record<string, unknown>) =>
      soilApi.createObservation({
        ...v,
        farmCropId: v.farmCropId || null,
        affectedAreaPct: v.affectedAreaPct ? Number(v.affectedAreaPct) : null,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["soil", "observations"] });
      setObsModal(false);
      obsForm.reset();
      success("Field observation logged");
    },
    onError: (err) => error("Failed to save observation", extractErrorMessage(err)),
  });

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: "Dashboard", to: "/dashboard" }, { label: "Soil & Field Health" }]} />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-[#17283D] dark:text-[#F5F1E8]">
            Soil Nutrients &amp; Crop Knowledge
          </h1>
          <p className="text-sm text-[#667085] dark:text-[#A9B4C4]">
            Enter known soil readings manually (unknown values stay blank and are never fabricated), log field pests, and review crop suitability.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => setObsModal(true)} icon={<Plus className="h-4 w-4" />}>
            Log Field Observation
          </Button>
          <Button variant="accent" onClick={() => setSoilModal(true)} icon={<Plus className="h-4 w-4" />}>
            Enter Manual Soil Readings
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-[#E5E1D8] pb-2 dark:border-[#2C415A]">
        {[
          { id: "soil", label: "Manual Soil Readings" },
          { id: "observations", label: "Crop Health & Pests" },
          { id: "suitability", label: "Crop Suitability Checker" },
          { id: "knowledge", label: "Crop Knowledge Base" },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as typeof tab)}
            className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
              tab === t.id
                ? "bg-[#17283D] text-[#F5F1E8] dark:bg-[#F18B45] dark:text-[#17283D]"
                : "text-[#667085] hover:bg-[#EFEAE0] dark:text-[#A9B4C4] dark:hover:bg-[#263B53]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "soil" &&
        (!soilRecords || soilRecords.items.length === 0 ? (
          <EmptyState
            icon={<Sprout className="h-6 w-6" />}
            title="No manual soil readings recorded yet"
            description="Record available pH, Nitrogen, Phosphorus, Potassium, and Organic Carbon readings manually. Leave unknown nutrients blank."
            action={
              <Button size="sm" variant="accent" onClick={() => setSoilModal(true)} icon={<Plus className="h-4 w-4" />}>
                Add Manual Soil Reading
              </Button>
            }
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {(soilRecords?.items || []).map((r) => (
              <Card key={r.id} className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="font-bold text-[#17283D] dark:text-[#F5F1E8]">{r.farmName}</h2>
                    <p className="text-xs text-[#667085] dark:text-[#A9B4C4]">
                      {r.soilType} • Recorded {formatDate(r.testDate)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Badge tone="teal">pH {r.ph}</Badge>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setAnalyzeRecordId(r.id)}
                      icon={<Sparkles className="h-3.5 w-3.5" />}
                    >
                      Guidance
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => deleteSoil.mutate(r.id)}
                      icon={<Trash2 className="h-3.5 w-3.5 text-[#C94A4A]" />}
                      aria-label="Delete soil record"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-4 gap-2 rounded-xl border border-[#E5E1D8] bg-[#FAF7F0] p-3 text-center text-xs dark:border-[#2C415A] dark:bg-[#0F1B2B]">
                  <div>
                    <p className="text-[#667085]">N</p>
                    <p className="font-bold tabular-nums">{r.nitrogen ?? "Unknown"}</p>
                  </div>
                  <div>
                    <p className="text-[#667085]">P</p>
                    <p className="font-bold tabular-nums">{r.phosphorus ?? "Unknown"}</p>
                  </div>
                  <div>
                    <p className="text-[#667085]">K</p>
                    <p className="font-bold tabular-nums">{r.potassium ?? "Unknown"}</p>
                  </div>
                  <div>
                    <p className="text-[#667085]">Org C%</p>
                    <p className="font-bold tabular-nums">{r.organicCarbonPct ?? "Unknown"}</p>
                  </div>
                </div>
                {r.observations && <p className="text-xs text-[#667085] dark:text-[#A9B4C4]">{r.observations}</p>}
              </Card>
            ))}
          </div>
        ))}

      {tab === "observations" && (
        <div className="space-y-4">
          <div className="flex items-start gap-2 rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 text-xs text-[#17283D] dark:text-[#F5F1E8]">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#D99026]" />
            <span>
              Field observations logged here are self-recorded and NOT professionally verified diagnoses. Consult an
              approved agricultural expert before applying chemical treatments.
            </span>
          </div>
          {!observations || observations.items.length === 0 ? (
            <EmptyState
              icon={<AlertTriangle className="h-6 w-6" />}
              title="No field observations logged"
              description="Track pest sightings, leaf symptoms, disease symptoms, and plot health observations."
              action={
                <Button size="sm" variant="outline" onClick={() => setObsModal(true)} icon={<Plus className="h-4 w-4" />}>
                  Log First Observation
                </Button>
              }
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {(observations?.items || []).map((o) => (
                <Card key={o.id} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold">{o.title}</h3>
                    <div className="flex gap-1.5">
                      <Badge tone={o.severity === "HIGH" ? "red" : "amber"}>{o.severity}</Badge>
                      <Badge tone={o.expertVerified ? "teal" : "slate"}>
                        {o.expertVerified ? "Expert Verified" : "Self-Logged"}
                      </Badge>
                    </div>
                  </div>
                  <p className="text-xs text-[#667085] dark:text-[#A9B4C4]">
                    {o.observationType} • Observed {formatDate(o.observedAt)}
                  </p>
                  <p className="text-sm">{o.symptoms}</p>
                  {o.recommendedAction && (
                    <p className="text-xs text-[#667085] dark:text-[#A9B4C4]">
                      <strong>Action Note:</strong> {o.recommendedAction}
                    </p>
                  )}
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === "suitability" && (
        <div className="space-y-4">
          <Card className="grid gap-4 sm:grid-cols-2">
            <Input label="Soil Type" value={suitSoil} onChange={(e) => setSuitSoil(e.target.value)} />
            <Input
              label="Known Soil pH (0 - 14)"
              type="number"
              step="0.1"
              min={0}
              max={14}
              value={suitPh}
              onChange={(e) => setSuitPh(Number(e.target.value))}
            />
          </Card>

          {suitability && (
            <Card className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sprout className="h-5 w-5 text-[#F18B45]" />
                  <h2 className="text-lg font-bold">Reference Crops Compatible with pH {suitability.ph}</h2>
                </div>
                <Badge tone="amber">Advisory Only — Verify Local Conditions</Badge>
              </div>
              <p className="text-xs text-[#667085] dark:text-[#A9B4C4]">{suitability.uncertaintyDisclaimer}</p>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {suitability.candidates.map((c) => (
                  <div key={c.cropName} className="rounded-xl border border-[#E5E1D8] p-3.5 text-xs dark:border-[#2C415A]">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold">{c.cropName}</span>
                      <Badge tone="teal">pH {c.phRange}</Badge>
                    </div>
                    <p className="mt-1 text-[#667085] dark:text-[#A9B4C4]">{c.seasonSuitability}</p>
                    <p className="mt-2">{c.matchConfidenceNote}</p>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      )}

      {tab === "knowledge" && (
        <div className="grid gap-4 md:grid-cols-2">
          {(knowledge || []).map((k) => (
            <Card key={k.id} className="space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold">{k.cropName}</h3>
                <Badge tone="teal">pH {k.idealPhRange}</Badge>
              </div>
              <p><strong>Soils:</strong> {k.suitableSoilTypes}</p>
              <p><strong>Irrigation:</strong> {k.irrigationSchedule}</p>
              <p><strong>Nutrients:</strong> {k.nutrientGuidance}</p>
              <p><strong>Pests &amp; Diseases:</strong> {k.commonPestsDiseases}</p>
            </Card>
          ))}
        </div>
      )}

      <Modal open={soilModal} onClose={() => setSoilModal(false)} title="Enter Manual Soil Readings">
        <form onSubmit={soilForm.handleSubmit((v) => createSoil.mutate(v))} className="space-y-4">
          <Select label="Farm" required {...soilForm.register("farmId", { required: true })}>
            <option value="">Select farm...</option>
            {(farms?.items || []).map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </Select>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Soil Type" required {...soilForm.register("soilType", { required: true })} />
            <Input label="Soil pH" type="number" step="0.1" required {...soilForm.register("ph", { required: true })} />
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <Input label="Nitrogen (kg/ha, optional)" type="number" step="any" placeholder="Unknown" {...soilForm.register("nitrogen")} />
            <Input label="Phosphorus (kg/ha, optional)" type="number" step="any" placeholder="Unknown" {...soilForm.register("phosphorus")} />
            <Input label="Potassium (kg/ha, optional)" type="number" step="any" placeholder="Unknown" {...soilForm.register("potassium")} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Organic Carbon (%, optional)" type="number" step="0.01" placeholder="Unknown" {...soilForm.register("organicCarbonPct")} />
            <Input label="Observation Date" type="date" required {...soilForm.register("testDate", { required: true })} />
          </div>
          <Textarea label="Manual Field Soil Notes" {...soilForm.register("observations")} />
          <p className="text-xs text-[#667085] dark:text-[#A9B4C4]">
            Leave any unmeasured nutrient field empty—FarmWise keeps unknown readings explicitly unestimated.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setSoilModal(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="accent" loading={createSoil.isPending}>
              Save Soil Readings
            </Button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(analyzeRecordId)} onClose={() => setAnalyzeRecordId(null)} title="Nutrient & Fertilizer Guidance">
        {soilAssessment && (
          <div className="space-y-3 text-xs">
            <p className="text-sm font-bold">{soilAssessment.overallHealthSummary}</p>
            <div className="grid grid-cols-2 gap-2 rounded-xl bg-[#FAF7F0] p-3 dark:bg-[#0F1B2B] sm:grid-cols-3">
              <div><span>pH:</span> <strong>{soilAssessment.phCategory}</strong></div>
              <div><span>Nitrogen:</span> <strong>{soilAssessment.nitrogenStatus}</strong></div>
              <div><span>Phosphorus:</span> <strong>{soilAssessment.phosphorusStatus}</strong></div>
              <div><span>Potassium:</span> <strong>{soilAssessment.potassiumStatus}</strong></div>
              <div><span>Org Carbon:</span> <strong>{soilAssessment.organicCarbonStatus}</strong></div>
              <div><span>Salinity:</span> <strong>{soilAssessment.salinityStatus}</strong></div>
            </div>
            <div>
              <p className="font-bold">Fertilizer Guidance (Based on Available Data)</p>
              <ul className="mt-1 list-disc space-y-1 pl-4">
                {soilAssessment.fertilizerGuidance.map((g) => <li key={g}>{g}</li>)}
              </ul>
            </div>
            <div>
              <p className="font-bold">Soil Improvement Actions</p>
              <ul className="mt-1 list-disc space-y-1 pl-4">
                {soilAssessment.soilImprovementActions.map((a) => <li key={a}>{a}</li>)}
              </ul>
            </div>
            <p className="rounded-lg bg-amber-500/10 p-2 text-[#17283D] dark:text-[#F5F1E8]">
              {soilAssessment.disclaimer}
            </p>
          </div>
        )}
      </Modal>

      <Modal open={obsModal} onClose={() => setObsModal(false)} title="Log Crop Health / Pest Observation">
        <form onSubmit={obsForm.handleSubmit((v) => createObs.mutate(v))} className="space-y-4">
          <Select label="Farm" required {...obsForm.register("farmId", { required: true })}>
            <option value="">Select farm...</option>
            {(farms?.items || []).map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </Select>
          <Select label="Crop (Optional)" {...obsForm.register("farmCropId")}>
            <option value="">General plot</option>
            {(crops?.items || []).map((c) => (
              <option key={c.id} value={c.id}>
                {c.cropName}
              </option>
            ))}
          </Select>
          <div className="grid gap-4 sm:grid-cols-2">
            <Select label="Observation Type" {...obsForm.register("observationType")}>
              <option value="PEST">Pest</option>
              <option value="DISEASE">Disease</option>
              <option value="NUTRIENT_DEFICIENCY">Nutrient Deficiency</option>
              <option value="HEALTH_CHECK">Routine Health Check</option>
            </Select>
            <Select label="Severity" {...obsForm.register("severity")}>
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
            </Select>
          </div>
          <Input label="Title" required {...obsForm.register("title", { required: true })} />
          <Textarea label="Observed Symptoms" required {...obsForm.register("symptoms", { required: true })} />
          <Input label="Date Observed" type="date" required {...obsForm.register("observedAt", { required: true })} />
          <Textarea label="Preliminary Action / Notes" {...obsForm.register("recommendedAction")} />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setObsModal(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="accent" loading={createObs.isPending}>
              Save Observation
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
