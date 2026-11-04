"use client";

import { TAG_COLORS } from "@/lib/colors";
import { useStore } from "@/lib/store";
import { Plus } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { TagChip } from "./TagChip";

export function TagPicker({ value, onChange }: { value: string[]; onChange: (ids: string[]) => void }) {
  const { tags, tagById, createTag } = useStore();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const query = q.trim().toLowerCase();
  const options = useMemo(
    () => tags.filter((t) => !value.includes(t.id) && t.name.toLowerCase().includes(query)),
    [tags, value, query],
  );
  const exact = tags.some((t) => t.name.toLowerCase() === query);
  const canCreate = query.length > 0 && !exact;
  const total = options.length + (canCreate ? 1 : 0);

  async function choose(i: number) {
    if (i < options.length) {
      onChange([...value, options[i].id]);
    } else if (canCreate && !busy) {
      setBusy(true);
      try {
        const color = TAG_COLORS[tags.length % TAG_COLORS.length].base;
        const t = await createTag({ name: q.trim(), color });
        onChange([...value, t.id]);
      } finally {
        setBusy(false);
      }
    }
    setQ("");
    setActive(0);
    inputRef.current?.focus();
  }

  return (
    <div className="relative">
      <div
        className="flex min-h-10 flex-wrap items-center gap-1.5 rounded-[10px] border border-line bg-surface px-2 py-1.5 focus-within:border-brand focus-within:ring-3 focus-within:ring-brand/15"
        onClick={() => inputRef.current?.focus()}
      >
        {value.map((id) => {
          const t = tagById.get(id);
          return t ? <TagChip key={id} tag={t} size="sm" onRemove={() => onChange(value.filter((x) => x !== id))} /> : null;
        })}
        <input
          ref={inputRef}
          value={q}
          placeholder={value.length ? "Add another…" : "Search or create a tag…"}
          className="min-w-[120px] flex-1 bg-transparent px-1 text-sm outline-none placeholder:text-muted"
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
            setActive(0);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 120)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, total - 1)); }
            else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
            else if (e.key === "Enter") { e.preventDefault(); if (total) choose(active); }
            else if (e.key === "Backspace" && !q && value.length) onChange(value.slice(0, -1));
          }}
        />
      </div>
      {open && total > 0 && (
        <div className="absolute inset-x-0 top-full z-20 mt-1 max-h-56 overflow-auto rounded-[12px] border border-line bg-surface p-1 shadow-lg">
          {options.map((t, i) => (
            <button
              key={t.id}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => choose(i)}
              className={`flex w-full items-center rounded-lg px-2 py-1.5 text-left cursor-pointer ${i === active ? "bg-subtle" : ""}`}
            >
              <TagChip tag={t} size="sm" />
            </button>
          ))}
          {canCreate && (
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => choose(options.length)}
              className={`flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-sm text-brand cursor-pointer ${active === options.length ? "bg-subtle" : ""}`}
            >
              <Plus size={14} /> Create tag <span className="font-semibold">“{q.trim()}”</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
