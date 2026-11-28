"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createTrip } from "@/lib/firebase";
import { useAuth, SignInPrompt } from "@/components/AuthProvider";
import { errorMessage } from "@/lib/errors";

export default function CreateTrip() {
  const { user, loading } = useAuth();
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [goal, setGoal] = useState("");
  const [mode, setMode] = useState<"individual" | "team">("team");
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!user || busy) return;
    setBusy(true);
    setError("");
    try {
      const tripId = await createTrip(name.trim(), Number(goal), user, mode);
      router.push(`/trip/${tripId}`);
    } catch (failure) { setError(errorMessage(failure)); }
    finally { setBusy(false); }
  }

  if (loading) return <p role="status" className="text-center py-24">Loading your account…</p>;
  if (!user) return <SignInPrompt />;

  return <main className="workspace-shell create-layout">
    <section className="create-intro">
      <Link href="/" className="back-link">← Your funds</Link>
      <h1>New trip fund</h1>
      <p className="muted">Give your trip a name and set a savings goal in rupees.</p>
    </section>
    <form onSubmit={submit} className="surface create-form">
      <fieldset className="mode-picker">
        <legend>Who’s saving?</legend>
        <div className="mode-options">
          <label className="mode-option">
            <input type="radio" name="mode" checked={mode === "individual"} onChange={() => setMode("individual")} />
            <span><strong>Just me</strong><small>Keep your fund private.</small></span>
          </label>
          <label className="mode-option">
            <input type="radio" name="mode" checked={mode === "team"} onChange={() => setMode("team")} />
            <span><strong>With friends</strong><small>Share an invite link after creating the fund.</small></span>
          </label>
        </div>
      </fieldset>
      <label className="field-label">Trip name
        <input className="field" maxLength={120} placeholder="e.g. Goa 2027" value={name}
          onChange={(event) => setName(event.target.value)} required />
      </label>
      <label className="field-label">Goal amount in rupees
        <input className="field" type="number" min={1} max={1000000000} step={1}
          inputMode="numeric" placeholder="e.g. 25000" value={goal}
          onChange={(event) => setGoal(event.target.value)} required />
      </label>
      {error && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{error}</p>}
      <button type="submit" disabled={busy} className="action">{busy ? "Creating…" : "Create fund"}</button>
    </form>
  </main>;
}
