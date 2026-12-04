import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";

type ToastType = "success" | "error" | "info" | "warning";

interface ToastItem {
  id: string;
  type: ToastType;
  title: string;
  message?: string;
}

interface ToastContextValue {
  toast: (type: ToastType, title: string, message?: string) => void;
  success: (title: string, message?: string) => void;
  error: (title: string, message?: string) => void;
  info: (title: string, message?: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const toast = useCallback(
    (type: ToastType, title: string, message?: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setItems((prev) => {
        const deduped = prev.filter((item) => !(item.type === type && item.title === title && item.message === message));
        return [...deduped.slice(-3), { id, type, title, message }];
      });
      setTimeout(() => dismiss(id), 4500);
    },
    [dismiss],
  );

  const value: ToastContextValue = {
    toast,
    success: (title, msg) => toast("success", title, msg),
    error: (title, msg) => toast("error", title, msg),
    info: (title, msg) => toast("info", title, msg),
  };

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        className="fixed bottom-4 right-4 z-[90] flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0"
      >
        {items.map((item) => {
          const colors =
            item.type === "success"
              ? "border-[#2F8F83]/40 bg-[#F2FAF8] text-[#17283D] dark:border-[#2F8F83]/60 dark:bg-[#17283D] dark:text-[#F5F1E8]"
              : item.type === "error"
                ? "border-[#C94A4A]/40 bg-red-50 text-[#7A2323] dark:border-[#C94A4A]/60 dark:bg-[#261D24] dark:text-red-100"
                : item.type === "warning"
                  ? "border-amber-300 bg-amber-50 text-amber-950 dark:border-amber-700 dark:bg-[#2B261C] dark:text-amber-100"
                  : "border-[#E5E1D8] bg-white text-[#17283D] dark:border-[#2C415A] dark:bg-[#17283D] dark:text-[#F5F1E8]";

          return (
            <div
              key={item.id}
              role="status"
              className={`flex items-start gap-3 rounded-xl border p-3.5 shadow-lg backdrop-blur transition-all ${colors}`}
            >
              {item.type === "success" ? (
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#2F8F83] dark:text-[#45B1A3]" />
              ) : item.type === "error" ? (
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#C94A4A] dark:text-red-400" />
              ) : (
                <Info className="mt-0.5 h-5 w-5 shrink-0 text-[#F18B45]" />
              )}
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">{item.title}</p>
                {item.message && <p className="mt-0.5 text-xs opacity-85">{item.message}</p>}
              </div>
              <button
                type="button"
                onClick={() => dismiss(item.id)}
                aria-label="Close notification"
                className="rounded p-1 opacity-60 hover:opacity-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside ToastProvider");
  return ctx;
}
