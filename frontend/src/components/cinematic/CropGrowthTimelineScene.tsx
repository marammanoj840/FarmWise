import { useState } from "react";
import { motion } from "motion/react";
import { CalendarDays } from "lucide-react";

const STAGES = [
  { step: 1, title: "Land Prep & Sowing", window: "Day 1–15", stemH: 20, detail: "Manual NPK/pH soil entry, seed selection, and optimal Kharif/Yasangi sowing window." },
  { step: 2, title: "Emergence & Root Establishment", window: "Day 16–35", stemH: 52, detail: "First irrigation timing & gap filling; monitor early weed competition." },
  { step: 3, title: "Vegetative Canopy", window: "Day 36–65", stemH: 92, detail: "Split top-dressing & regular field observation logs for pests or chlorosis." },
  { step: 4, title: "Flowering & Pod/Grain Fill", window: "Day 66–95", stemH: 122, detail: "Zero moisture stress window; wind-safe spray timing via Open-Meteo forecast." },
  { step: 5, title: "Harvest & Direct Sale", window: "Day 96–125", stemH: 132, detail: "Moisture checks, harvest records, and verified direct FarmWise Market listing." },
];

export function CropGrowthTimelineScene() {
  const [active, setActive] = useState(2);
  const current = STAGES[active];

  return (
    <div className="flex h-full flex-col justify-between rounded-2xl border border-[#E5E1D8] bg-white p-5 shadow-sm dark:border-[#2C415A] dark:bg-[#17283D]">
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EFEAE0] text-[#17283D] dark:bg-[#263B53] dark:text-[#F18B45]">
            <CalendarDays className="h-5 w-5" />
          </span>
          <div>
            <h3 className="text-sm font-bold text-[#17283D] dark:text-[#F5F1E8]">Interactive Crop Lifecycle & Calendar</h3>
            <p className="text-xs text-[#667085] dark:text-[#A9B4C4]">Inspect cultivation stages from sowing to market</p>
          </div>
        </div>
        <span className="rounded-full bg-[#F18B45]/15 px-2.5 py-1 text-xs font-bold text-[#9C4710] dark:bg-[#F18B45]/20 dark:text-[#F8B687]">
          {current.window}
        </span>
      </div>

      <div className="grid items-center gap-4 rounded-xl border border-[#E5E1D8] bg-[#FAF7F0] p-4 dark:border-[#2C415A] dark:bg-[#0F1B2B] sm:grid-cols-12">
        <div className="sm:col-span-5">
          <svg viewBox="0 0 220 180" className="mx-auto h-40 w-full max-w-[220px]" aria-label="Crop growth timeline stage">
            <rect x="10" y="148" width="200" height="24" rx="6" fill="#4E3B31" />
            <rect x="10" y="144" width="200" height="5" rx="2" fill="#A8B99B" opacity="0.7" />

            <motion.path
              d="M110 150 Q 95 162 82 168 M110 150 Q 124 162 138 168 M110 150 L 110 170"
              stroke="#C9B39B"
              strokeWidth="2.5"
              fill="none"
              initial={false}
              animate={{ opacity: 0.4 + current.step * 0.12 }}
            />

            <motion.line
              x1="110"
              y1="146"
              x2="110"
              initial={false}
              animate={{ y2: 146 - current.stemH }}
              transition={{ type: "spring", stiffness: 120, damping: 16 }}
              stroke="#6F8A68"
              strokeWidth="5"
              strokeLinecap="round"
            />

            {current.step >= 2 && (
              <>
                <ellipse cx="94" cy={136 - current.stemH * 0.35} rx="14" ry="5" transform={`rotate(-25 94 ${136 - current.stemH * 0.35})`} fill="#A8B99B" />
                <ellipse cx="126" cy={132 - current.stemH * 0.35} rx="14" ry="5" transform={`rotate(25 126 ${132 - current.stemH * 0.35})`} fill="#8FA382" />
              </>
            )}
            {current.step >= 3 && (
              <>
                <ellipse cx="90" cy={130 - current.stemH * 0.65} rx="16" ry="6" transform={`rotate(-20 90 ${130 - current.stemH * 0.65})`} fill="#A8B99B" />
                <ellipse cx="130" cy={126 - current.stemH * 0.65} rx="16" ry="6" transform={`rotate(20 130 ${126 - current.stemH * 0.65})`} fill="#7A916E" />
              </>
            )}
            {current.step >= 4 && (
              <circle
                cx="110"
                cy={142 - current.stemH}
                r={current.step === 5 ? 11 : 7}
                fill={current.step === 5 ? "#F18B45" : "#EBB04D"}
              />
            )}
          </svg>
        </div>

        <div className="space-y-2 sm:col-span-7">
          <div className="flex flex-wrap gap-1.5">
            {STAGES.map((s, idx) => (
              <button
                key={s.step}
                type="button"
                onClick={() => setActive(idx)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                  idx === active
                    ? "bg-[#17283D] text-[#F5F1E8] dark:bg-[#F18B45] dark:text-[#17283D]"
                    : "bg-white text-[#667085] hover:bg-[#EFEAE0] dark:bg-[#17283D] dark:text-[#A9B4C4]"
                }`}
              >
                {s.step}. {s.title.split(" ")[0]}
              </button>
            ))}
          </div>
          <div className="rounded-xl border border-[#E5E1D8] bg-white p-3.5 dark:border-[#2C415A] dark:bg-[#17283D]">
            <p className="text-sm font-bold text-[#17283D] dark:text-[#F5F1E8]">{current.title}</p>
            <p className="mt-1 text-xs leading-relaxed text-[#667085] dark:text-[#A9B4C4]">{current.detail}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
