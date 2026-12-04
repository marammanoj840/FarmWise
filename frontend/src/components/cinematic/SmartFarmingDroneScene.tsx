import { useState } from "react";
import { motion } from "motion/react";
import { Layers, Radar } from "lucide-react";

const SCAN_LAYERS = [
  { id: "npk", label: "Nutrient Balance Map", color: "#F18B45", caption: "Manual farmer NPK & Organic Carbon readings map basal and split top-dressing zones transparently." },
  { id: "moisture", label: "Root Moisture Window", color: "#45B1A3", caption: "Schedules micro-irrigation windows around Open-Meteo precipitation probability." },
  { id: "canopy", label: "Canopy Field Notes", color: "#A8B99B", caption: "Tracks field pest/chlorosis observations cleanly across seasons." },
];

export function SmartFarmingDroneScene() {
  const [layer, setLayer] = useState(SCAN_LAYERS[0]);
  const [reduced] = useState(
    () => typeof window !== "undefined" && Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches),
  );

  return (
    <div className="flex h-full flex-col justify-between rounded-2xl border border-[#E5E1D8] bg-white p-5 shadow-sm dark:border-[#2C415A] dark:bg-[#17283D]">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EFEAE0] text-[#17283D] dark:bg-[#263B53] dark:text-[#F18B45]">
            <Radar className="h-5 w-5" />
          </span>
          <div>
            <h3 className="text-sm font-bold text-[#17283D] dark:text-[#F5F1E8]">Precision Plot Intelligence</h3>
            <p className="text-xs text-[#667085] dark:text-[#A9B4C4]">Interactive agronomic planning layer explorer</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-1">
          {SCAN_LAYERS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setLayer(s)}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                layer.id === s.id
                  ? "bg-[#17283D] text-[#F5F1E8] dark:bg-[#F18B45] dark:text-[#17283D]"
                  : "bg-[#EFEAE0] text-[#667085] hover:text-[#17283D] dark:bg-[#263B53] dark:text-[#CBD4E0]"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <div className="relative overflow-hidden rounded-xl border border-[#2C415A] bg-[#17283D] p-4">
        <svg viewBox="0 0 520 180" className="h-44 w-full" aria-label="Precision plot layer grid">
          <g stroke="#2C415A" strokeWidth="1">
            <line x1="0" y1="45" x2="520" y2="45" />
            <line x1="0" y1="90" x2="520" y2="90" />
            <line x1="0" y1="135" x2="520" y2="135" />
            <line x1="130" y1="0" x2="130" y2="180" />
            <line x1="260" y1="0" x2="260" y2="180" />
            <line x1="390" y1="0" x2="390" y2="180" />
          </g>

          <rect x="16" y="24" width="156" height="58" rx="8" fill={layer.color} fillOpacity="0.18" stroke={layer.color} strokeWidth="1.5" />
          <rect x="186" y="24" width="148" height="122" rx="8" fill={layer.color} fillOpacity="0.24" stroke={layer.color} strokeWidth="1.5" />
          <rect x="348" y="64" width="156" height="82" rx="8" fill={layer.color} fillOpacity="0.14" stroke={layer.color} strokeWidth="1.5" />

          {!reduced && (
            <motion.line
              x1="0"
              y1="20"
              x2="0"
              y2="160"
              stroke={layer.color}
              strokeWidth="2.5"
              strokeOpacity="0.85"
              animate={{ x1: [16, 504, 16], x2: [16, 504, 16] }}
              transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
            />
          )}

          <text x="94" y="56" textAnchor="middle" fill="#F5F1E8" fontSize="10" fontWeight="700">Block A • Red Sandy Loam</text>
          <text x="260" y="56" textAnchor="middle" fill="#F5F1E8" fontSize="10" fontWeight="700">Block B • Drip Irrigated</text>
          <text x="426" y="108" textAnchor="middle" fill="#F5F1E8" fontSize="10" fontWeight="700">Block C • Rainfed Intercrop</text>
        </svg>

        <div className="mt-2 flex items-center gap-2 rounded-lg bg-[#263B53] px-3 py-2 text-xs text-[#F5F1E8]">
          <Layers className="h-4 w-4 shrink-0 text-[#F18B45]" />
          <span>{layer.caption}</span>
        </div>
      </div>
    </div>
  );
}
