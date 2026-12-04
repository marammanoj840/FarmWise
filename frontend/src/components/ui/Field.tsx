import { forwardRef, type InputHTMLAttributes, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";

interface FieldWrapperProps {
  label?: string;
  error?: string;
  hint?: string;
  id?: string;
  required?: boolean;
}

const baseFieldClass =
  "w-full min-h-11 rounded-xl border border-[#E5E1D8] bg-white px-3.5 py-2.5 text-sm text-[#17283D] placeholder:text-[#667085] transition focus:border-[#F18B45] focus:outline-none focus:ring-2 focus:ring-[#F18B45]/25 disabled:bg-[#EFEAE0] dark:border-[#2C415A] dark:bg-[#17283D] dark:text-[#F5F1E8] dark:placeholder:text-[#8E9BB0] dark:focus:border-[#F18B45]";

const selectFieldClass =
  "w-full h-11 rounded-xl border border-[#E5E1D8] bg-white px-3.5 py-0 text-sm leading-normal text-[#17283D] transition focus:border-[#F18B45] focus:outline-none focus:ring-2 focus:ring-[#F18B45]/25 disabled:bg-[#EFEAE0] dark:border-[#2C415A] dark:bg-[#17283D] dark:text-[#F5F1E8] dark:focus:border-[#F18B45]";

export const Input = forwardRef<
  HTMLInputElement,
  InputHTMLAttributes<HTMLInputElement> & FieldWrapperProps
>(({ label, error, hint, id, required, className = "", ...props }, ref) => {
  const inputId = id || props.name;
  return (
    <div className="min-w-0 space-y-1.5">
      {label && (
        <label htmlFor={inputId} className="block text-sm font-medium text-[#17283D] dark:text-[#E5E1D8]">
          {label} {required && <span className="text-[#C94A4A]">*</span>}
        </label>
      )}
      <input
        ref={ref}
        id={inputId}
        className={`${baseFieldClass} ${error ? "border-[#C94A4A] focus:border-[#C94A4A] focus:ring-[#C94A4A]/25" : ""} ${className}`}
        {...props}
      />
      {error && <p className="text-xs font-medium text-[#C94A4A] dark:text-red-400">{error}</p>}
      {!error && hint && <p className="text-xs text-[#667085] dark:text-[#A9B4C4]">{hint}</p>}
    </div>
  );
});
Input.displayName = "Input";

export const Select = forwardRef<
  HTMLSelectElement,
  SelectHTMLAttributes<HTMLSelectElement> & FieldWrapperProps
>(({ label, error, hint, id, required, children, className = "", ...props }, ref) => {
  const selectId = id || props.name;
  return (
    <div className="min-w-0 space-y-1.5">
      {label && (
        <label htmlFor={selectId} className="block text-sm font-medium text-[#17283D] dark:text-[#E5E1D8]">
          {label} {required && <span className="text-[#C94A4A]">*</span>}
        </label>
      )}
      <select
        ref={ref}
        id={selectId}
        className={`${selectFieldClass} ${error ? "border-[#C94A4A]" : ""} ${className}`}
        {...props}
      >
        {children}
      </select>
      {error && <p className="text-xs font-medium text-[#C94A4A] dark:text-red-400">{error}</p>}
      {!error && hint && <p className="text-xs text-[#667085] dark:text-[#A9B4C4]">{hint}</p>}
    </div>
  );
});
Select.displayName = "Select";

export const Textarea = forwardRef<
  HTMLTextAreaElement,
  TextareaHTMLAttributes<HTMLTextAreaElement> & FieldWrapperProps
>(({ label, error, hint, id, required, className = "", rows = 3, ...props }, ref) => {
  const fieldId = id || props.name;
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={fieldId} className="block text-sm font-medium text-[#17283D] dark:text-[#E5E1D8]">
          {label} {required && <span className="text-[#C94A4A]">*</span>}
        </label>
      )}
      <textarea
        ref={ref}
        id={fieldId}
        rows={rows}
        className={`${baseFieldClass} min-h-24 ${error ? "border-[#C94A4A]" : ""} ${className}`}
        {...props}
      />
      {error && <p className="text-xs font-medium text-[#C94A4A] dark:text-red-400">{error}</p>}
      {!error && hint && <p className="text-xs text-[#667085] dark:text-[#A9B4C4]">{hint}</p>}
    </div>
  );
});
Textarea.displayName = "Textarea";
