"use client";

import Link from "next/link";
import ThemeToggle from "./ThemeToggle";
import { useAuth } from "./AuthProvider";

export default function AppHeader() {
  const { user, loading, busy, error, signIn, signOut } = useAuth();
  return <header className="app-header">
    <div className="header-inner">
      <Link href="/" className="wordmark"><span aria-hidden="true" className="wordmark-icon">↗</span>MyTripBud</Link>
      <div className="flex items-center gap-2">
        {!loading && <button onClick={user ? signOut : signIn} disabled={busy} className="filter disabled:opacity-50">{busy ? "Please wait…" : user ? "Sign out" : "Sign in"}</button>}
        <ThemeToggle />
      </div>
    </div>
    {error && <p role="alert" className="header-alert text-sm text-red-700 dark:text-red-300">{error}</p>}
  </header>;
}
