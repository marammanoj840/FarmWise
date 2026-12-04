import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { BookOpen, Droplets, Search, Sprout } from "lucide-react";
import { cropApi, soilApi } from "@/api/services";
import { Badge, Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Feedback";

export function ResourcesPage() {
  const [search, setSearch] = useState("");

  const { data: knowledge, isLoading: kbLoading } = useQuery({
    queryKey: ["public", "knowledge", search],
    queryFn: () => soilApi.knowledgeBase(search || undefined),
  });

  const { data: catalog } = useQuery({
    queryKey: ["public", "crop-catalog"],
    queryFn: cropApi.catalog,
  });

  return (
    <div className="mx-auto max-w-7xl space-y-10 px-4 py-14 sm:px-6 lg:px-8">
      <div className="max-w-3xl space-y-3">
        <Badge tone="green">Farmer Resources & Crop Library</Badge>
        <h1 className="font-display text-4xl font-bold sm:text-5xl">Agronomic Guides & Seasonal Reference</h1>
        <p className="text-base text-[#667085] dark:text-[#A9B4C4]">
          Browse practical Indian crop cultivation guides, ideal soil pH windows, irrigation schedules, and pest scouting
          checklists sourced from our backend knowledge base.
        </p>
      </div>

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-[#667085]" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search crop or soil type (e.g., Wheat, Loam, Cotton)..."
          className="min-h-11 w-full rounded-xl border border-[#E5E1D8] bg-white pl-10 pr-4 text-sm focus:border-[#F18B45] focus:outline-none dark:border-[#2C415A] dark:bg-[#0F1B2B]"
        />
      </div>

      {kbLoading ? (
        <div className="grid gap-5 md:grid-cols-2">
          <Skeleton className="h-52" />
          <Skeleton className="h-52" />
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {(knowledge || []).map((item) => (
            <Card key={item.id} className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold">{item.cropName}</h2>
                  <p className="text-xs font-medium text-[#F18B45] dark:text-[#F18B45]">
                    {item.category} • {item.sowingSeason}
                  </p>
                </div>
                <Badge tone="amber">pH {item.idealPhRange}</Badge>
              </div>
              <div className="space-y-2 text-sm text-[#475467] dark:text-[#CBD5E1]">
                <p><strong>Suitable Soils:</strong> {item.suitableSoilTypes}</p>
                <p><strong>Irrigation:</strong> {item.irrigationSchedule}</p>
                <p><strong>Nutrients:</strong> {item.nutrientGuidance}</p>
                <p><strong>Pests & Diseases to Watch:</strong> {item.commonPestsDiseases}</p>
              </div>
              <p className="rounded-xl bg-[#F5F1E8] p-2.5 text-xs text-[#667085] dark:bg-[#263B53] dark:text-[#A9B4C4]">
                {item.advisoryDisclaimer}
              </p>
            </Card>
          ))}
        </div>
      )}

      {catalog && catalog.length > 0 && (
        <div className="space-y-4 border-t border-[#E5E1D8] pt-8 dark:border-[#2C415A]">
          <div className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-[#17283D] dark:text-[#F18B45]" />
            <h2 className="font-display text-2xl font-bold">Supported Crop Varieties Reference</h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {catalog.map((c) => (
              <Card key={c.id} padding="p-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold">{c.name}</h3>
                  <Badge tone="slate">{c.category}</Badge>
                </div>
                <p className="mt-1 text-xs italic text-[#667085] dark:text-[#A9B4C4]">{c.scientificName}</p>
                <div className="mt-3 flex flex-wrap gap-3 text-xs">
                  <span className="inline-flex items-center gap-1">
                    <Sprout className="h-3.5 w-3.5 text-[#F18B45]" />
                    {c.typicalDurationDays ?? "—"} days
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Droplets className="h-3.5 w-3.5 text-sky-600" />
                    Water: {c.waterRequirement ?? "Moderate"}
                  </span>
                </div>
                {c.varieties.length > 0 && (
                  <p className="mt-2.5 text-xs text-[#667085] dark:text-[#A9B4C4]">
                    <strong>Varieties:</strong> {c.varieties.map((v) => v.name).join(", ")}
                  </p>
                )}
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
