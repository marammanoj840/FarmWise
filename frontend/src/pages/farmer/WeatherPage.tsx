import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { CloudOff, CloudSun, Droplets, Search, Wind } from "lucide-react";
import { farmApi, weatherApi } from "@/api/services";
import { Badge, Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Field";
import { Breadcrumbs, Skeleton } from "@/components/ui/Feedback";

export function WeatherPage() {
  const [selectedFarmId, setSelectedFarmId] = useState("");
  const [locationQuery, setLocationQuery] = useState("Warangal, Telangana");
  const [activeLookup, setActiveLookup] = useState("Warangal, Telangana");

  const { data: farms } = useQuery({ queryKey: ["farms", "all"], queryFn: () => farmApi.list(undefined, 0, 50) });

  const { data: weather, isLoading, refetch } = useQuery({
    queryKey: ["weather", selectedFarmId, activeLookup],
    queryFn: () => (selectedFarmId ? weatherApi.forFarm(selectedFarmId) : weatherApi.lookup(activeLookup)),
  });

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: "Dashboard", to: "/app/farmer" }, { label: "Weather & Environment" }]} />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Badge tone="navy">Open-Meteo Climate Telemetry</Badge>
          <h1 className="mt-2 font-display text-3xl font-bold text-[#17283D] dark:text-[#F5F1E8]">
            Weather & Agricultural Advisories
          </h1>
          <p className="mt-1 text-sm text-[#667085] dark:text-[#A9B4C4]">
            Distinguishes live observed station conditions from 5-day meteorological forecasts. Unavailable feeds are
            reported transparently without simulated numbers.
          </p>
        </div>
        <Button variant="outline" onClick={() => refetch()}>
          Refresh Forecast
        </Button>
      </div>

      <Card className="grid gap-4 md:grid-cols-12 md:items-end">
        <div className="md:col-span-5">
          <Select
            label="Select Owned Farm"
            value={selectedFarmId}
            onChange={(e) => setSelectedFarmId(e.target.value)}
          >
            <option value="">Custom Location Lookup</option>
            {(farms?.items || []).map((f) => (
              <option key={f.id} value={f.id}>
                {f.name} ({f.location?.district}, {f.location?.state})
              </option>
            ))}
          </Select>
        </div>

        {!selectedFarmId && (
          <>
            <div className="md:col-span-5">
              <label className="mb-1.5 block text-sm font-medium text-[#17283D] dark:text-[#F5F1E8]">
                City / District Name
              </label>
              <input
                type="text"
                value={locationQuery}
                onChange={(e) => setLocationQuery(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-[#E5E1D8] bg-white px-3.5 text-sm text-[#17283D] dark:border-[#2C415A] dark:bg-[#0F1B2B] dark:text-[#F5F1E8]"
              />
            </div>
            <div className="md:col-span-2">
              <Button className="w-full" onClick={() => setActiveLookup(locationQuery)} icon={<Search className="h-4 w-4" />}>
                Lookup
              </Button>
            </div>
          </>
        )}
      </Card>

      {isLoading ? (
        <Skeleton className="h-72" />
      ) : weather?.liveDataAvailable ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#E5E1D8] bg-[#FFFFFF] px-4 py-2.5 text-xs dark:border-[#2C415A] dark:bg-[#17283D]">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="teal">Observed Conditions</Badge>
              <span className="font-medium text-[#17283D] dark:text-[#F5F1E8]">{weather.locationName}</span>
            </div>
            <span className="text-[#667085] dark:text-[#A9B4C4]">
              Source: {weather.providerName} • Seasonal baseline comparisons are historical references only
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <div className="flex items-center justify-between text-xs text-[#667085] dark:text-[#A9B4C4]">
                <span>Temperature (Observed)</span>
                <CloudSun className="h-4 w-4 text-[#F18B45]" />
              </div>
              <p className="mt-2 font-display text-3xl font-bold">{weather.temperatureC} °C</p>
              <p className="mt-1 text-xs">{weather.conditionSummary}</p>
            </Card>
            <Card>
              <div className="flex items-center justify-between text-xs text-[#667085] dark:text-[#A9B4C4]">
                <span>Humidity (Observed)</span>
                <Droplets className="h-4 w-4 text-sky-500" />
              </div>
              <p className="mt-2 font-display text-3xl font-bold">{weather.humidityPct}%</p>
              <p className="mt-1 text-xs">{weather.locationName}</p>
            </Card>
            <Card>
              <div className="flex items-center justify-between text-xs text-[#667085] dark:text-[#A9B4C4]">
                <span>Rainfall (Observed)</span>
                <Droplets className="h-4 w-4 text-[#2F8F83]" />
              </div>
              <p className="mt-2 font-display text-3xl font-bold">{weather.rainfallMm ?? 0} mm</p>
              <p className="mt-1 text-xs">Provider: {weather.providerName}</p>
            </Card>
            <Card>
              <div className="flex items-center justify-between text-xs text-[#667085] dark:text-[#A9B4C4]">
                <span>Wind Speed</span>
                <Wind className="h-4 w-4 text-[#17283D] dark:text-[#A8B99B]" />
              </div>
              <p className="mt-2 font-display text-3xl font-bold">{weather.windSpeedKmh} km/h</p>
              <Badge tone={weather.alertLevel === "WARNING" ? "red" : "teal"} className="mt-1">
                Alert: {weather.alertLevel}
              </Badge>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-7">
              <div className="mb-4 flex items-center justify-between gap-2">
                <h2 className="text-lg font-bold">5-Day Temperature Forecast (°C)</h2>
                <Badge tone="orange">Forecast Window</Badge>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={weather.dailyForecast}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                    <XAxis dataKey="date" fontSize={12} />
                    <YAxis fontSize={12} />
                    <Tooltip />
                    <Area type="monotone" dataKey="tempMaxC" name="Max °C" stroke="#F18B45" fill="#F18B45" fillOpacity={0.25} />
                    <Area type="monotone" dataKey="tempMinC" name="Min °C" stroke="#17283D" fill="#A8B99B" fillOpacity={0.35} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card className="space-y-3 lg:col-span-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg font-bold">Field Weather Advisories</h2>
                {weather.dataFreshnessLabel && <Badge tone="blue">{weather.dataFreshnessLabel}</Badge>}
              </div>
              {weather.irrigationAdvice && (
                <div className="rounded-xl border border-[#2F8F83]/30 bg-[#F2FAF8] p-3 text-xs dark:border-[#2F8F83]/40 dark:bg-[#263B53]">
                  <strong>Irrigation Advice:</strong> {weather.irrigationAdvice}
                </div>
              )}
              {weather.sprayWindowAdvice && (
                <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs dark:border-amber-900 dark:bg-amber-950/30">
                  <strong>Spray Window Advice:</strong> {weather.sprayWindowAdvice}
                </div>
              )}
              <ul className="space-y-2 text-sm text-[#17283D] dark:text-[#E5E1D8]">
                {weather.recommendations.map((rec) => (
                  <li key={rec} className="rounded-xl bg-[#F5F1E8] p-3 dark:bg-[#263B53]">
                    {rec}
                  </li>
                ))}
              </ul>
            </Card>
          </div>
        </>
      ) : (
        <Card className="border-amber-300 bg-amber-50/70 p-6 dark:border-amber-900 dark:bg-amber-950/30">
          <div className="flex items-start gap-3">
            <CloudOff className="mt-0.5 h-6 w-6 text-amber-600" />
            <div>
              <h2 className="text-lg font-bold">Live Weather Information Unavailable</h2>
              <p className="mt-1 text-sm text-[#667085] dark:text-[#A9B4C4]">
                {weather?.statusMessage || "Could not connect to Open-Meteo service."}
              </p>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
