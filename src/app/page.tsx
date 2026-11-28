"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { watchUserTrips, type Trip } from "@/lib/firebase";
import { useAuth, SignInPrompt } from "@/components/AuthProvider";
import { errorMessage } from "@/lib/errors";

const money = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
const filters = [
  { value: "all", label: "All funds" },
  { value: "individual", label: "Solo" },
  { value: "team", label: "With friends" },
  { value: "funded", label: "Funded" },
] as const;

function TripCard({ trip, saved }: { trip: Trip; saved: number }) {
  const progress = trip.goalAmount > 0 ? Math.max(0, Math.min(100, Math.floor(saved / trip.goalAmount * 100))) : 0;
  return <Link href={`/trip/${trip.id}`} className="trip-card surface">
    <div className="card-top">
      <span className="tag">{trip.mode === "team" ? "With friends" : "Solo"}</span>
      <span aria-hidden="true">↗</span>
    </div>
    <h3>{trip.name}</h3>
    <div className="card-top text-sm"><strong>{money.format(saved)}</strong><span>{progress}%</span></div>
    <progress aria-label={`Savings progress for ${trip.name}`} max={100} value={progress} />
    <p className="text-sm muted">{saved >= trip.goalAmount ? "Goal reached" : `${money.format(trip.goalAmount - saved)} left to save`}</p>
  </Link>;
}

export default function Home() {
  const { user, loading } = useAuth();
  if (loading) return <main className="workspace-shell"><p role="status">Loading your account…</p></main>;
  if (!user) return <SignInPrompt />;
  return <FundsDashboard key={user.uid} uid={user.uid} />;
}

function FundsDashboard({ uid }: { uid: string }) {
  const [result, setResult] = useState<{ trips: Trip[]; error: string } | null>(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<typeof filters[number]["value"]>("all");

  useEffect(() => watchUserTrips(uid,
    (trips) => setResult({ trips, error: "" }),
    (failure) => setResult({ trips: [], error: errorMessage(failure) })), [uid]);

  const funds = (result?.trips ?? []).map((trip) => ({
    trip,
    saved: Object.values(trip.members ?? {}).reduce((sum, member) => sum + member.totalSaved, 0),
  }));
  const funded = funds.filter(({ trip, saved }) => saved >= trip.goalAmount).length;
  const personalSavings = funds.reduce((sum, { trip }) => sum + (trip.members?.[uid]?.totalSaved ?? 0), 0);
  const query = search.trim().toLocaleLowerCase();
  const visibleFunds = funds.filter(({ trip, saved }) => trip.name.toLocaleLowerCase().includes(query) &&
    (filter === "all" || (filter === "funded" ? saved >= trip.goalAmount : trip.mode === filter)));

  return <main className="workspace-shell">
    <section className="travel-hero">
      <div>
        <h1>Make the trip happen.</h1>
        <p>See what you’ve saved, what’s left, and what’s ready to book.</p>
        <Link href="/create" className="action hero-action">+ New trip fund</Link>
      </div>
    </section>
    {result && !result.error && <dl className="stats surface" aria-label="Savings overview">
      <div><dt>Your contributions</dt><dd>{money.format(personalSavings)}</dd></div>
      <div><dt>Trip funds</dt><dd>{funds.length}</dd></div>
      <div><dt>Goals reached</dt><dd>{funded}</dd></div>
    </dl>}
    <section className="funds-section" aria-labelledby="funds-heading">
      <div className="section-heading">
        <h2 id="funds-heading">Your funds</h2>
        {funds.length > 0 && <input type="search" className="field search-field" aria-label="Search trip funds"
          placeholder="Search trip funds" value={search} onChange={(event) => setSearch(event.target.value)} />}
      </div>
      {funds.length > 0 && <div className="filter-row" role="group" aria-label="Filter trip funds">
        {filters.map(({ value, label }) => <button type="button" className="filter" key={value}
          aria-pressed={filter === value} onClick={() => setFilter(value)}>{label}</button>)}
      </div>}
      {!result && <p role="status">Loading your trips…</p>}
      {result?.error && <p role="alert" className="text-red-700 dark:text-red-300">{result.error}</p>}
      {result && !result.error && funds.length === 0 && <div className="surface empty-state">
        <p>No trip funds yet. Create a fund or open a friend’s invite link.</p>
        <Link href="/create" className="action">Create a trip fund</Link>
      </div>}
      {funds.length > 0 && visibleFunds.length === 0 && <p role="status" className="surface empty-state">No funds match your search and filters.</p>}
      <div className="fund-grid">
        {visibleFunds.map(({ trip, saved }) => <TripCard key={trip.id} trip={trip} saved={saved} />)}
      </div>
    </section>
  </main>;
}
