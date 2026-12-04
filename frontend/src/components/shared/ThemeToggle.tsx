import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/context/ThemeContext";

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
      title={theme === "dark" ? "Light mode" : "Dark mode"}
      className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#E5E1D8] bg-white text-[#17283D] transition hover:bg-[#EFEAE0] dark:border-[#2C415A] dark:bg-[#17283D] dark:text-[#F5F1E8] dark:hover:bg-[#263B53]"
    >
      {theme === "dark" ? <Sun className="h-4 w-4 text-[#F18B45]" /> : <Moon className="h-4 w-4 text-[#17283D]" />}
    </button>
  );
}
