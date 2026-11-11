"use client";

import { useStore } from "@/lib/store";

/** Global switch: count entries marked “don’t count” in totals, charts and balances too. */
export function IncludeExcludedToggle() {
  const { includeExcluded, setIncludeExcluded } = useStore();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={includeExcluded}
      onClick={() => setIncludeExcluded(!includeExcluded)}
      title="Applies to the dashboard, balance, transactions totals and tags"
      className="flex h-10 items-center gap-2.5 rounded-[10px] border border-line bg-surface px-3 text-sm font-medium transition hover:bg-subtle cursor-pointer"
    >
      <span className={`relative h-5 w-9 shrink-0 rounded-full transition ${includeExcluded ? "bg-brand" : "bg-line"}`}>
        <span className={`absolute top-0.5 left-0.5 size-4 rounded-full bg-white shadow transition-transform ${includeExcluded ? "translate-x-4" : ""}`} />
      </span>
      Include excluded entries
    </button>
  );
}
