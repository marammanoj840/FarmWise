import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Loader2 } from "lucide-react";

type Variant = "primary" | "accent" | "secondary" | "outline" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  icon?: ReactNode;
}

const VARIANT_CLASSES: Record<Variant, string> = {
  primary:
    "bg-[#17283D] text-white hover:bg-[#263B53] focus-visible:ring-[#F18B45] dark:bg-[#F18B45] dark:text-[#17283D] dark:hover:bg-[#F59C60]",
  accent:
    "bg-[#F18B45] text-[#17283D] hover:bg-[#DF7932] focus-visible:ring-[#17283D] dark:bg-[#F18B45] dark:text-[#17283D] dark:hover:bg-[#F59C60]",
  secondary:
    "bg-[#EFEAE0] text-[#17283D] hover:bg-[#E5E1D8] focus-visible:ring-[#17283D] dark:bg-[#263B53] dark:text-[#F5F1E8] dark:hover:bg-[#314A68]",
  outline:
    "border border-[#E5E1D8] bg-white/80 text-[#17283D] hover:bg-[#EFEAE0] focus-visible:ring-[#F18B45] dark:border-[#2C415A] dark:bg-[#17283D] dark:text-[#F5F1E8] dark:hover:bg-[#263B53]",
  ghost:
    "bg-transparent text-[#17283D] hover:bg-[#EFEAE0] focus-visible:ring-[#F18B45] dark:text-[#F5F1E8] dark:hover:bg-[#263B53]",
  danger:
    "bg-[#C94A4A] text-white hover:bg-[#B23B3B] focus-visible:ring-[#C94A4A] dark:bg-[#C94A4A] dark:hover:bg-[#D95C5C]",
};

const SIZE_CLASSES: Record<Size, string> = {
  sm: "min-h-9 px-3.5 py-1.5 text-xs gap-1.5",
  md: "min-h-11 px-4.5 py-2.5 text-sm gap-2",
  lg: "min-h-12 px-6 py-3 text-base gap-2.5",
};

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  disabled,
  icon,
  children,
  className = "",
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center rounded-xl font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-55 ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...props}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : icon}
      {children}
    </button>
  );
}
