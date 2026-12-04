import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, Stethoscope, Trash2, Upload } from "lucide-react";
import { cropApi, diagnosisApi, farmApi } from "@/api/services";
import { useToast } from "@/context/ToastContext";
import { extractErrorMessage, formatDateTime } from "@/utils/format";
import { Badge, Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, Select, Textarea } from "@/components/ui/Field";
import { Breadcrumbs, EmptyState } from "@/components/ui/Feedback";

export function CropDoctorPage() {
  const queryClient = useQueryClient();
  const { success, error } = useToast();
  const [cropName, setCropName] = useState("Turmeric");
  const [farmId, setFarmId] = useState("");
  const [farmCropId, setFarmCropId] = useState("");
  const [symptomsNote, setSymptomsNote] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const { data: farms } = useQuery({ queryKey: ["farms", "all"], queryFn: () => farmApi.list(undefined, 0, 50) });
  const { data: crops } = useQuery({ queryKey: ["crops", "all"], queryFn: () => cropApi.list(undefined, 0, 50) });
  const { data: history, isLoading } = useQuery({ queryKey: ["diagnosis", "list"], queryFn: diagnosisApi.list });

  const uploadMutation = useMutation({
    mutationFn: () => {
      if (!file) throw new Error("Select a crop or leaf photo first.");
      return diagnosisApi.upload({
        cropName,
        farmId: farmId || undefined,
        farmCropId: farmCropId || undefined,
        symptomsNote: symptomsNote || undefined,
        file,
      });
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["diagnosis", "list"] });
      setFile(null);
      setPreviewUrl(null);
      setSymptomsNote("");
      success("Crop Doctor analysis saved", res.predictedIssue);
    },
    onError: (err) => error("Upload failed", extractErrorMessage(err)),
  });

  const deleteMutation = useMutation({
    mutationFn: diagnosisApi.remove,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["diagnosis", "list"] });
      success("Diagnosis record removed");
    },
  });

  const handleFileChange = (selected: File | null) => {
    setFile(selected);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(selected ? URL.createObjectURL(selected) : null);
  };

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: "Dashboard", to: "/app/farmer" }, { label: "AI Crop Doctor" }]} />

      <div>
        <h1 className="font-display text-3xl font-bold">AI Crop Doctor</h1>
        <p className="text-sm text-[#667085] dark:text-[#A9B4C4]">
          Upload clear leaf or crop photographs to check disease status. Unconfigured live vision providers explicitly
          report screening status instead of guessing chemical pesticide dosages.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="h-fit space-y-4 lg:col-span-5">
          <div className="flex items-center gap-2 font-bold">
            <Stethoscope className="h-5 w-5 text-[#F18B45]" />
            Submit Leaf / Crop Photo
          </div>

          <Input label="Crop Name" required value={cropName} onChange={(e) => setCropName(e.target.value)} placeholder="e.g., Cotton, Paddy, Chilli, Turmeric" />

          <div className="grid gap-3 sm:grid-cols-2">
            <Select label="Farm (Optional)" value={farmId} onChange={(e) => setFarmId(e.target.value)}>
              <option value="">General / Unlinked</option>
              {(farms?.items || []).map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </Select>
            <Select label="Planted Crop (Optional)" value={farmCropId} onChange={(e) => setFarmCropId(e.target.value)}>
              <option value="">None</option>
              {(crops?.items || []).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.cropName}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium">Crop / Leaf Image (JPG, PNG, WEBP)</label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => handleFileChange(e.target.files?.[0] || null)}
              className="block w-full rounded-xl border border-[#E5E1D8] bg-white p-2 text-xs dark:border-[#2C415A] dark:bg-[#0F1B2B]"
            />
            {previewUrl && (
              <img src={previewUrl} alt="Selected leaf preview" className="mt-3 h-44 w-full rounded-xl object-cover" />
            )}
          </div>

          <Textarea
            label="Observed Symptoms"
            placeholder="Describe spots, wilting, yellowing margins, or pest presence..."
            value={symptomsNote}
            onChange={(e) => setSymptomsNote(e.target.value)}
          />

          <Button
            className="w-full"
            disabled={!cropName || !file}
            loading={uploadMutation.isPending}
            onClick={() => uploadMutation.mutate()}
            icon={<Upload className="h-4 w-4" />}
          >
            Analyze Crop Photograph
          </Button>
        </Card>

        <div className="space-y-4 lg:col-span-7">
          {isLoading ? (
            <Card>Loading diagnosis history...</Card>
          ) : !history || history.length === 0 ? (
            <EmptyState
              icon={<Stethoscope className="h-6 w-6" />}
              title="No Crop Doctor submissions yet"
              description="Upload a clear close-up photo of affected leaves or stems to store and screen field symptoms."
            />
          ) : (
            history.map((d) => (
              <Card key={d.id} className="space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="font-bold">{d.cropName} — {d.predictedIssue}</h2>
                      <Badge tone={d.aiConfigured ? "green" : "amber"}>
                        {d.aiConfigured ? "AI Vision Configured" : "Awaiting Live AI Key"}
                      </Badge>
                    </div>
                    <p className="text-xs text-[#667085] dark:text-[#A9B4C4]">
                      Submitted {formatDateTime(d.createdAt)} • Provider: {d.providerName} • Status: {d.diagnosisStatus}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => deleteMutation.mutate(d.id)}
                    icon={<Trash2 className="h-3.5 w-3.5 text-red-600" />}
                  />
                </div>

                {d.symptomsNote && (
                  <p className="text-xs"><strong>Symptoms Logged:</strong> {d.symptomsNote}</p>
                )}
                <p className="text-sm text-[#475467] dark:text-[#CBD5E1]">{d.explanation}</p>

                <div className="rounded-xl bg-[#F5F1E8] p-3 text-xs dark:bg-[#263B53]">
                  <p><strong>Safe Guidance:</strong> {d.safeGuidance}</p>
                  <p className="mt-1"><strong>Next Steps:</strong> {d.recommendedNextSteps}</p>
                </div>

                <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-2.5 text-[11px] text-amber-950 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>{d.disclaimer}</span>
                </div>
              </Card>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
