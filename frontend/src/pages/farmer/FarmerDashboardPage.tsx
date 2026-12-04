import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Calendar,
  CalendarCheck,
  CheckCircle2,
  CloudSun,
  Compass,
  FlaskConical,
  IndianRupee,
  MapPin,
  Package,
  Plus,
  ShoppingBag,
  Sprout,
  Store,
  TrendingUp,
  Truck,
} from "lucide-react";
import {
  calendarApi,
  cropApi,
  cultivationApi,
  farmApi,
  farmerApi,
  recommendationApi,
  soilApi,
  weatherApi,
} from "@/api/services";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { Badge, Card } from "@/components/ui/Card";
import { Breadcrumbs, EmptyState, Skeleton } from "@/components/ui/Feedback";
import { Button } from "@/components/ui/Button";
import { extractErrorMessage, formatCurrencyINR, formatDate } from "@/utils/format";

function metricText(v: number | null | undefined, unit = ""): string {
  if (v === null || v === undefined || Number.isNaN(v)) return "Unavailable";
  return unit ? `${v} ${unit}` : String(v);
}

const GROWTH_STAGES = [
  "LAND_PREP",
  "SOWING",
  "GERMINATION",
  "VEGETATIVE",
  "FLOWERING",
  "FRUITING",
  "MATURITY",
  "HARVESTING",
  "HARVESTED",
];

function growthProgressPct(stage?: string): number {
  if (!stage) return 15;
  const normalized = stage.toUpperCase();
  const idx = GROWTH_STAGES.indexOf(normalized);
  if (idx >= 0) return Math.round(((idx + 1) / GROWTH_STAGES.length) * 100);
  if (normalized.includes("ROOT") || normalized.includes("TILLER")) return 35;
  if (normalized.includes("FLOWER") || normalized.includes("PANICLE")) return 60;
  if (normalized.includes("HARVEST")) return 95;
  return 45;
}

export function FarmerDashboardPage() {
  const { user } = useAuth();
  const { success, error } = useToast();
  const queryClient = useQueryClient();
  const [selectedFarmId, setSelectedFarmId] = useState<string>("");

  const { data: dashboard, isLoading: dashLoading } = useQuery({
    queryKey: ["farmer", "dashboard"],
    queryFn: farmerApi.dashboard,
  });

  const { data: farmsPage, isLoading: farmsLoading } = useQuery({
    queryKey: ["farms", "dashboard"],
    queryFn: () => farmApi.list(undefined, 0, 50),
  });

  const { data: cropsPage } = useQuery({
    queryKey: ["crops", "dashboard", selectedFarmId],
    queryFn: () => cropApi.list(selectedFarmId || undefined, 0, 50),
  });

  const { data: soilPage } = useQuery({
    queryKey: ["soil", "dashboard"],
    queryFn: () => soilApi.listRecords(0, 50),
  });

  const { data: calendars } = useQuery({
    queryKey: ["calendar", "dashboard", selectedFarmId],
    queryFn: () => calendarApi.list(selectedFarmId || undefined),
  });

  const { data: recommendations } = useQuery({
    queryKey: ["recommendations", "dashboard"],
    queryFn: recommendationApi.list,
  });

  const { data: earnings } = useQuery({
    queryKey: ["farmer", "earnings"],
    queryFn: farmerApi.earnings,
  });

  const { data: sellerOrders } = useQuery({
    queryKey: ["farmer", "seller-orders"],
    queryFn: farmerApi.mySellerOrders,
  });

  const { data: selectedFarmWeather } = useQuery({
    queryKey: ["weather", "farm", selectedFarmId],
    queryFn: () => weatherApi.forFarm(selectedFarmId),
    enabled: Boolean(selectedFarmId),
  });

  const completeTaskMutation = useMutation({
    mutationFn: (taskId: string) => cultivationApi.updateTaskStatus(taskId, "COMPLETED"),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["farmer", "dashboard"] });
      success("Task marked completed");
    },
    onError: (err) => error("Could not update task", extractErrorMessage(err)),
  });

  const farms = useMemo(() => farmsPage?.items || [], [farmsPage]);
  const selectedFarm = useMemo(
    () => farms.find((f) => f.id === selectedFarmId) || null,
    [farms, selectedFarmId],
  );

  const visibleFarms = selectedFarm ? [selectedFarm] : farms;
  const totalLandArea = visibleFarms.reduce((acc, f) => acc + (Number(f.landArea) || 0), 0);
  const allCrops = useMemo(() => cropsPage?.items || [], [cropsPage]);
  const activeCrops = useMemo(
    () =>
      allCrops.filter(
        (c) =>
          c.cultivationStatus?.toUpperCase() !== "HARVESTED" &&
          c.cultivationStatus?.toUpperCase() !== "CANCELLED",
      ),
    [allCrops],
  );
  const cultivatedArea = activeCrops.reduce((acc, c) => acc + (Number(c.plantedArea) || 0), 0);

  const filteredSoil = useMemo(() => {
    const list = soilPage?.items || [];
    if (!selectedFarmId) return list;
    return list.filter((s) => s.farmId === selectedFarmId);
  }, [soilPage, selectedFarmId]);
  const latestSoil = filteredSoil[0] || null;

  const filteredTasks = useMemo(() => {
    const tasks = dashboard?.upcomingTasks || [];
    if (!selectedFarmId) return tasks;
    return tasks.filter((t) => t.farmId === selectedFarmId);
  }, [dashboard, selectedFarmId]);

  const weather = selectedFarmId && selectedFarmWeather ? selectedFarmWeather : dashboard?.primaryFarmWeather;

  if (dashLoading || farmsLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-14 w-80" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
        </div>
        <Skeleton className="h-72" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: "Farm Management Dashboard" }]} />

      {/* Welcome Header & Multi-Farm Selector */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Badge tone="green">Farmer Operations Hub</Badge>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight">
            Welcome back, {user?.fullName?.split(" ")[0] || "Farmer"}
          </h1>
          <p className="mt-1 text-sm text-[#667085] dark:text-[#A9B4C4]">
            Manage cultivated holdings, crop stages, soil & weather intelligence, recommendations, and direct sales.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {farms.length > 0 && (
            <div className="min-w-56">
              <label htmlFor="farm-selector" className="sr-only">
                Select farm
              </label>
              <select
                id="farm-selector"
                value={selectedFarmId}
                onChange={(e) => setSelectedFarmId(e.target.value)}
                className="h-11 w-full rounded-xl border border-[#E5E1D8] bg-white px-3.5 text-sm font-semibold text-[#17283D] focus:border-[#F18B45] focus:outline-none dark:border-[#2C415A] dark:bg-[#17283D] dark:text-[#F5F1E8]"
              >
                <option value="">All Farms ({farms.length})</option>
                {farms.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name} ({f.landArea} {f.areaUnit})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <Card padding="p-4" className="bg-[#F5F1E8]/70 dark:bg-[#263B53]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-bold uppercase tracking-wider text-[#17283D] dark:text-[#F18B45]">
            Quick Actions
          </span>
          <div className="flex flex-wrap gap-2">
            <Link to="/app/crops">
              <Button size="sm" icon={<Plus className="h-3.5 w-3.5" />}>
                Add Crop
              </Button>
            </Link>
            <Link to="/crop-recommendations">
              <Button size="sm" variant="secondary" icon={<Compass className="h-3.5 w-3.5" />}>
                Request Recommendations
              </Button>
            </Link>
            <Link to="/seller/products">
              <Button size="sm" variant="outline" icon={<Store className="h-3.5 w-3.5" />}>
                Add Product
              </Button>
            </Link>
            <Link to="/seller/orders">
              <Button size="sm" variant="outline" icon={<Truck className="h-3.5 w-3.5" />}>
                View Orders ({sellerOrders?.length ?? 0})
              </Button>
            </Link>
          </div>
        </div>
      </Card>

      {/* Onboarding Empty State for Brand New Farmers */}
      {farms.length === 0 && (
        <Card className="border-dashed border-[#F18B45] bg-[#FAF7F0] dark:bg-[#0F1B2B]">
          <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
            <div className="space-y-1">
              <Badge tone="amber">New Farmer Setup</Badge>
              <h2 className="font-display text-2xl font-bold">Register your first farm plot to unlock personalized insights</h2>
              <p className="max-w-2xl text-sm text-[#667085] dark:text-[#A9B4C4]">
                Add your farm district, land area, soil type, and irrigation source to enable localized Open-Meteo
                weather forecasts, manual soil health logs, and one-click crop recommendations.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link to="/app/farms">
                <Button icon={<MapPin className="h-4 w-4" />}>Create First Farm</Button>
              </Link>
              <Link to="/crop-recommendations">
                <Button variant="outline">Try Manual Crop Advisor</Button>
              </Link>
            </div>
          </div>
        </Card>
      )}

      {/* KPI Overview Row */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#667085] dark:text-[#A9B4C4]">
              Farm & Cultivated Area
            </span>
            <MapPin className="h-4 w-4 text-[#F18B45]" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold">
            {totalLandArea.toFixed(1)}{" "}
            <span className="text-base font-normal text-[#667085] dark:text-[#A9B4C4]">
              {selectedFarm?.areaUnit || "ACRES"}
            </span>
          </p>
          <p className="mt-1 text-xs text-[#667085] dark:text-[#A9B4C4]">
            {visibleFarms.length} farm(s) • {cultivatedArea.toFixed(1)} acres currently planted
          </p>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#667085] dark:text-[#A9B4C4]">
              Active Crops
            </span>
            <Sprout className="h-4 w-4 text-[#F18B45]" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold">{activeCrops.length}</p>
          <p className="mt-1 text-xs text-[#667085] dark:text-[#A9B4C4]">
            Est. Harvest (not guaranteed):{" "}
            {Math.round(
              activeCrops.reduce((sum, c) => sum + (c.expectedYieldKg || 0), 0),
            ).toLocaleString("en-IN")}{" "}
            kg
          </p>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#667085] dark:text-[#A9B4C4]">
              Marketplace Sales
            </span>
            <ShoppingBag className="h-4 w-4 text-[#F18B45]" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold">
            {formatCurrencyINR(earnings?.totalGrossInr ?? 0)}
          </p>
          <p className="mt-1 text-xs text-[#667085] dark:text-[#A9B4C4]">
            Pending {formatCurrencyINR(earnings?.pendingSettlementInr ?? 0)} • Settled{" "}
            {formatCurrencyINR(earnings?.settledInr ?? 0)}
          </p>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#667085] dark:text-[#A9B4C4]">
              Farm Ledger Balance
            </span>
            <IndianRupee className="h-4 w-4 text-[#F18B45]" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold">
            {formatCurrencyINR(dashboard?.netBalanceInr)}
          </p>
          <p className="mt-1 text-xs text-[#667085] dark:text-[#A9B4C4]">
            {dashboard?.pendingTasksCount ?? 0} pending tasks • {dashboard?.lowStockInventoryCount ?? 0} low stock
          </p>
        </Card>
      </div>

      {/* Selected Farm Overview Banner (when farms exist) */}
      {farms.length > 0 && (
        <Card className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-xl font-bold">
              {selectedFarm ? `${selectedFarm.name} Overview` : "Registered Farms Overview"}
            </h2>
            <Link to="/app/farms" className="text-xs font-semibold text-[#F18B45] hover:underline">
              Manage farms →
            </Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {visibleFarms.map((farm) => (
              <Link
                key={farm.id}
                to={`/app/farms/${farm.id}`}
                className="rounded-xl border border-[#E5E1D8] p-3.5 transition hover:border-[#F18B45] dark:border-[#2C415A]"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="font-bold">{farm.name}</p>
                  <Badge tone="green">
                    {farm.landArea} {farm.areaUnit}
                  </Badge>
                </div>
                <p className="mt-1 text-xs text-[#667085] dark:text-[#A9B4C4]">
                  {[farm.location?.villageOrCity, farm.location?.mandal, farm.location?.district, farm.location?.state]
                    .filter(Boolean)
                    .join(", ")}
                </p>
                <p className="mt-1.5 text-[11px] font-medium text-[#17283D] dark:text-[#F18B45]">
                  Soil: {farm.soilType} • Irrigation: {farm.irrigationType}
                </p>
              </Link>
            ))}
          </div>
        </Card>
      )}

      {/* Active Crops & Growth Stages + Upcoming Tasks */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="space-y-4 lg:col-span-7">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sprout className="h-5 w-5 text-[#F18B45]" />
              <h2 className="font-display text-xl font-bold">Active Crops & Growth Stages</h2>
            </div>
            <Link to="/app/crops" className="text-xs font-semibold text-[#F18B45] hover:underline">
              Manage crops →
            </Link>
          </div>

          {activeCrops.length === 0 ? (
            <EmptyState
              icon={<Sprout className="h-5 w-5" />}
              title="No active crops planted"
              description="Add your current Kharif, Rabi, or Zaid crop to track growth stages and harvest dates."
              action={
                <Link to="/app/crops">
                  <Button size="sm">Add First Crop</Button>
                </Link>
              }
            />
          ) : (
            <div className="space-y-3">
              {activeCrops.slice(0, 5).map((crop) => {
                const pct = growthProgressPct(crop.growthStage);
                return (
                  <div
                    key={crop.id}
                    className="space-y-2 rounded-xl border border-[#E5E1D8] p-3.5 dark:border-[#2C415A]"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-bold">
                          {crop.cropName} {crop.varietyName ? `(${crop.varietyName})` : ""}
                        </p>
                        <p className="text-xs text-[#667085] dark:text-[#A9B4C4]">
                          {crop.farmName} • {crop.season} • {crop.plantedArea} {crop.areaUnit}
                          {crop.expectedHarvestDate ? ` • Harvest ~${formatDate(crop.expectedHarvestDate)}` : ""}
                        </p>
                      </div>
                      <Badge tone="green">{crop.growthStage.replace(/_/g, " ")}</Badge>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#F5F1E8] dark:bg-[#263B53]">
                      <div
                        className="h-full rounded-full bg-[#F18B45] transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        <Card className="space-y-4 lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CalendarCheck className="h-5 w-5 text-[#F18B45]" />
              <h2 className="font-display text-xl font-bold">Upcoming Tasks & Reminders</h2>
            </div>
            <Link to="/app/cultivation" className="text-xs font-semibold text-[#F18B45] hover:underline">
              View all →
            </Link>
          </div>

          {filteredTasks.length === 0 ? (
            <EmptyState
              icon={<CalendarCheck className="h-5 w-5" />}
              title="No pending tasks"
              description="Schedule irrigation, weeding, spraying, or fertilizer reminders in Cultivation."
              action={
                <Link to="/app/cultivation">
                  <Button size="sm" variant="outline">
                    Add Task
                  </Button>
                </Link>
              }
            />
          ) : (
            <div className="space-y-2.5">
              {filteredTasks.map((task) => (
                <div
                  key={task.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E5E1D8] p-3 dark:border-[#2C415A]"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{task.title}</p>
                    <p className="text-xs text-[#667085] dark:text-[#A9B4C4]">
                      {task.stage} • Due {formatDate(task.dueDate)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge tone={task.priority === "HIGH" ? "red" : "amber"}>{task.priority}</Badge>
                    <Button
                      size="sm"
                      variant="outline"
                      aria-label={`Mark ${task.title} complete`}
                      onClick={() => completeTaskMutation.mutate(task.id)}
                      loading={completeTaskMutation.isPending}
                    >
                      Done
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Weather Summary + Soil Health Summary + Crop Calendar */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Weather */}
        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CloudSun className="h-5 w-5 text-[#F18B45]" />
              <h2 className="font-display text-lg font-bold">Weather Summary</h2>
            </div>
            <Badge tone={weather?.liveDataAvailable ? "green" : "amber"}>
              {weather?.liveDataAvailable ? "Open-Meteo Live" : "Unavailable"}
            </Badge>
          </div>
          <p className="text-xs text-[#667085] dark:text-[#A9B4C4]">{weather?.locationName || "No location selected"}</p>

          {weather?.liveDataAvailable ? (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3 rounded-xl bg-[#F5F1E8] p-3.5 dark:bg-[#263B53]">
                <div>
                  <span className="text-xs text-[#667085] dark:text-[#A9B4C4]">Temperature</span>
                  <p className="text-2xl font-bold">{metricText(weather.temperatureC, "°C")}</p>
                </div>
                <div>
                  <span className="text-xs text-[#667085] dark:text-[#A9B4C4]">Humidity / Wind</span>
                  <p className="text-sm font-bold">
                    {metricText(weather.humidityPct, "%")} • {metricText(weather.windSpeedKmh, "km/h")}
                  </p>
                </div>
              </div>
              <p className="text-xs font-medium">{weather.conditionSummary}</p>
              {weather.irrigationAdvice && (
                <p className="text-xs text-[#667085] dark:text-[#A9B4C4]">
                  <strong>Advisory:</strong> {weather.irrigationAdvice}
                </p>
              )}
            </div>
          ) : (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
              <p className="font-semibold">Live weather unavailable</p>
              <p className="mt-1">{weather?.statusMessage || "Check farm coordinates or Open-Meteo connectivity."}</p>
            </div>
          )}

          <Link to="/app/weather" className="inline-block text-xs font-semibold text-[#F18B45] hover:underline">
            Open full forecast →
          </Link>
        </Card>

        {/* Soil Health */}
        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FlaskConical className="h-5 w-5 text-[#F18B45]" />
              <h2 className="font-display text-lg font-bold">Soil Health Summary</h2>
            </div>
            {latestSoil?.fertilityRating && <Badge tone="green">{latestSoil.fertilityRating}</Badge>}
          </div>

          {latestSoil ? (
            <div className="space-y-3">
              <p className="text-xs text-[#667085] dark:text-[#A9B4C4]">
                {latestSoil.farmName} • {latestSoil.soilType} • Tested {formatDate(latestSoil.testDate)}
              </p>
              <div className="grid grid-cols-2 gap-2.5 rounded-xl bg-[#F5F1E8] p-3.5 text-xs dark:bg-[#263B53]">
                <div>
                  <span className="text-[#667085] dark:text-[#A9B4C4]">Soil pH</span>
                  <p className="text-base font-bold">{metricText(latestSoil.ph)}</p>
                </div>
                <div>
                  <span className="text-[#667085] dark:text-[#A9B4C4]">Organic Carbon</span>
                  <p className="text-base font-bold">{metricText(latestSoil.organicCarbonPct, "%")}</p>
                </div>
                <div>
                  <span className="text-[#667085] dark:text-[#A9B4C4]">N / P / K (kg/ha)</span>
                  <p className="font-bold">
                    {metricText(latestSoil.nitrogen)} / {metricText(latestSoil.phosphorus)} /{" "}
                    {metricText(latestSoil.potassium)}
                  </p>
                </div>
                <div>
                  <span className="text-[#667085] dark:text-[#A9B4C4]">Salinity (EC)</span>
                  <p className="font-bold">{metricText(latestSoil.ecDsM, "dS/m")}</p>
                </div>
              </div>
              {latestSoil.observations && (
                <p className="text-xs text-[#667085] dark:text-[#A9B4C4]">{latestSoil.observations}</p>
              )}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-[#E5E1D8] p-4 text-xs text-[#667085] dark:border-[#2C415A] dark:text-[#A9B4C4]">
              No soil nutrient readings recorded yet. Enter manual NPK &amp; pH data to get automated fertilizer guidance.
            </div>
          )}

          <Link to="/app/soil-intelligence" className="inline-block text-xs font-semibold text-[#F18B45] hover:underline">
            Open Soil Intelligence →
          </Link>
        </Card>

        {/* Crop Calendar */}
        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-[#F18B45]" />
              <h2 className="font-display text-lg font-bold">Crop Calendar</h2>
            </div>
            <Badge tone="slate">{calendars?.length ?? 0} Plans</Badge>
          </div>

          {calendars && calendars.length > 0 ? (
            <div className="space-y-2.5">
              {calendars.slice(0, 3).map((cal) => (
                <div
                  key={cal.id}
                  className="rounded-xl border border-[#E5E1D8] p-3 text-xs dark:border-[#2C415A]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold">
                      {cal.cropName} ({cal.season})
                    </span>
                    <Badge tone="green">{cal.status}</Badge>
                  </div>
                  <p className="mt-1 text-[#667085] dark:text-[#A9B4C4]">
                    Sowing: {formatDate(cal.sowingStart)} – {formatDate(cal.sowingEnd)}
                  </p>
                  <p className="text-[#667085] dark:text-[#A9B4C4]">
                    Harvest: {formatDate(cal.expectedHarvestStart)} – {formatDate(cal.expectedHarvestEnd)}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-[#E5E1D8] p-4 text-xs text-[#667085] dark:border-[#2C415A] dark:text-[#A9B4C4]">
              No crop calendars generated yet. Create a seasonal sowing-to-harvest schedule.
            </div>
          )}

          <Link to="/app/calendar" className="inline-block text-xs font-semibold text-[#F18B45] hover:underline">
            Open Crop Calendar →
          </Link>
        </Card>
      </div>

      {/* Recent Recommendations + Recent Orders & Market Highlights */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Recent Crop Recommendations */}
        <Card className="space-y-3 lg:col-span-6">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Compass className="h-5 w-5 text-[#F18B45]" />
              <h2 className="font-display text-lg font-bold">Recent Crop Recommendations</h2>
            </div>
            <Link to="/crop-recommendations" className="text-xs font-semibold text-[#F18B45] hover:underline">
              Open advisor →
            </Link>
          </div>

          {recommendations && recommendations.length > 0 ? (
            <div className="space-y-2.5">
              {recommendations.slice(0, 3).map((rec) => (
                <Link
                  key={rec.id}
                  to="/crop-recommendations"
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E5E1D8] p-3 text-xs transition hover:border-[#F18B45] dark:border-[#2C415A]"
                >
                  <div>
                    <p className="font-bold">
                      {rec.district}, {rec.state} • {rec.season}
                    </p>
                    <p className="text-[#667085] dark:text-[#A9B4C4]">
                      Top match: {rec.recommendations[0]?.cropName || "—"} • {formatDate(rec.createdAt)}
                    </p>
                  </div>
                  <Badge tone="green">
                    {rec.recommendations[0]?.suitabilityScore ?? "—"}/100
                  </Badge>
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={<Compass className="h-5 w-5" />}
              title="No saved recommendations"
              description="Run an explainable seasonal crop suitability analysis for your soil & water profile."
              action={
                <Link to="/crop-recommendations">
                  <Button size="sm">Get Crop Recommendations</Button>
                </Link>
              }
            />
          )}
        </Card>

        {/* Recent Incoming Seller Orders */}
        <Card className="space-y-3 lg:col-span-6">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Package className="h-5 w-5 text-[#F18B45]" />
              <h2 className="font-display text-lg font-bold">Recent Marketplace Orders</h2>
            </div>
            <Link to="/seller/orders" className="text-xs font-semibold text-[#F18B45] hover:underline">
              Manage all orders →
            </Link>
          </div>

          {sellerOrders && sellerOrders.length > 0 ? (
            <div className="space-y-2.5">
              {sellerOrders.slice(0, 4).map((so) => (
                <Link
                  key={so.id}
                  to="/seller/orders"
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E5E1D8] p-3 text-xs transition hover:border-[#F18B45] dark:border-[#2C415A]"
                >
                  <div>
                    <p className="font-bold">{so.sellerOrderNumber}</p>
                    <p className="text-[#667085] dark:text-[#A9B4C4]">
                      {so.shippingCity ? `${so.shippingCity}, ${so.shippingState} • ` : ""}
                      {so.deliveryMode} • {formatDate(so.createdAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge tone={so.status === "DELIVERED" ? "green" : so.status === "CANCELLED" ? "red" : "amber"}>
                      {so.status}
                    </Badge>
                    <span className="font-bold">{formatCurrencyINR(so.netSellerAmountInr)}</span>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={<Store className="h-5 w-5" />}
              title="No incoming seller orders yet"
              description="Publish your direct farm produce listings so retail and wholesale buyers can order."
              action={
                <Link to="/seller/products">
                  <Button size="sm">List First Product</Button>
                </Link>
              }
            />
          )}
        </Card>
      </div>

      {/* Market Price Highlights */}
      {dashboard?.marketPriceHighlights && dashboard.marketPriceHighlights.length > 0 && (
        <Card className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-[#F18B45]" />
              <h2 className="font-display text-lg font-bold">Mandi Price Highlights</h2>
            </div>
            <div className="flex items-center gap-2">
              {dashboard.marketPricesAreSample && <Badge tone="amber">Sample Data</Badge>}
              <Link to="/app/market-prices" className="inline-flex items-center gap-1 text-xs font-semibold text-[#F18B45] hover:underline">
                Compare all mandis <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {dashboard.marketPriceHighlights.map((p) => (
              <div
                key={p.id}
                className="rounded-xl border border-[#E5E1D8] bg-[#F5F1E8] p-3 text-xs dark:border-[#2C415A] dark:bg-[#0F1B2B]"
              >
                <p className="font-bold">{p.commodity}</p>
                <p className="mt-0.5 text-[#667085] dark:text-[#A9B4C4]">
                  {p.marketName}, {p.state}
                </p>
                <p className="mt-2 font-display text-base font-bold text-[#17283D] dark:text-[#F18B45]">
                  {formatCurrencyINR(p.modalPriceInr)}/{p.unit.toLowerCase()}
                </p>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Disclaimers & Notifications */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5E1D8] bg-white/80 p-3.5 text-xs text-[#667085] dark:border-[#2C415A] dark:bg-[#17283D] dark:text-[#A9B4C4]">
        <span className="inline-flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-500" />
          {dashboard?.financeDisclaimer}
        </span>
        <Link to="/app/notifications" className="inline-flex items-center gap-1.5 font-semibold text-[#17283D] dark:text-[#F18B45]">
          <Bell className="h-3.5 w-3.5" />
          <CheckCircle2 className="h-3.5 w-3.5" />
          {dashboard?.unreadNotificationsCount ?? 0} unread notifications
        </Link>
      </div>
    </div>
  );
}
