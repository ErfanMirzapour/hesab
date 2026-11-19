"use client";

import { PageHeader } from "@/components/AppShell";
import { ConfirmDialog, Modal } from "@/components/Modal";
import { TagChip } from "@/components/TagChip";
import { TAG_COLORS } from "@/lib/colors";
import { formatIRT } from "@/lib/format";
import { useMedia } from "@/lib/hooks/useMedia";
import { JALALI_MONTHS, formatJalali, isoToJalali, monthKeyLabel } from "@/lib/jalali";
import { counted, currentMonthKey, tagStats, type TagStats } from "@/lib/stats";
import { useStore } from "@/lib/store";
import { ArrowDown, ArrowUp, Check, GitMerge, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

type SortKey = "name" | "count" | "month" | "last";
type Selection = { mode: "edit"; id: string } | { mode: "new" } | null;

export default function TagsPage() {
  const { entries, tags, loading, deleteTag, includeExcluded } = useStore();
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: "month", dir: -1 });
  const [sel, setSel] = useState<Selection>(null);
  const [deleting, setDeleting] = useState<TagStats | null>(null);
  const wide = useMedia("(min-width: 1024px)");

  const stats = useMemo(() => tagStats(counted(entries, includeExcluded), tags), [entries, tags, includeExcluded]);
  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const cmp: Record<SortKey, (a: TagStats, b: TagStats) => number> = {
      name: (a, b) => a.tag.name.localeCompare(b.tag.name),
      count: (a, b) => a.count - b.count,
      month: (a, b) => Math.abs(a.monthNet) - Math.abs(b.monthNet) || a.count - b.count,
      last: (a, b) => (a.lastUsed ?? "").localeCompare(b.lastUsed ?? ""),
    };
    return stats.filter((s) => s.tag.name.toLowerCase().includes(needle)).sort((a, b) => cmp[sort.key](a, b) * sort.dir);
  }, [stats, q, sort]);

  // Close the panel if the selected tag disappears (deleted or merged).
  useEffect(() => {
    if (sel?.mode === "edit" && !tags.some((t) => t.id === sel.id)) setSel(null);
  }, [tags, sel]);

  const selected = sel?.mode === "edit" ? stats.find((s) => s.tag.id === sel.id) ?? null : null;
  const toggleSort = (key: SortKey) => setSort((s) => (s.key === key ? { key, dir: (s.dir * -1) as 1 | -1 } : { key, dir: key === "name" ? 1 : -1 }));

  const panel = sel && (
    <TagPanel
      key={sel.mode === "edit" ? sel.id : "new"}
      stats={selected}
      onClose={() => setSel(null)}
      onCreated={(id) => setSel({ mode: "edit", id })}
      onDelete={() => selected && setDeleting(selected)}
    />
  );

  return (
    <>
      <PageHeader title="Tags" subtitle="Group your entries any way you like. An entry can have several tags.">
        <div className="relative w-full sm:w-60">
          <Search size={16} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted" />
          <input className="field pl-9" placeholder="Search tags…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <button className="btn-primary" onClick={() => setSel({ mode: "new" })}>
          <Plus size={16} /> New tag
        </button>
      </PageHeader>

      <div className="flex items-start gap-5">
        <div className="card min-w-0 flex-1 overflow-hidden">
          <div className="flex items-center gap-4 bg-subtle px-5 py-2.5 text-xs font-semibold tracking-wide text-muted uppercase">
            <SortHead k="name" sort={sort} onClick={toggleSort} className="flex-1">Tag</SortHead>
            <SortHead k="count" sort={sort} onClick={toggleSort} className="w-[70px] justify-end sm:w-[90px]">Entries</SortHead>
            <SortHead k="month" sort={sort} onClick={toggleSort} className="hidden w-[170px] justify-end sm:flex">This month</SortHead>
            <SortHead k="last" sort={sort} onClick={toggleSort} className="hidden w-[130px] justify-end xl:flex">Last used</SortHead>
            <span className="w-[72px]" />
          </div>
          <ul>
            {rows.map((s) => {
              const active = sel?.mode === "edit" && sel.id === s.tag.id;
              return (
                <li
                  key={s.tag.id}
                  onClick={() => setSel({ mode: "edit", id: s.tag.id })}
                  className={`flex h-[60px] cursor-pointer items-center gap-4 border-b border-line px-5 text-sm transition last:border-b-0 ${active ? "bg-brand-soft" : "hover:bg-subtle"}`}
                >
                  <div className="min-w-0 flex-1"><TagChip tag={s.tag} /></div>
                  <Link
                    href={`/transactions?tag=${s.tag.id}`}
                    onClick={(e) => e.stopPropagation()}
                    className="w-[70px] text-right font-medium tabular hover:text-brand hover:underline sm:w-[90px]"
                    title="Show these entries"
                  >
                    {s.count}
                  </Link>
                  <MonthAmount s={s} className="hidden w-[170px] text-right sm:block" />
                  <div className="hidden w-[130px] text-right text-[13px] text-muted xl:block">{s.lastUsed ? formatJalali(s.lastUsed) : "Never"}</div>
                  <div className="flex w-[72px] justify-end gap-0.5">
                    <button className="icon-btn" aria-label={`Edit ${s.tag.name}`} onClick={(e) => { e.stopPropagation(); setSel({ mode: "edit", id: s.tag.id }); }}>
                      <Pencil size={15} />
                    </button>
                    <button className="icon-btn hover:text-expense" aria-label={`Delete ${s.tag.name}`} onClick={(e) => { e.stopPropagation(); setDeleting(s); }}>
                      <Trash2 size={15} />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
          {rows.length === 0 && !loading && (
            <div className="px-5 py-12 text-center text-sm text-muted">
              {tags.length ? "No tags match your search." : "No tags yet. Create one, or add tags while entering a transaction."}
            </div>
          )}
          <div className="border-t border-line px-5 py-3.5 text-xs text-muted">
            {tags.length} {tags.length === 1 ? "tag" : "tags"} · amounts are for {monthKeyLabel(currentMonthKey())}. An entry with two tags counts toward both.
          </div>
        </div>

        {wide && panel && <div className="sticky top-8 w-[360px] shrink-0">{panel}</div>}
      </div>

      {!wide && (
        <Modal open={!!sel} onClose={() => setSel(null)} title={sel?.mode === "new" ? "New tag" : "Edit tag"} width={420}>
          <div className="overflow-y-auto">{panel}</div>
        </Modal>
      )}

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title={`Delete “${deleting?.tag.name}”?`}
        message={
          deleting?.count
            ? <>The tag is removed from {deleting.count} {deleting.count === 1 ? "entry" : "entries"}. The entries themselves stay. To keep them grouped, merge it into another tag instead.</>
            : <>This tag isn’t used on any entries.</>
        }
        onConfirm={async () => {
          if (deleting) await deleteTag(deleting.tag.id);
        }}
      />
    </>
  );
}

function SortHead({ k, sort, onClick, children, className = "" }: { k: SortKey; sort: { key: SortKey; dir: 1 | -1 }; onClick: (k: SortKey) => void; children: React.ReactNode; className?: string }) {
  const active = sort.key === k;
  return (
    <button onClick={() => onClick(k)} className={`flex items-center gap-1 uppercase cursor-pointer ${active ? "text-brand" : "hover:text-ink"} ${className}`}>
      {children}
      {active && (sort.dir === 1 ? <ArrowUp size={12} /> : <ArrowDown size={12} />)}
    </button>
  );
}

function MonthAmount({ s, className = "" }: { s: TagStats; className?: string }) {
  if (s.monthNet === 0) return <div className={`text-muted ${className}`}>—</div>;
  const income = s.monthNet > 0;
  return (
    <div className={`font-semibold tabular whitespace-nowrap ${income ? "text-income-ink" : "text-expense"} ${className}`}>
      {income ? "+" : "-"} {formatIRT(Math.abs(s.monthNet))}
    </div>
  );
}

function sinceLabel(iso: string) {
  const { jy, jm } = isoToJalali(iso);
  return `${JALALI_MONTHS[jm - 1]} ${jy}`;
}

function TagPanel({
  stats, onClose, onCreated, onDelete,
}: {
  stats: TagStats | null; onClose: () => void; onCreated: (id: string) => void; onDelete: () => void;
}) {
  const { tags, createTag, updateTag, mergeTag } = useStore();
  const isNew = !stats;
  const [name, setName] = useState(stats?.tag.name ?? "");
  const [color, setColor] = useState(stats?.tag.color ?? TAG_COLORS[tags.length % TAG_COLORS.length].base);
  const [mergeInto, setMergeInto] = useState("");
  const [confirmMerge, setConfirmMerge] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const dirty = isNew || name.trim() !== stats.tag.name || color !== stats.tag.color;
  const target = tags.find((t) => t.id === mergeInto);

  async function save() {
    const n = name.trim();
    if (!n) return setErr("Give the tag a name.");
    if (tags.some((t) => t.id !== stats?.tag.id && t.name.toLowerCase() === n.toLowerCase())) {
      return setErr(`There’s already a tag called “${n}”. Merge into it instead.`);
    }
    setSaving(true);
    setErr(null);
    try {
      if (isNew) {
        const t = await createTag({ name: n, color });
        onCreated(t.id);
      } else {
        await updateTag(stats.tag.id, { name: n, color });
        setSaved(true);
        setTimeout(() => setSaved(false), 1500);
      }
    } catch (x) {
      setErr(x instanceof Error ? x.message : String(x));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-col gap-[18px] p-5 lg:card">
      <div className="hidden items-center gap-2 lg:flex">
        <h2 className="flex-1 text-[17px] font-bold">{isNew ? "New tag" : "Edit tag"}</h2>
        <button className="icon-btn size-7 bg-subtle" onClick={onClose} aria-label="Close"><X size={14} /></button>
      </div>

      <div>
        <label className="label" htmlFor="tag-name">Name</label>
        <input
          id="tag-name"
          className="field h-11"
          value={name}
          maxLength={40}
          autoFocus={isNew}
          placeholder="e.g. groceries"
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && save()}
        />
      </div>

      <div>
        <span className="label">Color</span>
        <div className="flex flex-wrap justify-between gap-y-2" role="radiogroup" aria-label="Color">
          {TAG_COLORS.map((c) => (
            <button
              key={c.base}
              role="radio"
              aria-checked={color === c.base}
              aria-label={c.name}
              onClick={() => setColor(c.base)}
              className="flex size-[28px] items-center justify-center rounded-full border-2 transition cursor-pointer"
              style={{ borderColor: color === c.base ? c.base : "transparent" }}
            >
              <span className="size-[20px] rounded-full" style={{ background: c.base }} />
            </button>
          ))}
        </div>
      </div>

      <div>
        <span className="label">Preview</span>
        <div className="flex items-center gap-2">
          <TagChip tag={{ name: name.trim() || "tag name", color }} />
          {!isNew && <span className="text-xs text-muted">used on {stats.count} {stats.count === 1 ? "entry" : "entries"}</span>}
        </div>
      </div>

      {!isNew && (
        <>
          <div className="space-y-2.5 rounded-xl bg-subtle p-3.5 text-[13px]">
            <Row label={stats.monthIncome > stats.monthExpense ? "Earned this month" : "Spent this month"} value={formatIRT(Math.max(stats.monthExpense, stats.monthIncome))} />
            <Row label="Monthly average spend" value={formatIRT(stats.monthlyAverage)} />
            <Row label="Since first use" value={stats.firstUsed ? sinceLabel(stats.firstUsed) : "Not used yet"} />
          </div>

          <div>
            <label className="label" htmlFor="merge">Merge into another tag</label>
            <div className="flex gap-2">
              <select id="merge" className="field h-11" value={mergeInto} onChange={(e) => setMergeInto(e.target.value)}>
                <option value="">Choose a tag…</option>
                {tags.filter((t) => t.id !== stats.tag.id).map((t) => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
              <button className="btn-secondary h-11" disabled={!mergeInto} onClick={() => setConfirmMerge(true)}>
                <GitMerge size={16} /> Merge
              </button>
            </div>
            <p className="mt-1.5 text-xs text-muted">
              Moves all {stats.count} {stats.count === 1 ? "entry" : "entries"}, then removes this tag.
            </p>
          </div>
        </>
      )}

      {err && <p className="rounded-lg bg-expense-soft px-3 py-2 text-sm text-expense">{err}</p>}

      <div className="flex items-center gap-2.5">
        {!isNew && (
          <button className="btn-danger -ml-3" onClick={onDelete}>
            <Trash2 size={16} /> Delete
          </button>
        )}
        <div className="flex-1" />
        <button className="btn-primary" onClick={save} disabled={saving || (!dirty && !saved)}>
          <Check size={16} /> {saved ? "Saved" : isNew ? "Create tag" : "Save tag"}
        </button>
      </div>

      {!isNew && (
        <ConfirmDialog
          open={confirmMerge}
          onClose={() => setConfirmMerge(false)}
          title={`Merge “${stats.tag.name}” into “${target?.name}”?`}
          confirmLabel="Merge"
          message={<>All {stats.count} entries tagged “{stats.tag.name}” will be tagged “{target?.name}” instead, and “{stats.tag.name}” will be deleted.</>}
          onConfirm={async () => {
            if (mergeInto) await mergeTag(stats.tag.id, mergeInto);
          }}
        />
      )}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className="flex-1 text-muted">{label}</span>
      <span className="font-semibold tabular">{value}</span>
    </div>
  );
}
