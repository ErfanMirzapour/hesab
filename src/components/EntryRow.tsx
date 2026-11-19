"use client";

import { formatEntryTitle, formatSigned } from "@/lib/format";
import { formatJalali } from "@/lib/jalali";
import { useStore } from "@/lib/store";
import type { Entry } from "@/lib/types";
import { ArrowDownLeft, ArrowUpRight, EyeOff, Pencil, Trash2 } from "lucide-react";
import { TagChip } from "./TagChip";

export function KindIcon({ kind }: { kind: Entry["kind"] }) {
  return (
    <div className={`flex size-9 shrink-0 items-center justify-center rounded-[10px] ${kind === "income" ? "bg-income-soft text-income-ink" : "bg-expense-soft text-expense"}`}>
      {kind === "income" ? <ArrowDownLeft size={18} /> : <ArrowUpRight size={18} />}
    </div>
  );
}

export function Amount({ entry, className = "" }: { entry: Entry; className?: string }) {
  return (
    <span className={`font-semibold tabular whitespace-nowrap ${entry.kind === "income" ? "text-income-ink" : "text-expense"} ${className}`}>
      {formatSigned(entry.amount, entry.kind)}
    </span>
  );
}

export function DateTime({ entry }: { entry: Pick<Entry, "occurred_on" | "occurred_time"> }) {
  return (
    <span className="whitespace-nowrap">
      {formatJalali(entry.occurred_on)}
      {entry.occurred_time && <span className="tabular"> · {entry.occurred_time}</span>}
    </span>
  );
}

export function ExcludedBadge() {
  return (
    <span
      title="Not counted in totals and charts"
      className="inline-flex items-center gap-1 rounded-full bg-canvas px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap text-muted"
    >
      <EyeOff size={11} /> Excluded
    </span>
  );
}

/** Compact row for the dashboard's recent list. */
export function EntryRow({ entry, onEdit }: { entry: Entry; onEdit: (e: Entry) => void }) {
  const { tagById } = useStore();
  return (
    <button onClick={() => onEdit(entry)} className={`flex w-full items-center gap-3 px-5 py-3 text-left transition hover:bg-subtle cursor-pointer ${entry.excluded ? "opacity-60" : ""}`}>
      <KindIcon kind={entry.kind} />
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-medium">{formatEntryTitle(entry.title)}</div>
        <div className="mt-0.5 flex items-center gap-2 text-xs text-muted">
          <DateTime entry={entry} />
          {entry.excluded && <ExcludedBadge />}
          <span className="hidden gap-1 sm:flex">
            {entry.tag_ids.slice(0, 2).map((id) => {
              const t = tagById.get(id);
              return t ? <TagChip key={id} tag={t} size="sm" /> : null;
            })}
          </span>
        </div>
      </div>
      <Amount entry={entry} className="text-sm" />
    </button>
  );
}

export function RowActions({ onEdit, onDelete }: { onEdit: () => void; onDelete: () => void }) {
  return (
    <div className="flex gap-0.5">
      <button className="icon-btn" onClick={onEdit} aria-label="Edit"><Pencil size={15} /></button>
      <button className="icon-btn hover:text-expense" onClick={onDelete} aria-label="Delete"><Trash2 size={15} /></button>
    </div>
  );
}
