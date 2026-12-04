import { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "motion/react";
import { AlertCircle, Microscope } from "lucide-react";

const HOTSPOTS = [
  { id: "blight", label: "Leaf Spot Lesion", x: 112, y: 88, color: "#C94A4A", note: "Illustrative marker: log leaf symptoms or upload a crop photo for honest AI vision status & agronomist follow-up." },
  { id: "chlorosis", label: "Nitrogen Yellowing", x: 158, y: 120, color: "#F18B45", note: "Illustrative chlorosis marker: verify against manual farm nitrogen entries before adding Urea." },
  { id: "healthy", label: "Healthy Tissue", x: 96, y: 128, color: "#A8B99B", note: "Baseline healthy leaf lamina reference." },
];

export function AiCropDoctorScanScene() {
  const [spot, setSpot] = useState(HOTSPOTS[0]);

  return (
    <div className="flex h-full flex-col justify-between rounded-2xl border border-[#E5E1D8] bg-white p-5 shadow-sm dark:border-[#2C415A] dark:bg-[#17283D]">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F18B45]/15 text-[#9C4710] dark:bg-[#263B53] dark:text-[#F18B45]">
            <Microscope className="h-5 w-5" />
          </span>
          <div>
            <h3 className="text-sm font-bold text-[#17283D] dark:text-[#F5F1E8]">Crop Symptom & Pest Inspection</h3>
            <p className="text-xs text-[#667085] dark:text-[#A9B4C4]">Click leaf markers to preview diagnostic workflow</p>
          </div>
        </div>
        <Link
          to="/app/crop-doctor"
          className="rounded-xl bg-[#17283D] px-3 py-1.5 text-xs font-semibold text-[#F5F1E8] hover:bg-[#263B53] dark:bg-[#F18B45] dark:text-[#17283D]"
        >
          Open Advisor
        </Link>
      </div>

      <div className="grid items-center gap-4 rounded-xl bg-[#17283D] p-4 text-[#F5F1E8] sm:grid-cols-12">
        <div className="sm:col-span-5">
          <svg viewBox="0 0 240 200" className="mx-auto h-40 w-full max-w-[220px]" aria-label="Leaf hotspot diagnostic illustration">
            <path
              d="M120 22 C 178 46, 198 118, 120 176 C 42 118, 62 46, 120 22 Z"
              fill="#263B53"
              stroke="#A8B99B"
              strokeWidth="2"
            />
            <line x1="120" y1="28" x2="120" y2="178" stroke="#A8B99B" strokeWidth="2.5" />
            <path d="M120 68 L156 54 M120 96 L162 82 M120 124 L154 114 M120 74 L84 60 M120 104 L78 90 M120 132 L86 120" stroke="#A8B99B" strokeOpacity="0.45" strokeWidth="1.5" />

            <motion.rect
              x="54"
              y="38"
              width="132"
              height="2"
              fill="#F18B45"
              animate={{ y: [38, 160, 38] }}
              transition={{ duration: 4.5, repeat: Infinity, ease: "linear" }}
            />

            {HOTSPOTS.map((h) => (
              <g key={h.id} className="cursor-pointer" onClick={() => setSpot(h)}>
                <circle cx={h.x} cy={h.y} r={spot.id === h.id ? 14 : 9} fill={h.color} fillOpacity="0.28" stroke={h.color} strokeWidth="2" />
                <circle cx={h.x} cy={h.y} r="4" fill={h.color} />
              </g>
            ))}
          </svg>
        </div>

        <div className="space-y-2.5 sm:col-span-7">
          <div className="flex flex-wrap gap-1.5">
            {HOTSPOTS.map((h) => (
              <button
                key={h.id}
                type="button"
                onClick={() => setSpot(h)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                  spot.id === h.id ? "bg-[#F18B45] text-[#17283D]" : "bg-[#263B53] text-[#F5F1E8] hover:bg-[#314A68]"
                }`}
              >
                {h.label}
              </button>
            ))}
          </div>
          <div className="rounded-xl bg-[#263B53] p-3 text-xs leading-relaxed text-[#F5F1E8]">
            <p className="font-bold" style={{ color: spot.color }}>
              {spot.label}
            </p>
            <p className="mt-1 text-[#D9E1EC]">{spot.note}</p>
          </div>
          <div className="flex items-start gap-1.5 text-[11px] text-[#F8B687]">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>
              Safeguard: Unconfigured vision providers explicitly disclose unconfigured status and never fabricate diagnoses or chemical dosages.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
