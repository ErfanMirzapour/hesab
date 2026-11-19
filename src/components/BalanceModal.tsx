"use client";

import { formatNumber, parseAmount } from "@/lib/format";
import { useStore } from "@/lib/store";
import { useState, type FormEvent } from "react";
import { Modal } from "./Modal";

export function BalanceModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { balance, setBalance } = useStore();

  return (
    <Modal open={open} onClose={onClose} title="Edit balance" width={420}>
      {open && <BalanceForm balance={balance} onSave={setBalance} onClose={onClose} />}
    </Modal>
  );
}

function BalanceForm({ balance, onSave, onClose }: {
  balance: number;
  onSave: (amount: number) => Promise<void>;
  onClose: () => void;
}) {
  const [amount, setAmount] = useState(formatNumber(balance));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = amount.trim();
    const negative = text.startsWith("-");
    const value = negative ? -parseAmount(text.slice(1)) : parseAmount(text);
    if (!Number.isSafeInteger(value)) {
      setError("Enter a whole amount in toman.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onSave(value);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="px-6 pb-6">
      <label className="label" htmlFor="balance-amount">Current balance (toman)</label>
      <input id="balance-amount" name="amount" className="field" value={amount} onChange={(event) => setAmount(event.target.value)} disabled={busy} required aria-describedby="balance-help" />
      <p id="balance-help" className="mt-2 text-sm text-muted">Counted transactions recorded after you save will update this balance.</p>
      {error && <p role="alert" className="mt-2 text-sm text-expense">{error}</p>}
      <div className="mt-5 flex justify-end gap-2">
        <button type="button" className="btn-secondary" onClick={onClose} disabled={busy}>Cancel</button>
        <button type="submit" className="btn-primary" disabled={busy}>{busy ? "Saving…" : "Save balance"}</button>
      </div>
    </form>
  );
}
