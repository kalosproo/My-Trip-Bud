"use client";

import { useEffect, useRef, useState } from "react";
import anime from "animejs";
import Link from "next/link";
import { useAuth, SignInPrompt } from "@/components/AuthProvider";
import { errorMessage } from "@/lib/errors";
import { splitGoal } from "@/lib/money";
import { useGoalCelebration } from "@/lib/useGoalCelebration";
import {
  watchTrip,
  watchSavingsLog,
  joinTrip,
  addSavingsEntry,
  updateSavingsEntry,
  deleteSavingsEntry,
  type User,
  type Trip,
  type SavingsEntry,
} from "@/lib/firebase";
import TripPlanner from "@/components/TripPlanner";
import { downloadSavings } from "@/lib/savings-csv";
import ProgressBar from "@/components/ProgressBar";
import MemberCard from "@/components/MemberCard";
import AddSavingsForm from "@/components/AddSavingsForm";
import LogEntry from "@/components/LogEntry";
import Celebration from "@/components/Celebration";

export default function TripDashboard({ params }: { params: { tripId: string } }) {
  const { user, loading } = useAuth();
  if (loading) return <p role="status" className="text-center py-24">Loading your account…</p>;
  if (!user) return <SignInPrompt />;
  return <TripView key={`${params.tripId}:${user.uid}`} tripId={params.tripId} user={user} />;
}

function TripView({ tripId, user }: { tripId: string; user: User }) {
  const [trip, setTrip] = useState<Trip | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [log, setLog] = useState<SavingsEntry[]>([]);
  const [logLoading, setLogLoading] = useState(true);
  const [logError, setLogError] = useState("");
  const [joinError, setJoinError] = useState("");
  const [retry, setRetry] = useState(0);
  const [shareStatus, setShareStatus] = useState("");
  const [manualLink, setManualLink] = useState("");
  const [mineOnly, setMineOnly] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const isMember = !!trip?.memberUids.includes(user.uid);

  async function copyInviteLink() {
    setShareStatus(""); setManualLink("");
    const url = window.location.href;
    if (navigator.share) {
      try { await navigator.share({ title: trip?.name || "MyTripBud", url }); return; }
      catch (failure) { if ((failure as { name?: string }).name === "AbortError") return; }
    }
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText(url);
      setShareStatus("Invite link copied.");
    } catch {
      setManualLink(url);
      setShareStatus("Select and copy this invite link:");
    }
  }

  useEffect(() => watchTrip(tripId, (value) => {
    setTrip(value); setLoading(false);
  }, (failure) => { setTrip(null); setError(errorMessage(failure)); setLoading(false); }), [tripId]);

  useEffect(() => {
    if (isMember || trip?.mode !== "team") return;
    let active = true;
    setJoinError("");
    void joinTrip(tripId, user).catch((failure) => { if (active) setJoinError(errorMessage(failure)); });
    return () => { active = false; };
  }, [isMember, trip?.mode, tripId, user, retry]);

  useEffect(() => {
    setLog([]); setLogLoading(true); setLogError("");
    if (!isMember) return;
    return watchSavingsLog(tripId, (entries) => { setLog(entries); setLogLoading(false); }, (failure) => {
      setLogError(errorMessage(failure)); setLogLoading(false);
    });
  }, [tripId, isMember]);

  useEffect(() => {
    if (!listRef.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const targets = Array.from(listRef.current.children);
    anime({ targets, translateY: [16, 0], opacity: [0, 1], delay: anime.stagger(60), duration: 500, easing: "easeOutCubic" });
    return () => anime.remove(targets);
  }, [trip?.memberUids.length, isMember]);

  const members = trip ? Object.values(trip.members) : [];
  const shares = trip ? splitGoal(trip.goalAmount, trip.memberUids) : {};
  const totalSaved = members.reduce((sum, m) => sum + m.totalSaved, 0);
  const percent = trip && trip.goalAmount > 0 ? (totalSaved / trip.goalAmount) * 100 : 0;

  const { celebrate, closeCelebration } = useGoalCelebration(tripId, trip ? percent : null);

  if (loading) return <p role="status" className="text-center py-24">Loading trip…</p>;
  if (error || !trip) return <main className="max-w-lg mx-auto px-4 py-24 text-center space-y-4">
    <h1 className="font-display text-2xl">{error ? "Couldn't load this trip" : "Trip not found"}</h1>
    <p role={error ? "alert" : undefined}>{error || "This invite may be incorrect, or the trip was removed."}</p>
    <Link href="/" className="text-accent underline">Back to your trips</Link>
  </main>;
  if (!isMember) return <main className="max-w-lg mx-auto px-4 py-24 text-center space-y-4">
    {joinError ? <><p role="alert">{joinError}</p><button onClick={() => setRetry((value) => value + 1)} className="text-accent underline">Try joining again</button></> : <p role="status">Joining this trip…</p>}
    <Link href="/" className="block text-accent underline">Back to your trips</Link>
  </main>;

  const me = trip.members[user.uid];
  const visibleEntries = mineOnly && trip.mode === "team" ? log.filter((entry) => entry.uid === user.uid) : log;
  const remaining = Math.max(0, trip.goalAmount - totalSaved);

  return (
    <main className="workspace-shell">
      <Link href="/" className="back-link">← Your funds</Link>
      <header className="trip-heading trip-cover">
        <div className="min-w-0">
          <span className="tag">{trip.mode === "team" ? "With friends" : "Solo fund"}</span>
          <h1>{trip.name}</h1>
        </div>
        {trip.mode === "team" && <button type="button" className="action hero-action trip-invite" onClick={copyInviteLink}>Share invite link</button>}
      </header>
      {shareStatus && <p role="status" className="text-sm mb-4">{shareStatus}</p>}
      {manualLink && <input aria-label="Invite link" readOnly value={manualLink}
        onFocus={(event) => event.target.select()} className="field mb-4 w-full" />}

      <nav className="trip-links" aria-label="Trip sections">
        <a href="#fund">Savings</a><a href="#log">Activity</a><a href="#plan">Trip plan</a>
      </nav>
      <div className="trip-grid" id="fund">
        <div className="trip-column">
          <section className="surface detail-panel" aria-labelledby="progress-heading">
            <h2 id="progress-heading">Savings overview</h2>
            <ProgressBar percent={percent} raised={totalSaved} goal={trip.goalAmount} />
            <dl className="detail-stats">
              <div><dt>Left to save</dt><dd>₹{remaining.toLocaleString("en-IN")}</dd></div>
              <div><dt>Your contributions</dt><dd>₹{(me?.totalSaved ?? 0).toLocaleString("en-IN")}</dd></div>
            </dl>
          </section>
          {me && <section className="surface detail-panel" aria-labelledby="add-heading">
            <h2 id="add-heading">Add savings</h2>
            <AddSavingsForm onAdd={(amount, note) => addSavingsEntry(tripId, user, amount, note)} />
          </section>}
          {trip.mode === "team" && <section id="members" className="surface detail-panel">
            <h2>Members</h2>
            <div ref={listRef} className="flex flex-col gap-2">
              {members.map((member) => <MemberCard key={member.uid} member={member} share={shares[member.uid]} />)}
            </div>
          </section>}
        </div>

        <section id="log" className="surface detail-panel">
          <div className="card-top">
            <h2>Savings activity</h2>
            <button type="button" className="filter" disabled={logLoading || !!logError || !visibleEntries.length}
              onClick={() => downloadSavings(visibleEntries)}>Export CSV</button>
          </div>
          {trip.mode === "team" && <div className="filter-row" role="group" aria-label="Filter savings activity">
            <button type="button" className="filter" aria-pressed={!mineOnly} onClick={() => setMineOnly(false)}>Everyone</button>
            <button type="button" className="filter" aria-pressed={mineOnly} onClick={() => setMineOnly(true)}>Only me</button>
          </div>}
          <div className="flex flex-col gap-2">
            {logLoading && <p role="status">Loading savings…</p>}
            {logError && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{logError}</p>}
            {!logLoading && !logError && visibleEntries.length === 0 && (
              <p className="muted text-sm">{log.length ? "You haven’t added any savings yet." : "No entries yet — be the first."}</p>
            )}
            {visibleEntries.map((entry) => <LogEntry key={entry.id} entry={entry} isMine={entry.uid === user.uid}
              onSave={(amount, note) => updateSavingsEntry(tripId, entry.id, user.uid, amount, note)}
              onDelete={() => deleteSavingsEntry(tripId, entry.id, user.uid)} />)}
          </div>
        </section>
      </div>

      <TripPlanner tripId={tripId} uid={user.uid} isOwner={trip.createdBy === user.uid} remaining={remaining} />

      {celebrate && <Celebration message={`₹${trip.goalAmount.toLocaleString("en-IN")} reached!`} onClose={closeCelebration} />}
    </main>
  );
}
