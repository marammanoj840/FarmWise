import type { ReactNode } from "react";

export function Card({
  children,
  className = "",
  padding = "p-5 sm:p-6",
}: {
  children: ReactNode;
  className?: string;
  padding?: string;
}) {
  return <div className={`fw-card ${padding} ${className}`}>{children}</div>;
}

type BadgeTone = "navy" | "orange" | "sage" | "teal" | "green" | "amber" | "red" | "blue" | "slate";

const BADGE_STYLES: Record<BadgeTone, string> = {
  navy: "bg-[#17283D]/10 text-[#17283D] border-[#17283D]/20 dark:bg-[#263B53] dark:text-[#F5F1E8] dark:border-[#3A526E]",
  orange: "bg-[#F18B45]/15 text-[#9C4710] border-[#F18B45]/35 dark:bg-[#F18B45]/20 dark:text-[#F8B687] dark:border-[#F18B45]/40",
  sage: "bg-[#A8B99B]/20 text-[#3B4B30] border-[#A8B99B]/45 dark:bg-[#A8B99B]/15 dark:text-[#CBD9BF] dark:border-[#A8B99B]/35",
  teal: "bg-[#2F8F83]/12 text-[#1F6A61] border-[#2F8F83]/30 dark:bg-[#2F8F83]/20 dark:text-[#7CD6CA] dark:border-[#2F8F83]/40",
  green: "bg-[#2F8F83]/12 text-[#1F6A61] border-[#2F8F83]/30 dark:bg-[#2F8F83]/20 dark:text-[#7CD6CA] dark:border-[#2F8F83]/40",
  amber: "bg-amber-500/12 text-amber-800 border-amber-500/30 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/60",
  red: "bg-[#C94A4A]/12 text-[#9E3131] border-[#C94A4A]/30 dark:bg-red-950/60 dark:text-red-300 dark:border-red-800/60",
  blue: "bg-slate-600/10 text-[#263B53] border-slate-500/25 dark:bg-[#263B53] dark:text-sky-200 dark:border-[#3A526E]",
  slate: "bg-[#EFEAE0] text-[#4E5A6C] border-[#E5E1D8] dark:bg-[#263B53] dark:text-[#A9B4C4] dark:border-[#3A526E]",
};

export function Badge({
  children,
  tone = "navy",
  className = "",
}: {
  children: ReactNode;
  tone?: BadgeTone;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-tight ${BADGE_STYLES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
