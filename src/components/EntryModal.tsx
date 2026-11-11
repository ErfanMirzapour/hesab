"use client";

import { formatNumber, parseAmount } from "@/lib/format";
import { formatJalali, nowTime, todayIso } from "@/lib/jalali";
import { useStore } from "@/lib/store";
import type { Entry, Kind } from "@/lib/types";
import { ArrowDownLeft, ArrowUpRight, Check, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { JalaliDateField } from "./JalaliDateField";
import { ConfirmDialog, Modal } from "./Modal";
import { TagPicker } from "./TagPicker";

export function EntryModal({ open, onClose, entry }: { open: boolean; onClose: () => void; entry?: Entry | null }) {
  const { createEntry, updateEntry, deleteEntry } = useStore();
  const editing = !!entry;
  const [kind, setKind] = useState<Kind>("expense");
  const [amount, setAmount] = useState("");
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(todayIso());
  const [time, setTime] = useState("");
  const [excluded, setExcluded] = useState(false);
  const [tagIds, setTagIds] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDel, setConfirmDel] = useState(false);

  useEffect(() => {
    if (!open) return;
    setKind(entry?.kind ?? "expense");
    setAmount(entry ? formatNumber(entry.amount) : "");
    setTitle(entry?.title ?? "");
    setDate(entry?.occurred_on ?? todayIso());
    setTime(entry ? (entry.occurred_time ?? "") : nowTime());
    setExcluded(entry?.excluded ?? false);
    setTagIds(entry?.tag_ids ?? []);
    setNote(entry?.note ?? "");
    setErr(null);
  }, [open, entry]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const n = parseAmount(amount);
    if (!n || n <= 0) return setErr("Enter an amount greater than zero.");
    if (!title.trim()) return setErr("Give the entry a short title.");
    setSaving(true);
    setErr(null);
    try {
      const input = { kind, amount: n, title: title.trim(), note: note.trim() || null, occurred_on: date, occurred_time: time || null, excluded, tag_ids: tagIds };
      if (entry) await updateEntry(entry.id, input);
      else await createEntry(input);
      onClose();
    } catch (x) {
      setErr(x instanceof Error ? x.message : String(x));
    } finally {
      setSaving(false);
    }
  }

  const seg = (k: Kind, label: string, Icon: typeof ArrowUpRight) => (
    <button
      type="button"
      onClick={() => setKind(k)}
      aria-pressed={kind === k}
      className={`flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg text-sm font-semibold transition cursor-pointer ${
        kind === k
          ? k === "expense" ? "bg-surface text-expense shadow-sm" : "bg-surface text-income-ink shadow-sm"
          : "text-muted hover:text-ink"
      }`}
    >
      <Icon size={16} /> {label}
    </button>
  );

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        title={editing ? "Edit entry" : "Add entry"}
        subtitle={editing ? `Added ${formatJalali(entry!.created_at.slice(0, 10))}` : "Record money that came in or went out."}
      >
        <form onSubmit={submit} className="flex min-h-0 flex-col">
          <div className="flex flex-col gap-4 overflow-y-auto px-6 pb-2">
            <div className="flex gap-1 rounded-[10px] bg-canvas p-1">
              {seg("expense", "Expense", ArrowUpRight)}
              {seg("income", "Income", ArrowDownLeft)}
            </div>
            <div>
              <label className="label" htmlFor="amount">Amount</label>
              <div className="relative">
                <input
                  id="amount"
                  inputMode="numeric"
                  autoFocus={!editing}
                  className={`field h-12 pr-14 text-lg font-semibold tabular ${kind === "expense" ? "text-expense" : "text-income-ink"}`}
                  placeholder="0"
                  value={amount}
                  onChange={(e) => {
                    const n = parseAmount(e.target.value);
                    setAmount(e.target.value === "" ? "" : Number.isNaN(n) ? amount : formatNumber(n));
                  }}
                />
                <span className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-sm font-semibold text-muted">IRT</span>
              </div>
            </div>
            <div>
              <label className="label" htmlFor="title">Title</label>
              <input id="title" className="field" placeholder={kind === "expense" ? "e.g. Groceries at Refah" : "e.g. Monthly salary"} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} />
            </div>
            <div>
              <label className="label" htmlFor="date">Date <span className="font-normal text-muted">&amp; time</span></label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <div className="min-w-0 flex-1">
                  <JalaliDateField id="date" value={date} onChange={setDate} />
                </div>
                <input
                  type="time"
                  aria-label="Time"
                  className="field w-full shrink-0 tabular sm:w-[132px]"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                />
              </div>
            </div>
            <div>
              <label className="label">Tags</label>
              <TagPicker value={tagIds} onChange={setTagIds} />
            </div>
            <div>
              <label className="label" htmlFor="note">Note <span className="font-normal text-muted">(optional)</span></label>
              <textarea id="note" rows={2} className="field h-auto py-2.5" value={note} onChange={(e) => setNote(e.target.value)} />
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={excluded}
              onClick={() => setExcluded((x) => !x)}
              className="flex items-center gap-3 rounded-[10px] border border-line px-3.5 py-3 text-left transition hover:bg-subtle cursor-pointer"
            >
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold">Don’t count in totals and charts</span>
                <span className="block text-xs text-muted">For debts, transfers or anything that isn’t real income or spending.</span>
              </span>
              <span className={`relative h-6 w-10 shrink-0 rounded-full transition ${excluded ? "bg-brand" : "bg-line"}`}>
                <span className={`absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow transition-transform ${excluded ? "translate-x-4" : ""}`} />
              </span>
            </button>
            {err && <p className="rounded-lg bg-expense-soft px-3 py-2 text-sm text-expense">{err}</p>}
          </div>
          <div className="mt-2 flex items-center gap-2 border-t border-line px-6 py-4">
            {editing && (
              <button type="button" className="btn-danger -ml-3" onClick={() => setConfirmDel(true)}>
                <Trash2 size={16} /> Delete
              </button>
            )}
            <div className="flex-1" />
            <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={saving}>
              <Check size={16} /> {editing ? "Save changes" : "Add entry"}
            </button>
          </div>
        </form>
      </Modal>
      <ConfirmDialog
        open={confirmDel}
        onClose={() => setConfirmDel(false)}
        title="Delete this entry?"
        message={<>“{entry?.title}” will be removed. This can’t be undone.</>}
        onConfirm={async () => {
          if (entry) await deleteEntry(entry.id);
          onClose();
        }}
      />
    </>
  );
}
