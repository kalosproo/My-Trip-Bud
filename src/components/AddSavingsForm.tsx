"use client";

import { useState } from "react";
import { errorMessage } from "@/lib/errors";
import { validateAmount } from "@/lib/money";

export default function AddSavingsForm({
  onAdd,
}: {
  onAdd: (amount: number, note: string) => Promise<void>;
}) {
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const value = Number(amount);
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      validateAmount(value);
      await onAdd(value, note.trim());
      setAmount(""); setNote("");
    } catch (failure) { setError(errorMessage(failure)); }
    finally { setBusy(false); }
  }

  return (
    <form
      onSubmit={submit}
      className="savings-form"
    >
      <input
        type="number"
        min="1"
        max="1000000000"
        step="1"
        aria-label="Amount saved in rupees"
        inputMode="decimal"
        placeholder="₹ amount saved"
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
        className="field savings-amount"
        required
      />
      <input
        type="text"
        aria-label="Savings note"
        maxLength={500}
        placeholder="Note (optional)"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        className="field savings-note"
      />
      <button
        type="submit"
        disabled={busy}
        className="action"
      >
        {busy ? "Adding…" : "Add"}
      </button>
      {error && <p role="alert" className="basis-full text-sm text-red-700 dark:text-red-300">{error}</p>}
    </form>
  );
}
