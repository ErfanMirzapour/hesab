"use client";

import { X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  width = 560,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  width?: number;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      className="m-auto max-h-[calc(100dvh-32px)] w-[calc(100vw-32px)] overflow-visible rounded-[18px] bg-transparent p-0 backdrop:bg-[#101828]/45 backdrop:backdrop-blur-[2px]"
      style={{ maxWidth: width }}
    >
      {open && (
        <div className="flex max-h-[calc(100dvh-32px)] flex-col overflow-hidden rounded-[18px] bg-surface shadow-[0_24px_48px_-12px_rgba(16,24,40,0.25)]">
          <div className="flex items-start gap-3 px-6 pt-6 pb-4">
            <div className="flex-1">
              <h2 className="text-lg font-bold text-ink">{title}</h2>
              {subtitle && <p className="mt-0.5 text-sm text-muted">{subtitle}</p>}
            </div>
            <button type="button" onClick={onClose} className="icon-btn bg-subtle" aria-label="Close">
              <X size={16} />
            </button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = "Delete",
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  message: React.ReactNode;
  confirmLabel?: string;
  onConfirm: () => Promise<void> | void;
  onClose: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { if (open) setError(null); }, [open]);
  return (
    <Modal open={open} onClose={() => { if (!busy) onClose(); }} title={title} width={420}>
      <div className="px-6 pb-2 text-sm text-muted">{message}</div>
      {error && <p role="alert" className="px-6 text-sm text-expense">{error}</p>}
      <div className="flex justify-end gap-2 px-6 py-5">
        <button className="btn-secondary" disabled={busy} onClick={onClose}>Cancel</button>
        <button
          className="btn bg-expense text-white hover:bg-[#C9383D]"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            setError(null);
            try { await onConfirm(); onClose(); }
            catch (e) { setError(e instanceof Error ? e.message : String(e)); }
            finally { setBusy(false); }
          }}
        >
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
