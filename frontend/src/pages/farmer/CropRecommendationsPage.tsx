import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import {
  AlertCircle,
  AlertTriangle,
  BookmarkCheck,
  Calendar,
  CheckCircle2,
  CloudSun,
  Compass,
  Download,
  Droplets,
  FlaskConical,
  GitCompare,
  Info,
  Loader2,
  MapPin,
  Plus,
  Printer,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Sprout,
  Trash2,
  TrendingUp,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { farmApi, marketPriceApi, recommendationApi, soilApi } from "@/api/services";
import { useToast } from "@/context/ToastContext";
import { downloadBlob, extractErrorMessage, formatCurrencyINR, formatDate } from "@/utils/format";
import { detectCurrentLocation, type GeolocationState, type GeolocationStatus } from "@/utils/geolocation";
import type { CropRecommendation, MarketPriceItem, RecommendationItem } from "@/types/api";
import { Badge, Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Field";
import { Breadcrumbs, EmptyState, Skeleton } from "@/components/ui/Feedback";

function formatMetric(value: number | null | undefined, unit = ""): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return "Unavailable";
  }
  return unit ? `${value} ${unit}` : String(value);
}

function compatTone(level: string): "green" | "amber" | "red" {
  const up = level?.toUpperCase();
  if (up === "HIGH") return "green";
  if (up === "MODERATE" || up === "MEDIUM") return "amber";
  return "red";
}

function parseOptionalNumber(v: unknown): number | null {
  if (v === null || v === undefined) return null;
  const s = String(v).trim();
  if (s === "") return null;
  const n = Number(s);
  return Number.isNaN(n) ? null : n;
}

export function CropRecommendationsPage() {
  const queryClient = useQueryClient();
  const { success, error } = useToast();

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [compareRunIds, setCompareRunIds] = useState<string[]>([]);
  const [showRunCompare, setShowRunCompare] = useState(false);
  const [selectedCropIds, setSelectedCropIds] = useState<string[]>([]);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [exportingFormat, setExportingFormat] = useState<"PDF" | "CSV" | null>(null);
  const [geoState, setGeoState] = useState<GeolocationState>({ status: "idle" });

  const { data: farms } = useQuery({
    queryKey: ["farms", "all"],
    queryFn: () => farmApi.list(undefined, 0, 50),
  });

  const { data: soilRecords } = useQuery({
    queryKey: ["soil", "records", "all"],
    queryFn: () => soilApi.listRecords(0, 50),
  });

  const { data: history, isLoading } = useQuery({
    queryKey: ["recommendations", "list"],
    queryFn: recommendationApi.list,
  });

  const activeReport: CropRecommendation | undefined =
    history?.find((r) => r.id === selectedId) ?? history?.[0];

  const { data: marketFeed } = useQuery({
    queryKey: ["market-prices", "recommendations", activeReport?.state],
    queryFn: () => marketPriceApi.search({ state: activeReport?.state || undefined }),
    enabled: Boolean(activeReport),
  });

  const { data: comparison } = useQuery({
    queryKey: ["recommendations", "compare", compareRunIds],
    queryFn: () => recommendationApi.compare(compareRunIds),
    enabled: showRunCompare && compareRunIds.length >= 2,
  });

  const form = useForm({
    defaultValues: {
      farmId: "",
      state: "Telangana",
      district: "Warangal",
      mandal: "Parkal",
      village: "",
      latitude: "",
      longitude: "",
      farmSize: "4",
      areaUnit: "ACRES",
      soilType: "Red Sandy Loam",
      soilPh: "",
      nitrogen: "",
      phosphorus: "",
      potassium: "",
      ecDsM: "",
      organicCarbonPct: "",
      previousCrop: "",
      currentCrop: "",
      irrigationAvailable: "true",
      waterSource: "Borewell / Canal",
      waterAvailability: "MEDIUM",
      irrigationMethod: "Drip",
      season: "Kharif",
      plannedSowingDate: "",
      budgetInr: "100000",
      investmentPreference: "BALANCED",
      riskPreference: "MODERATE",
      laborAvailability: "MODERATE",
    },
  });

  const generateMutation = useMutation({
    mutationFn: (v: Record<string, unknown>) =>
      recommendationApi.generate({
        farmId: v.farmId || null,
        state: String(v.state || "").trim(),
        district: String(v.district || "").trim(),
        mandal: v.mandal ? String(v.mandal).trim() : null,
        village: v.village ? String(v.village).trim() : null,
        latitude: parseOptionalNumber(v.latitude),
        longitude: parseOptionalNumber(v.longitude),
        farmSize: Number(v.farmSize),
        areaUnit: v.areaUnit,
        soilType: v.soilType,
        soilPh: parseOptionalNumber(v.soilPh),
        nitrogen: parseOptionalNumber(v.nitrogen),
        phosphorus: parseOptionalNumber(v.phosphorus),
        potassium: parseOptionalNumber(v.potassium),
        ecDsM: parseOptionalNumber(v.ecDsM),
        organicCarbonPct: parseOptionalNumber(v.organicCarbonPct),
        previousCrop: v.previousCrop ? String(v.previousCrop).trim() : null,
        currentCrop: v.currentCrop ? String(v.currentCrop).trim() : null,
        irrigationAvailable: String(v.irrigationAvailable) === "true",
        waterSource: v.waterSource ? String(v.waterSource).trim() : null,
        waterAvailability: v.waterAvailability,
        irrigationMethod: v.irrigationMethod ? String(v.irrigationMethod).trim() : null,
        season: v.season,
        plannedSowingDate: v.plannedSowingDate || null,
        budgetInr: parseOptionalNumber(v.budgetInr),
        investmentPreference: v.investmentPreference,
        riskPreference: v.riskPreference,
        laborAvailability: v.laborAvailability,
      }),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ["recommendations", "list"] });
      setSelectedId(created.id);
      setSelectedCropIds([]);
      success("Crop recommendation saved", `${created.district}, ${created.state} • ${created.season}`);
    },
    onError: (err) => error("Generation failed", extractErrorMessage(err)),
  });

  const refreshWeatherMutation = useMutation({
    mutationFn: (id: string) => recommendationApi.refreshWeather(id),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["recommendations", "list"] });
      if (res.weatherChanged) {
        success("Weather updated & advisory recalculated", res.statusMessage);
      } else {
        success("Live weather checked", res.statusMessage);
      }
    },
    onError: (err) => error("Weather refresh failed", extractErrorMessage(err)),
  });

  const deleteMutation = useMutation({
    mutationFn: recommendationApi.remove,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["recommendations", "list"] });
      setSelectedId(null);
      setSelectedCropIds([]);
      success("Saved recommendation deleted");
    },
    onError: (err) => error("Delete failed", extractErrorMessage(err)),
  });

  const handleExport = async (id: string, format: "PDF" | "CSV") => {
    setExportingFormat(format);
    try {
      const blob = await recommendationApi.exportReport(id, format);
      downloadBlob(blob, `farmwise-recommendation-${id.slice(0, 8)}.${format.toLowerCase()}`);
      success(`${format} exported`, "Recommendation report downloaded.");
    } catch (err) {
      error("Export failed", extractErrorMessage(err));
    } finally {
      setExportingFormat(null);
    }
  };

  const toggleRunCompare = (id: string) => {
    setCompareRunIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev.slice(-2), id]));
  };

  const toggleCropCompare = (cropId: string) => {
    setSelectedCropIds((prev) =>
      prev.includes(cropId) ? prev.filter((x) => x !== cropId) : [...prev.slice(-3), cropId],
    );
  };

  const handleDetectLocation = async () => {
    try {
      setGeoState({ status: "locating", message: "Requesting device location..." });
      const detected = await detectCurrentLocation({
        onStatusChange: (status, message) => setGeoState({ status, message }),
      });
      if (detected.state) form.setValue("state", detected.state);
      if (detected.district || detected.city) {
        form.setValue("district", detected.district || detected.city);
      }
      if (detected.city) form.setValue("village", detected.city);
      form.setValue("latitude", detected.latitude.toFixed(5));
      form.setValue("longitude", detected.longitude.toFixed(5));
      setGeoState({ status: "success", result: detected });
      success("GPS Location Captured", `${detected.district || detected.city}, ${detected.state}`);
    } catch (err: unknown) {
      const customErr = err as { code?: GeolocationStatus; message?: string };
      const status = customErr.code || "error";
      const message = customErr.message || "Unable to detect device location.";
      setGeoState({ status, message });
      error("Location Lookup", message);
    }
  };

  const applySelectedFarm = (farmId: string) => {
    form.setValue("farmId", farmId);
    const chosen = farms?.items.find((f) => f.id === farmId);
    if (chosen) {
      if (chosen.location?.state) form.setValue("state", chosen.location.state);
      if (chosen.location?.district) form.setValue("district", chosen.location.district);
      if (chosen.location?.mandal) form.setValue("mandal", chosen.location.mandal);
      if (chosen.location?.villageOrCity) form.setValue("village", chosen.location.villageOrCity);
      if (chosen.location?.latitude !== undefined && chosen.location?.latitude !== null) {
        form.setValue("latitude", String(chosen.location.latitude));
      }
      if (chosen.location?.longitude !== undefined && chosen.location?.longitude !== null) {
        form.setValue("longitude", String(chosen.location.longitude));
      }
      if (chosen.soilType) form.setValue("soilType", chosen.soilType);
      if (chosen.irrigationType) form.setValue("irrigationMethod", chosen.irrigationType);
      form.setValue("farmSize", String(chosen.landArea));
      form.setValue("areaUnit", chosen.areaUnit || "ACRES");

      const latestSoil = soilRecords?.items.find((s) => s.farmId === farmId);
      if (latestSoil) {
        if (latestSoil.ph !== null && latestSoil.ph !== undefined) form.setValue("soilPh", String(latestSoil.ph));
        if (latestSoil.nitrogen !== null && latestSoil.nitrogen !== undefined)
          form.setValue("nitrogen", String(latestSoil.nitrogen));
        if (latestSoil.phosphorus !== null && latestSoil.phosphorus !== undefined)
          form.setValue("phosphorus", String(latestSoil.phosphorus));
        if (latestSoil.potassium !== null && latestSoil.potassium !== undefined)
          form.setValue("potassium", String(latestSoil.potassium));
        if (latestSoil.ecDsM !== null && latestSoil.ecDsM !== undefined)
          form.setValue("ecDsM", String(latestSoil.ecDsM));
        if (latestSoil.organicCarbonPct !== null && latestSoil.organicCarbonPct !== undefined)
          form.setValue("organicCarbonPct", String(latestSoil.organicCarbonPct));
      }
    }
  };

  const comparedCrops: RecommendationItem[] = useMemo(() => {
    if (!activeReport) return [];
    if (selectedCropIds.length >= 2) {
      return activeReport.recommendations.filter((r) => selectedCropIds.includes(r.id));
    }
    return [];
  }, [activeReport, selectedCropIds]);

  const matchingMarketPrices: MarketPriceItem[] = useMemo(() => {
    if (!activeReport || !marketFeed?.prices) return [];
    const cropTokens = activeReport.recommendations.map((r) => r.cropName.toLowerCase().split("(")[0].trim());
    return marketFeed.prices.filter((mp) =>
      cropTokens.some(
        (token) =>
          mp.commodity.toLowerCase().includes(token) ||
          token.includes(mp.commodity.toLowerCase().split(" ")[0]),
      ),
    );
  }, [activeReport, marketFeed]);

  const scoreChartData = useMemo(() => {
    if (!activeReport) return [];
    return activeReport.recommendations.map((item) => ({
      name: item.cropName.length > 16 ? `${item.cropName.slice(0, 14)}…` : item.cropName,
      fullName: item.cropName,
      score: item.suitabilityScore,
    }));
  }, [activeReport]);

  return (
    <div className="space-y-6">
      <div className="no-print">
        <Breadcrumbs
          items={[
            { label: "Dashboard", to: "/dashboard" },
            { label: "Crop Recommendation Output" },
          ]}
        />
      </div>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Badge tone="navy">Explainable Agronomy Advisory</Badge>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#17283D] dark:text-[#F5F1E8]">
            Crop Recommendation Output & Suitability Matrix
          </h1>
          <p className="mt-1 max-w-3xl text-sm text-[#667085] dark:text-[#A9B4C4]">
            Ranked seasonal crop suitability grounded in your submitted location, manually entered soil NPK/pH values,
            water profile, live weather (when connected), and reference mandi prices. All estimates are planning ranges,
            never guarantees.
          </p>
        </div>

        <div className="no-print flex flex-wrap gap-2">
          {compareRunIds.length >= 2 && (
            <Button
              variant={showRunCompare ? "secondary" : "outline"}
              onClick={() => setShowRunCompare((s) => !s)}
              icon={<GitCompare className="h-4 w-4" />}
            >
              {showRunCompare ? "Hide Run Comparison" : `Compare Runs (${compareRunIds.length})`}
            </Button>
          )}
          <Link to="/dashboard">
            <Button variant="outline" size="sm">
              Back to Dashboard
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Farm & Soil Input Panel */}
        <Card className="no-print h-fit space-y-4 lg:col-span-4">
          <div className="flex items-center gap-2 font-bold text-[#17283D] dark:text-[#F5F1E8]">
            <Sparkles className="h-5 w-5 text-[#F18B45]" />
            <span>Run New Crop Analysis</span>
          </div>

          <form onSubmit={form.handleSubmit((v) => generateMutation.mutate(v))} className="space-y-3">
            <Select
              label="Auto-fill from Saved Farm"
              {...form.register("farmId", {
                onChange: (e) => applySelectedFarm(e.target.value),
              })}
              hint="Selecting a farm also pre-fills your location, soil type, and latest manually recorded soil readings."
            >
              <option value="">Manual entry / new plot...</option>
              {(farms?.items || []).map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name} ({f.location?.district}, {f.location?.state})
                </option>
              ))}
            </Select>

            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#667085] dark:text-[#A9B4C4]">
                Or detect field coordinates automatically:
              </span>
              <button
                type="button"
                onClick={handleDetectLocation}
                disabled={geoState.status === "locating" || geoState.status === "geocoding"}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E1D8] bg-[#F5F1E8] px-3 py-1.5 text-xs font-semibold text-[#17283D] transition hover:bg-[#EFEAE0] disabled:opacity-60 dark:border-[#2C415A] dark:bg-[#263B53] dark:text-[#F5F1E8]"
              >
                {geoState.status === "locating" || geoState.status === "geocoding" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#F18B45]" />
                ) : (
                  <MapPin className="h-3.5 w-3.5 text-[#F18B45]" />
                )}
                <span>
                  {geoState.status === "locating" || geoState.status === "geocoding"
                    ? "Detecting GPS..."
                    : "Use GPS Location"}
                </span>
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Input label="State" required {...form.register("state", { required: true })} />
              <Input label="District" required {...form.register("district", { required: true })} />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Input label="Mandal / Taluka" {...form.register("mandal")} />
              <Input label="Village" {...form.register("village")} />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Input label="Latitude (Optional)" type="number" step="any" placeholder="17.9689" {...form.register("latitude")} />
              <Input label="Longitude (Optional)" type="number" step="any" placeholder="79.5941" {...form.register("longitude")} />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                label="Farm Size"
                type="number"
                step="0.1"
                min="0.1"
                required
                {...form.register("farmSize", { required: true })}
              />
              <Select label="Unit" {...form.register("areaUnit")}>
                <option value="ACRES">Acres</option>
                <option value="HECTARES">Hectares</option>
              </Select>
            </div>

            <Select label="Season" {...form.register("season")}>
              <option value="Kharif">Kharif (Vanakalam)</option>
              <option value="Rabi">Rabi (Yasangi)</option>
              <option value="Zaid">Zaid (Summer)</option>
            </Select>

            <div className="grid gap-3 sm:grid-cols-2">
              <Select label="Soil Type" {...form.register("soilType")}>
                <option value="Red Sandy Loam">Red Sandy Loam (Chalka)</option>
                <option value="Black Cotton Soil">Black Cotton Soil (Regur)</option>
                <option value="Alluvial Loam">Alluvial Loam</option>
                <option value="Clay Loam">Clay Loam</option>
              </Select>
              <Select label="Water Availability" {...form.register("waterAvailability")}>
                <option value="HIGH">High (Canal / Assured Borewell)</option>
                <option value="MEDIUM">Medium (Intermittent / Drip)</option>
                <option value="LOW">Low (Mostly Rainfed)</option>
              </Select>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-4">
              <Input label="Soil pH" type="number" step="0.1" placeholder="6.8" {...form.register("soilPh")} />
              <Input label="N (kg/ha)" type="number" step="0.1" placeholder="220" {...form.register("nitrogen")} />
              <Input label="P (kg/ha)" type="number" step="0.1" placeholder="20" {...form.register("phosphorus")} />
              <Input label="K (kg/ha)" type="number" step="0.1" placeholder="190" {...form.register("potassium")} />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Input label="Target Budget (INR ₹)" type="number" step="100" {...form.register("budgetInr")} />
              <Select label="Risk Appetite" {...form.register("riskPreference")}>
                <option value="LOW">Low Risk</option>
                <option value="MODERATE">Moderate</option>
                <option value="HIGH">Commercial / High</option>
              </Select>
            </div>

            <button
              type="button"
              onClick={() => setShowAdvanced((s) => !s)}
              className="text-xs font-semibold text-[#F18B45] hover:underline"
            >
              {showAdvanced ? "− Hide advanced soil & water fields" : "+ Add EC, organic carbon, rotation & irrigation method"}
            </button>

            {showAdvanced && (
              <div className="space-y-3 rounded-xl border border-[#E5E1D8] bg-[#F5F1E8] p-3 dark:border-[#2C415A] dark:bg-[#0F1B2B]">
                <div className="grid gap-2.5 sm:grid-cols-2">
                  <Input label="EC (dS/m)" type="number" step="0.01" placeholder="0.35" {...form.register("ecDsM")} />
                  <Input
                    label="Organic Carbon (%)"
                    type="number"
                    step="0.01"
                    placeholder="0.55"
                    {...form.register("organicCarbonPct")}
                  />
                </div>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  <Input label="Previous Crop" placeholder="e.g. Cotton" {...form.register("previousCrop")} />
                  <Input label="Planned Sowing" type="date" {...form.register("plannedSowingDate")} />
                </div>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  <Select label="Irrigation Available" {...form.register("irrigationAvailable")}>
                    <option value="true">Yes — Irrigated</option>
                    <option value="false">No — Rainfed only</option>
                  </Select>
                  <Input label="Irrigation Method" placeholder="Drip / Furrow" {...form.register("irrigationMethod")} />
                </div>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  <Select label="Investment Profile" {...form.register("investmentPreference")}>
                    <option value="BALANCED">Balanced</option>
                    <option value="LOW_COST">Low Input Cost</option>
                    <option value="HIGH_RETURN">High Commercial</option>
                  </Select>
                  <Select label="Labor Availability" {...form.register("laborAvailability")}>
                    <option value="MODERATE">Moderate</option>
                    <option value="HIGH">Adequate</option>
                    <option value="LOW">Constrained</option>
                  </Select>
                </div>
              </div>
            )}

            <Button
              type="submit"
              loading={generateMutation.isPending}
              className="w-full"
              icon={<Plus className="h-4 w-4" />}
            >
              Compute & Save Top-5 Advisory
            </Button>
          </form>
        </Card>

        {/* Right: Detailed Recommendation Output */}
        <div className="space-y-6 lg:col-span-8">
          {showRunCompare && comparison && (
            <Card className="space-y-3 border-[#F18B45]/50 dark:border-[#F18B45]/60">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-xl font-bold">Saved Run Comparison</h2>
                <Button size="sm" variant="ghost" onClick={() => setShowRunCompare(false)}>
                  Close
                </Button>
              </div>
              <p className="text-xs text-[#667085] dark:text-[#A9B4C4]">{comparison.comparisonNote}</p>
              <div className="grid gap-3 sm:grid-cols-2">
                {comparison.reports.map((rep) => (
                  <div key={rep.id} className="rounded-xl border border-[#E5E1D8] p-3.5 text-xs dark:border-[#2C415A]">
                    <p className="font-bold">
                      {rep.district}, {rep.state} ({rep.season})
                    </p>
                    <p className="text-[#667085] dark:text-[#A9B4C4]">
                      {rep.farmSize} {rep.areaUnit} • {rep.soilType} • pH {formatMetric(rep.soilPh)}
                    </p>
                    <ul className="mt-2 space-y-1.5">
                      {rep.recommendations.slice(0, 3).map((rec) => (
                        <li key={rec.id} className="flex items-center justify-between">
                          <span>
                            #{rec.rankOrder} {rec.cropName}
                          </span>
                          <Badge tone="teal">{rec.suitabilityScore}/100</Badge>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {isLoading ? (
            <div className="space-y-4">
              <Skeleton className="h-40" />
              <Skeleton className="h-72" />
            </div>
          ) : !activeReport ? (
            <EmptyState
              icon={<Compass className="h-6 w-6" />}
              title="No crop recommendation reports yet"
              description="Submit your farm location, soil NPK/pH, season, and water availability on the left to generate an explainable Top-5 crop recommendation report."
            />
          ) : (
            <div className="space-y-6">
              {/* Report Header & Submitted Farm Summary */}
              <Card className="space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone="green">
                        <BookmarkCheck className="h-3.5 w-3.5" /> Saved Report
                      </Badge>
                      <Badge tone="blue">{activeReport.season}</Badge>
                      <Badge tone="slate">
                        {activeReport.farmSize} {activeReport.areaUnit}
                      </Badge>
                    </div>
                    <h2 className="font-display text-2xl font-bold sm:text-3xl">
                      {[activeReport.village, activeReport.mandal, activeReport.district, activeReport.state]
                        .filter(Boolean)
                        .join(", ")}
                    </h2>
                    <p className="text-xs text-[#667085] dark:text-[#A9B4C4]">
                      Generated {formatDate(activeReport.createdAt)} • Weather Source:{" "}
                      <strong>{activeReport.weatherProvider || "Unavailable"}</strong>
                    </p>
                  </div>

                  <div className="no-print flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      loading={refreshWeatherMutation.isPending}
                      onClick={() => refreshWeatherMutation.mutate(activeReport.id)}
                      icon={<RefreshCw className="h-3.5 w-3.5" />}
                    >
                      Refresh Weather
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => window.print()}
                      icon={<Printer className="h-3.5 w-3.5" />}
                    >
                      Print
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      loading={exportingFormat === "PDF"}
                      onClick={() => handleExport(activeReport.id, "PDF")}
                      icon={<Download className="h-3.5 w-3.5" />}
                    >
                      Export PDF
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      loading={exportingFormat === "CSV"}
                      onClick={() => handleExport(activeReport.id, "CSV")}
                      icon={<Download className="h-3.5 w-3.5" />}
                    >
                      Export CSV
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      aria-label="Delete saved recommendation"
                      onClick={() => deleteMutation.mutate(activeReport.id)}
                      icon={<Trash2 className="h-3.5 w-3.5 text-red-600" />}
                    />
                  </div>
                </div>

                {/* Submitted Farm, Soil pH/NPK & Water Context */}
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  <div className="rounded-xl border border-[#E5E1D8] bg-[#F5F1E8] p-3.5 dark:border-[#2C415A] dark:bg-[#0F1B2B]">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#667085] dark:text-[#A9B4C4]">
                      <MapPin className="h-3.5 w-3.5 text-[#F18B45]" /> Farm & Soil Type
                    </div>
                    <p className="mt-1 text-sm font-bold">{activeReport.soilType}</p>
                    <p className="text-xs text-[#667085] dark:text-[#A9B4C4]">
                      Area: {activeReport.farmSize} {activeReport.areaUnit}
                      {activeReport.previousCrop ? ` • Prev: ${activeReport.previousCrop}` : ""}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#E5E1D8] bg-[#F5F1E8] p-3.5 dark:border-[#2C415A] dark:bg-[#0F1B2B]">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#667085] dark:text-[#A9B4C4]">
                      <FlaskConical className="h-3.5 w-3.5 text-[#F18B45]" /> Soil pH & EC
                    </div>
                    <p className="mt-1 text-sm font-bold">
                      pH: {formatMetric(activeReport.soilPh)}
                    </p>
                    <p className="text-xs text-[#667085] dark:text-[#A9B4C4]">
                      EC: {formatMetric(activeReport.ecDsM, "dS/m")} • OC: {formatMetric(activeReport.organicCarbonPct, "%")}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#E5E1D8] bg-[#F5F1E8] p-3.5 dark:border-[#2C415A] dark:bg-[#0F1B2B]">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#667085] dark:text-[#A9B4C4]">
                      <Sprout className="h-3.5 w-3.5 text-[#F18B45]" /> Soil NPK (kg/ha)
                    </div>
                    <p className="mt-1 text-sm font-bold">
                      N: {formatMetric(activeReport.nitrogen)} • P: {formatMetric(activeReport.phosphorus)}
                    </p>
                    <p className="text-xs text-[#667085] dark:text-[#A9B4C4]">
                      K: {formatMetric(activeReport.potassium)}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#E5E1D8] bg-[#F5F1E8] p-3.5 dark:border-[#2C415A] dark:bg-[#0F1B2B]">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#667085] dark:text-[#A9B4C4]">
                      <Droplets className="h-3.5 w-3.5 text-[#2F8F83]" /> Water & Budget
                    </div>
                    <p className="mt-1 text-sm font-bold">
                      {activeReport.irrigationAvailable ? "Irrigated" : "Rainfed"} ({activeReport.waterAvailability || "MEDIUM"})
                    </p>
                    <p className="text-xs text-[#667085] dark:text-[#A9B4C4]">
                      Budget:{" "}
                      {activeReport.budgetInr !== null && activeReport.budgetInr !== undefined
                        ? formatCurrencyINR(activeReport.budgetInr)
                        : "Unavailable"}
                    </p>
                  </div>
                </div>

                {activeReport.weatherSummary && (
                  <div className="flex items-start gap-2.5 rounded-xl bg-[#F5F1E8] p-3 text-xs dark:bg-[#263B53]">
                    <CloudSun className="mt-0.5 h-4 w-4 shrink-0 text-[#F18B45]" />
                    <div>
                      <span className="font-bold">Weather Context: </span>
                      <span>{activeReport.weatherSummary}</span>
                    </div>
                  </div>
                )}

                {activeReport.missingDataNotes && (
                  <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <div>
                      <p className="font-bold">Missing Information & Input Gaps</p>
                      <p className="mt-0.5 leading-relaxed">{activeReport.missingDataNotes}</p>
                    </div>
                  </div>
                )}
              </Card>

              {/* Suitability Chart + Crop Compare Bar */}
              <Card className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-xl font-bold">Suitability Score Overview (Top 5)</h3>
                    <p className="text-xs text-[#667085] dark:text-[#A9B4C4]">
                      Select 2 to 4 recommended crops below to compare economics, inputs, and risks side by side.
                    </p>
                  </div>
                  {selectedCropIds.length > 0 && (
                    <Badge tone="blue">{selectedCropIds.length} selected for crop comparison</Badge>
                  )}
                </div>
                <div className="h-52 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={scoreChartData} margin={{ top: 8, right: 12, left: -12, bottom: 4 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E5E1D8" opacity={0.6} />
                      <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                      <Tooltip
                        formatter={(value) => [`${value} / 100`, "Suitability Score"]}
                        labelFormatter={(_, payload) => payload?.[0]?.payload?.fullName || ""}
                      />
                      <Bar dataKey="score" fill="#F18B45" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Card>

              {/* Side-by-Side Crop Comparison Matrix */}
              {comparedCrops.length >= 2 && (
                <Card className="space-y-3 border-[#F18B45]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <GitCompare className="h-5 w-5 text-[#F18B45]" />
                      <h3 className="font-display text-xl font-bold">
                        Compare Selected Crops ({comparedCrops.length})
                      </h3>
                    </div>
                    <Button size="sm" variant="ghost" onClick={() => setSelectedCropIds([])}>
                      Clear Selection
                    </Button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-[#E5E1D8] text-left text-xs dark:divide-[#2C415A]">
                      <thead className="bg-[#F5F1E8] font-semibold dark:bg-[#263B53]">
                        <tr>
                          <th className="px-3 py-2.5">Metric</th>
                          {comparedCrops.map((crop) => (
                            <th key={crop.id} className="px-3 py-2.5 font-bold">
                              #{crop.rankOrder} {crop.cropName}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E5E1D8] dark:divide-[#2C415A]">
                        <tr>
                          <td className="px-3 py-2 font-semibold">Suitability Score</td>
                          {comparedCrops.map((c) => (
                            <td key={c.id} className="px-3 py-2 font-bold text-[#17283D] dark:text-[#F18B45]">
                              {c.suitabilityScore} / 100
                            </td>
                          ))}
                        </tr>
                        <tr>
                          <td className="px-3 py-2 font-semibold">Soil / Climate / Water Fit</td>
                          {comparedCrops.map((c) => (
                            <td key={c.id} className="px-3 py-2">
                              {c.soilCompatibility} / {c.climateCompatibility} / {c.waterCompatibility}
                            </td>
                          ))}
                        </tr>
                        <tr>
                          <td className="px-3 py-2 font-semibold">Sowing Window & Duration</td>
                          {comparedCrops.map((c) => (
                            <td key={c.id} className="px-3 py-2">
                              {c.sowingWindow} ({c.cropDuration})
                            </td>
                          ))}
                        </tr>
                        <tr>
                          <td className="px-3 py-2 font-semibold">Water Requirement</td>
                          {comparedCrops.map((c) => (
                            <td key={c.id} className="px-3 py-2">{c.waterRequirement}</td>
                          ))}
                        </tr>
                        <tr>
                          <td className="px-3 py-2 font-semibold">Est. Yield (Planning Band)</td>
                          {comparedCrops.map((c) => (
                            <td key={c.id} className="px-3 py-2">{c.estYieldRange}</td>
                          ))}
                        </tr>
                        <tr>
                          <td className="px-3 py-2 font-semibold">Est. Input Cost</td>
                          {comparedCrops.map((c) => (
                            <td key={c.id} className="px-3 py-2">{c.cultivationCostRange}</td>
                          ))}
                        </tr>
                        <tr>
                          <td className="px-3 py-2 font-semibold">Indicative Revenue</td>
                          {comparedCrops.map((c) => (
                            <td key={c.id} className="px-3 py-2">{c.indicativeRevenueRange}</td>
                          ))}
                        </tr>
                        <tr>
                          <td className="px-3 py-2 font-semibold">Est. Profit Range</td>
                          {comparedCrops.map((c) => (
                            <td key={c.id} className="px-3 py-2 font-bold">{c.estProfitRange}</td>
                          ))}
                        </tr>
                        <tr>
                          <td className="px-3 py-2 font-semibold">Major Risks</td>
                          {comparedCrops.map((c) => (
                            <td key={c.id} className="px-3 py-2 text-[#667085] dark:text-[#A9B4C4]">
                              {c.majorRisks}
                            </td>
                          ))}
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </Card>
              )}

              {/* Detailed Top-5 Crop Cards */}
              <div className="space-y-4">
                {activeReport.recommendations.map((item) => {
                  const isCompared = selectedCropIds.includes(item.id);
                  return (
                    <Card
                      key={item.id}
                      className={`space-y-4 transition ${isCompared ? "border-[#F18B45] ring-1 ring-[#F18B45]/40" : ""}`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#17283D] text-sm font-bold text-white dark:bg-[#F18B45]">
                            #{item.rankOrder}
                          </span>
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="font-display text-xl font-bold">{item.cropName}</h3>
                              <Badge tone="slate">{item.category}</Badge>
                            </div>
                            <p className="mt-0.5 flex flex-wrap items-center gap-3 text-xs text-[#667085] dark:text-[#A9B4C4]">
                              <span className="inline-flex items-center gap-1">
                                <Calendar className="h-3.5 w-3.5" /> Sowing: {item.sowingWindow}
                              </span>
                              <span>Duration: {item.cropDuration}</span>
                              <span className="inline-flex items-center gap-1">
                                <Droplets className="h-3.5 w-3.5" /> Water: {item.waterRequirement}
                              </span>
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <Badge tone="teal">Suitability {item.suitabilityScore} / 100</Badge>
                          <Button
                            size="sm"
                            variant={isCompared ? "primary" : "outline"}
                            className="no-print"
                            onClick={() => toggleCropCompare(item.id)}
                          >
                            {isCompared ? "✓ In Compare" : "Compare Crop"}
                          </Button>
                        </div>
                      </div>

                      {/* Compatibility Pills */}
                      <div className="flex flex-wrap gap-2 text-xs">
                        <Badge tone={compatTone(item.soilCompatibility)}>Soil Fit: {item.soilCompatibility}</Badge>
                        <Badge tone={compatTone(item.climateCompatibility)}>Climate Fit: {item.climateCompatibility}</Badge>
                        <Badge tone={compatTone(item.waterCompatibility)}>Water Fit: {item.waterCompatibility}</Badge>
                      </div>

                      {/* Why Recommended */}
                      <div className="rounded-xl bg-[#F5F1E8] p-3.5 text-sm leading-relaxed text-[#17283D] dark:bg-[#0F1B2B] dark:text-[#E5E1D8]">
                        <span className="font-bold">Why recommended: </span>
                        {item.explanation}
                      </div>

                      {/* Economics & Yield Planning Range */}
                      <div>
                        <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#667085] dark:text-[#A9B4C4]">
                          Planning Estimates (Indicative Bands — Not Guaranteed)
                        </p>
                        <div className="grid gap-3 rounded-xl bg-[#F5F1E8] p-3.5 text-xs dark:bg-[#263B53] sm:grid-cols-2 xl:grid-cols-5">
                          <div>
                            <span className="text-[#667085] dark:text-[#A9B4C4]">Potential Yield</span>
                            <p className="mt-0.5 font-bold">{item.estYieldRange}</p>
                          </div>
                          <div>
                            <span className="text-[#667085] dark:text-[#A9B4C4]">Est. Input Cost</span>
                            <p className="mt-0.5 font-bold">{item.cultivationCostRange}</p>
                          </div>
                          <div>
                            <span className="text-[#667085] dark:text-[#A9B4C4]">Market Price Ref</span>
                            <p className="mt-0.5 font-bold">{item.indicativeSellingPrice}</p>
                          </div>
                          <div>
                            <span className="text-[#667085] dark:text-[#A9B4C4]">Indicative Revenue</span>
                            <p className="mt-0.5 font-bold">{item.indicativeRevenueRange}</p>
                          </div>
                          <div>
                            <span className="text-[#667085] dark:text-[#A9B4C4]">Indicative Margin</span>
                            <p className="mt-0.5 font-bold text-[#2F8F83] dark:text-[#45B1A3]">
                              {item.estProfitRange}
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Nutrients & Risks */}
                      <div className="grid gap-3 text-xs sm:grid-cols-2">
                        <div className="rounded-xl border border-[#E5E1D8] p-3 dark:border-[#2C415A]">
                          <p className="font-bold text-[#17283D] dark:text-[#F5F1E8]">Nutrient Requirements</p>
                          <p className="mt-1 leading-relaxed text-[#667085] dark:text-[#A9B4C4]">
                            {item.nutrientRequirements}
                          </p>
                        </div>
                        <div className="rounded-xl border border-amber-200/80 bg-amber-50/40 p-3 dark:border-amber-900/50 dark:bg-amber-950/20">
                          <p className="flex items-center gap-1.5 font-bold text-amber-900 dark:text-amber-300">
                            <ShieldAlert className="h-3.5 w-3.5" /> Risks & Limitations
                          </p>
                          <p className="mt-1 leading-relaxed text-[#667085] dark:text-[#CBD5E1]">
                            {item.majorRisks} {item.limitations}
                          </p>
                        </div>
                      </div>
                    </Card>
                  );
                })}
              </div>

              {/* Market Demand & Reference Mandi Prices */}
              {marketFeed && (
                <Card className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <TrendingUp className="h-5 w-5 text-[#F18B45]" />
                      <h3 className="font-display text-xl font-bold">Market Demand & Reference Mandi Prices</h3>
                    </div>
                    <Badge tone={marketFeed.containsSampleData ? "amber" : "teal"}>
                      {marketFeed.containsSampleData ? "Sample Reference Data" : marketFeed.providerName}
                    </Badge>
                  </div>
                  <p className="text-xs text-[#667085] dark:text-[#A9B4C4]">{marketFeed.notice}</p>

                  {matchingMarketPrices.length > 0 ? (
                    <div className="overflow-x-auto">
                      <table className="min-w-full divide-y divide-[#E5E1D8] text-left text-xs dark:divide-[#2C415A]">
                        <thead className="bg-[#F5F1E8] font-semibold dark:bg-[#263B53]">
                          <tr>
                            <th className="px-3 py-2">Commodity</th>
                            <th className="px-3 py-2">Market / District</th>
                            <th className="px-3 py-2">Min – Max</th>
                            <th className="px-3 py-2">Modal Price</th>
                            <th className="px-3 py-2">Source & Date</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E5E1D8] dark:divide-[#2C415A]">
                          {matchingMarketPrices.map((mp) => (
                            <tr key={mp.id}>
                              <td className="px-3 py-2 font-bold">
                                {mp.commodity} {mp.variety ? `(${mp.variety})` : ""}
                              </td>
                              <td className="px-3 py-2">
                                {mp.marketName}, {mp.district}
                              </td>
                              <td className="px-3 py-2">
                                {formatCurrencyINR(mp.minPriceInr)} – {formatCurrencyINR(mp.maxPriceInr)}
                              </td>
                              <td className="px-3 py-2 font-bold text-[#17283D] dark:text-[#F18B45]">
                                {formatCurrencyINR(mp.modalPriceInr)} / {mp.unit}
                              </td>
                              <td className="px-3 py-2 text-[#667085] dark:text-[#A9B4C4]">
                                {mp.dataSource} • {formatDate(mp.priceDate)}{" "}
                                {mp.sampleData ? "(Sample)" : ""}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p className="text-xs text-[#667085] dark:text-[#A9B4C4]">
                      No exact commodity price rows matched in {activeReport.state};{" "}
                      <Link to="/app/market-prices" className="font-semibold text-[#F18B45] underline">
                        open full Mandi Price Intelligence
                      </Link>{" "}
                      to browse all regional yards.
                    </p>
                  )}
                </Card>
              )}

              {/* Assumptions, Data Sources & Official Disclaimer */}
              <Card className="space-y-3 bg-[#F5F1E8] dark:bg-[#263B53]">
                <div className="flex items-center gap-2 font-bold">
                  <Info className="h-4 w-4 text-[#F18B45]" />
                  <span>Assumptions, Provenance & Planning Disclaimer</span>
                </div>
                <div className="grid gap-4 text-xs sm:grid-cols-2">
                  <div>
                    <p className="font-semibold">Key Agronomic Assumptions</p>
                    <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[#667085] dark:text-[#A9B4C4]">
                      {activeReport.assumptions.map((a) => (
                        <li key={a}>{a}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="font-semibold">Data Sources</p>
                    <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[#667085] dark:text-[#A9B4C4]">
                      {activeReport.dataSources.map((s) => (
                        <li key={s}>{s}</li>
                      ))}
                    </ul>
                  </div>
                </div>
                <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <p className="font-medium leading-relaxed">{activeReport.disclaimer}</p>
                </div>
              </Card>
            </div>
          )}

          {/* Saved Recommendation History */}
          {history && history.length > 0 && (
            <Card className="no-print space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-lg font-bold">
                  Saved Recommendation Runs ({history.length})
                </h3>
                <span className="text-xs text-[#667085] dark:text-[#A9B4C4]">
                  Select 2+ runs to compare seasons or soil conditions
                </span>
              </div>
              <div className="space-y-2">
                {history.map((h) => (
                  <div
                    key={h.id}
                    className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 text-xs ${
                      activeReport?.id === h.id
                        ? "border-[#17283D] bg-[#F5F1E8] dark:border-[#F18B45] dark:bg-[#263B53]"
                        : "border-[#E5E1D8] dark:border-[#2C415A]"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedId(h.id);
                        setSelectedCropIds([]);
                      }}
                      className="flex items-center gap-2 text-left font-semibold"
                    >
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#2F8F83]" />
                      <span>
                        {h.district}, {h.state} • {h.season} • Top: {h.recommendations[0]?.cropName || "—"} (
                        {formatDate(h.createdAt)})
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleRunCompare(h.id)}
                      className={`rounded-lg px-3 py-1.5 font-semibold transition ${
                        compareRunIds.includes(h.id)
                          ? "bg-[#17283D] text-white dark:bg-[#F18B45]"
                          : "bg-[#F5F1E8] hover:bg-[#E5E1D8] dark:bg-[#263B53]"
                      }`}
                    >
                      {compareRunIds.includes(h.id) ? "Selected" : "Compare Run"}
                    </button>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
