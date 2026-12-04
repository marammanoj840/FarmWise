import { Link } from "react-router-dom";

export function BrandLogo({
  to = "/",
  compact = false,
}: {
  to?: string;
  compact?: boolean;
}) {
  return (
    <Link to={to} className="inline-flex items-center gap-2.5 focus-visible:outline-none">
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#17283D] text-[#F5F1E8] shadow-xs ring-1 ring-[#263B53] dark:bg-[#263B53] dark:ring-[#3A526E]">
        <svg viewBox="0 0 28 28" className="h-6 w-6" fill="none" aria-hidden="true">
          <path
            d="M14 23V12M14 12C14 7.5 18 4.5 23 5C23 10 19.5 13 14 12ZM14 15C14 11 10.5 8 5.5 8.5C5.5 13.5 9 16 14 15Z"
            stroke="#A8B99B"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M7 22.5C9.5 21 18.5 21 21 22.5"
            stroke="#F18B45"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      </span>
      {!compact && (
        <span className="flex flex-col leading-none">
          <span className="font-display text-lg font-extrabold tracking-tight text-[#17283D] dark:text-[#F5F1E8]">
            FarmWise
          </span>
          <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#667085] dark:text-[#A9B4C4]">
            Agri Intelligence
          </span>
        </span>
      )}
    </Link>
  );
}
