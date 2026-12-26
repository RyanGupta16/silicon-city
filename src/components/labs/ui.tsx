import type { ReactNode } from "react";

// Shared pieces for the project experiments.
export function Choice<T extends string>({ label, options, value, onChange }: { label: string; options: readonly T[]; value: T; onChange: (v: T) => void }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap border border-ink/25 sm:inline-flex">
      {options.map((o) => (
        <button
          key={o}
          type="button"
          aria-pressed={o === value}
          onClick={() => onChange(o)}
          className={`min-h-11 flex-1 cursor-pointer whitespace-nowrap px-4 text-sm font-medium transition-colors ${o === value ? "bg-ink text-paper" : "hover:bg-ink/5"}`}
        >
          {o}
        </button>
      ))}
    </div>
  );
}

export function Slider({ label, value, ...input }: { label: string; value: string } & Omit<React.ComponentProps<"input">, "value"> & { number: number }) {
  const { number, ...rest } = input;
  return (
    <label className="block text-sm">
      <span className="flex justify-between gap-4">
        <span>{label}</span>
        <span className="tabular-nums text-xs text-ink">{value}</span>
      </span>
      <input type="range" value={number} {...rest} />
    </label>
  );
}

// The result line under an experiment, announced to screen readers as it changes.
export function Verdict({ children }: { children: ReactNode }) {
  return (
    <p aria-live="polite" className="mt-6 text-lg leading-snug">
      {children}
    </p>
  );
}
