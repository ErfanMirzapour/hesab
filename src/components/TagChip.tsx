import { tagPalette } from "@/lib/colors";
import type { Tag } from "@/lib/types";
import { X } from "lucide-react";

export function TagChip({
  tag,
  onRemove,
  size = "md",
}: {
  tag: Pick<Tag, "name" | "color">;
  onRemove?: () => void;
  size?: "sm" | "md";
}) {
  const p = tagPalette(tag.color);
  return (
    <span
      className={`inline-flex max-w-full items-center gap-1.5 rounded-full font-medium whitespace-nowrap ${
        size === "sm" ? "h-6 px-2 text-xs" : "h-7 px-2.5 text-[13px]"
      }`}
      style={{ background: p.soft, color: p.ink }}
    >
      <span className="size-1.5 shrink-0 rounded-full" style={{ background: p.base }} />
      <span className="truncate">{tag.name}</span>
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${tag.name}`}
          className="-mr-1 inline-flex size-4 items-center justify-center rounded-full hover:bg-black/10 cursor-pointer"
        >
          <X size={11} strokeWidth={2.5} />
        </button>
      )}
    </span>
  );
}
