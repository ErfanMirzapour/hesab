"use client";

import { JalaliDateField } from "@/components/JalaliDateField";
import { customPeriod, periodContaining, periodLabel, rangeLength, rangeText, relativeName, shiftPeriod, type Period, type PeriodKind } from "@/lib/period";
import { ChevronLeft, ChevronRight } from "lucide-react";

const KINDS: { value: PeriodKind; label: string }[] = [
  { value: "day", label: "Day" },
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
  { value: "season", label: "Season" },
  { value: "year", label: "Year" },
  { value: "custom", label: "Custom" },
];

/** Switches kind while keeping the user roughly where they were. */
function switchKind(p: Period, kind: PeriodKind, today: string): Period {
  const inside = p.start <= today && today <= p.end;
  if (kind === "custom") return customPeriod(p.start, inside ? today : p.end);
  return periodContaining(kind, inside ? today : p.start);
}

export function PeriodPicker({ period, today, onChange }: { period: Period; today: string; onChange: (p: Period) => void }) {
  const next = shiftPeriod(period, 1);
  const canNext = next.start <= today;
  const relative = relativeName(period, today);
  const current = period.kind !== "custom" && period.start <= today && today <= period.end;
  return (
    <div className="card mb-4 flex flex-col gap-3 p-3 sm:p-4 lg:flex-row lg:flex-wrap lg:items-center">
      <div role="group" aria-label="Period type" className="flex gap-0.5 overflow-x-auto rounded-[10px] bg-canvas p-1">
        {KINDS.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            aria-pressed={period.kind === value}
            onClick={() => period.kind !== value && onChange(switchKind(period, value, today))}
            className={`min-h-9 flex-1 cursor-pointer rounded-lg px-1.5 text-xs font-semibold whitespace-nowrap focus-visible:outline-2 focus-visible:outline-brand sm:px-3 sm:text-[13px] ${period.kind === value ? "bg-surface text-brand shadow-sm" : "text-muted hover:text-ink"}`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="flex min-w-0 flex-1 items-center gap-2">
        <button type="button" className="icon-btn size-9 shrink-0 border border-line" aria-label="Previous period" onClick={() => onChange(shiftPeriod(period, -1))}>
          <ChevronLeft size={18} />
        </button>
        <div className="min-w-0 flex-1 text-center">
          <div className="truncate text-[15px] font-bold">{periodLabel(period)}</div>
          <div className="truncate text-xs text-muted">
            {relative ? `${relative} · ` : ""}{period.kind === "day" ? "" : period.kind === "custom" ? `${rangeLength(period)} days` : rangeText(period)}
          </div>
        </div>
        <button type="button" className="icon-btn size-9 shrink-0 border border-line disabled:cursor-not-allowed disabled:opacity-40" aria-label="Next period" disabled={!canNext} onClick={() => onChange(next)}>
          <ChevronRight size={18} />
        </button>
        {period.kind !== "custom" && !current && (
          <button type="button" className="btn-secondary h-9 shrink-0 px-3 text-xs" onClick={() => onChange(periodContaining(period.kind as Exclude<PeriodKind, "custom">, today))}>
            Today
          </button>
        )}
      </div>

      {period.kind === "custom" && (
        <div className="flex flex-col gap-2 border-t border-line pt-3 sm:flex-row sm:items-end lg:basis-full">
          <label className="min-w-0 flex-1">
            <span className="mb-1 block text-xs font-semibold text-muted">From</span>
            <JalaliDateField value={period.start} onChange={(start) => onChange(customPeriod(start, start > period.end ? start : period.end))} />
          </label>
          <label className="min-w-0 flex-1">
            <span className="mb-1 block text-xs font-semibold text-muted">To</span>
            <JalaliDateField value={period.end} onChange={(end) => onChange(customPeriod(end < period.start ? end : period.start, end))} />
          </label>
        </div>
      )}
    </div>
  );
}
