import { useState } from "react";
import { motion } from "motion/react";
import { CloudSun, MapPin, ShieldCheck, Sprout } from "lucide-react";

const LAYER_MODES = [
  { id: "paddy", label: "Vanakalam Paddy", accent: "#F18B45", note: "Warangal • Chalka Loam • SRSP Drip" },
  { id: "turmeric", label: "Nizamabad Turmeric", accent: "#D99026", note: "Armoor • Raised Bed Solar Drip" },
  { id: "cotton", label: "Adilabad Black Soil", accent: "#A8B99B", note: "Vertisol • Soil pH 7.4" },
];

export function HeroFarmLandscape() {
  const [modeIndex, setModeIndex] = useState(0);
  const [reducedMotion] = useState(
    () => typeof window !== "undefined" && Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches),
  );

  const current = LAYER_MODES[modeIndex];

  return (
    <div className="relative flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-[#2C415A] bg-[#17283D] p-5 text-[#F5F1E8] shadow-xl">
      <div className="relative z-10 mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-2 rounded-full bg-[#263B53] px-3 py-1 text-xs font-semibold text-[#F5F1E8]">
          <MapPin className="h-3.5 w-3.5 text-[#F18B45]" />
          Telangana, India • Multi-Plot Intelligence
        </div>
        <div className="flex flex-wrap gap-1.5">
          {LAYER_MODES.map((m, idx) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setModeIndex(idx)}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                modeIndex === idx
                  ? "bg-[#F18B45] text-[#17283D]"
                  : "bg-[#263B53] text-[#CBD4E0] hover:bg-[#314A68]"
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      <div className="relative h-64 w-full overflow-hidden rounded-xl border border-[#2C415A] bg-[#0F1B2B]">
        <svg viewBox="0 0 640 320" className="h-full w-full" aria-label="Interactive Telangana crop zone visualization">
          <defs>
            <linearGradient id="skyGradNavy" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#17283D" />
              <stop offset="62%" stopColor="#263B53" />
              <stop offset="100%" stopColor="#354B63" />
            </linearGradient>
            <linearGradient id="sunGlowWarm" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#F18B45" stopOpacity="0.92" />
              <stop offset="100%" stopColor="#F18B45" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="fieldBaseWarm" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#2A3945" />
              <stop offset="50%" stopColor="#384748" />
              <stop offset="100%" stopColor="#22313F" />
            </linearGradient>
          </defs>

          <rect width="640" height="320" fill="url(#skyGradNavy)" />

          <motion.circle
            cx="500"
            cy="88"
            r="56"
            fill="url(#sunGlowWarm)"
            animate={reducedMotion ? undefined : { scale: [1, 1.06, 1], opacity: [0.8, 0.96, 0.8] }}
            transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
          />
          <circle cx="500" cy="88" r="24" fill="#F8C88D" opacity="0.95" />

          <path d="M0 198 Q140 150 280 182 T640 164 L640 320 L0 320 Z" fill="#1F3246" />
          <path d="M0 214 Q190 176 380 202 T640 190 L640 320 L0 320 Z" fill="#283F52" />

          <path d="M0 218 L640 202 L640 320 L0 320 Z" fill="url(#fieldBaseWarm)" />
          <g stroke={current.accent} strokeWidth="2.2" strokeOpacity="0.82">
            <line x1="70" y1="320" x2="230" y2="210" />
            <line x1="150" y1="320" x2="275" y2="209" />
            <line x1="230" y1="320" x2="320" y2="207" />
            <line x1="310" y1="320" x2="365" y2="206" />
            <line x1="395" y1="320" x2="412" y2="205" />
            <line x1="485" y1="320" x2="458" y2="204" />
            <line x1="570" y1="320" x2="508" y2="203" />
          </g>

          <g opacity="0.55" stroke="#A8B99B" strokeDasharray="4 6" strokeWidth="1.4">
            <line x1="45" y1="265" x2="595" y2="255" />
            <line x1="25" y1="295" x2="615" y2="286" />
          </g>

          <g transform="translate(88, 128)">
            <motion.g
              animate={reducedMotion ? undefined : { y: [0, -5, 0] }}
              transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
            >
              <line x1="-20" y1="-2" x2="20" y2="-2" stroke="#F5F1E8" strokeWidth="2.5" strokeLinecap="round" />
              <rect x="-8" y="-6" width="16" height="8" rx="3" fill="#F18B45" />
              <line x1="-26" y1="-6" x2="-12" y2="-6" stroke="#A8B99B" strokeWidth="2" />
              <line x1="12" y1="-6" x2="26" y2="-6" stroke="#A8B99B" strokeWidth="2" />
              <polygon points="-2,4 2,4 16,66 -16,66" fill={current.accent} fillOpacity="0.16" />
            </motion.g>
          </g>

          <motion.g
            transform="translate(360, 224)"
            animate={reducedMotion ? undefined : { scaleY: [0.97, 1.03, 0.97] }}
            transition={{ duration: 3.4, repeat: Infinity, ease: "easeInOut" }}
          >
            <path d="M0 24 L0 4 M0 12 Q-10 4 -14 10 M0 10 Q10 2 14 8" stroke="#A8B99B" strokeWidth="2.4" fill="none" strokeLinecap="round" />
            <circle cx="0" cy="2" r="3" fill="#F18B45" />
          </motion.g>
        </svg>

        <div className="pointer-events-none absolute inset-x-3 bottom-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#2C415A] bg-[#17283D]/90 px-3.5 py-2 text-xs backdrop-blur-md">
          <div className="flex items-center gap-2 font-medium text-[#F5F1E8]">
            <Sprout className="h-4 w-4 text-[#A8B99B]" />
            <span>{current.note}</span>
          </div>
          <span className="inline-flex items-center gap-1 font-semibold text-[#F18B45]">
            <CloudSun className="h-3.5 w-3.5" /> Open-Meteo Telemetry
          </span>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
        <div className="rounded-xl border border-[#2C415A] bg-[#263B53]/70 p-2.5">
          <p className="text-[#A9B4C4]">Primary Region</p>
          <p className="mt-0.5 font-bold text-white">Telangana -&gt; Pan-India</p>
        </div>
        <div className="rounded-xl border border-[#2C415A] bg-[#263B53]/70 p-2.5">
          <p className="text-[#A9B4C4]">Market Settlement</p>
          <p className="mt-0.5 font-bold text-[#F18B45]">Direct INR Payouts</p>
        </div>
        <div className="rounded-xl border border-[#2C415A] bg-[#263B53]/70 p-2.5">
          <p className="text-[#A9B4C4]">Verification</p>
          <p className="mt-0.5 flex items-center gap-1 font-bold text-[#A8B99B]">
            <ShieldCheck className="h-3.5 w-3.5" /> Admin Reviewed
          </p>
        </div>
      </div>
    </div>
  );
}
