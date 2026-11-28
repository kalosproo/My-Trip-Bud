"use client";

import { useEffect, useState } from "react";
import { errorMessage } from "@/lib/errors";
import {
  addChecklistItem, deleteChecklistItem, saveTargetDate, toggleChecklistItem,
  watchChecklist, watchTargetDate, type ChecklistItem,
} from "@/lib/planner";

const dayMs = 86_400_000;
const rupees = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
const dateFormat = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "UTC" });

export default function TripPlanner({ tripId, uid, isOwner, remaining }: {
  tripId: string;
  uid: string;
  isOwner: boolean;
  remaining: number;
}) {
  const [target, setTarget] = useState<string | null>(null);
  const [draft, setDraft] = useState<string | null>(null);
  const [items, setItems] = useState<ChecklistItem[] | null>(null);
  const [text, setText] = useState("");
  const [dateError, setDateError] = useState("");
  const [listError, setListError] = useState("");
  const [dateWriteError, setDateWriteError] = useState("");
  const [listWriteError, setListWriteError] = useState("");
  const [dateBusy, setDateBusy] = useState(false);
  const [listBusy, setListBusy] = useState(false);

  useEffect(() => watchTargetDate(tripId, setTarget, (error) => setDateError(errorMessage(error))), [tripId]);
  useEffect(() => watchChecklist(tripId, setItems, (error) => setListError(errorMessage(error))), [tripId]);

  async function updateDate(date: string) {
    if (dateBusy) return;
    setDateBusy(true);
    setDateWriteError("");
    try {
      await saveTargetDate(tripId, date);
      setDraft(null);
    } catch (error) {
      setDateWriteError(errorMessage(error));
    } finally {
      setDateBusy(false);
    }
  }

  async function updateList(write: () => Promise<void>) {
    if (listBusy) return;
    setListBusy(true);
    setListWriteError("");
    try {
      await write();
    } catch (error) {
      setListWriteError(errorMessage(error));
    } finally {
      setListBusy(false);
    }
  }

  const targetTime = target ? Date.parse(target + "T00:00:00Z") : null;
  const now = new Date();
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const days = targetTime === null ? null : Math.round((targetTime - today) / dayMs);
  const done = items?.filter((item) => item.done).length ?? 0;
  const dateValue = draft ?? target ?? "";

  return <div className="trip-grid" id="plan">
    <section className="surface detail-panel" aria-labelledby="date-heading">
      <h2 id="date-heading">Savings timeline</h2>
      {dateError && <p role="alert" className="planner-error">{dateError}</p>}
      {!dateError && target === null && <p role="status">Loading target date…</p>}
      {!dateError && target === "" && <p className="muted">{isOwner ? "Set a target date to see how much to save each week." : "The trip owner hasn’t set a target date yet."}</p>}
      {targetTime !== null && days !== null && <div className="planner-summary">
        <strong>{dateFormat.format(targetTime)}</strong>
        <span>{remaining === 0 ? "Savings goal reached" : days > 0
          ? `${rupees.format(Math.ceil(remaining * 7 / days))} per week to reach your goal`
          : days === 0 ? `${rupees.format(remaining)} left to save today` : "Target date has passed"}</span>
      </div>}
      {isOwner && target !== null && !dateError && <form className="planner-form" onSubmit={(event) => {
        event.preventDefault();
        void updateDate(dateValue);
      }}>
        <label className="field-label">Target date
          <input type="date" className="field" min="2000-01-01" max="2199-12-31"
            value={dateValue} onChange={(event) => setDraft(event.target.value)} disabled={dateBusy} required />
        </label>
        <div className="planner-actions">
          <button className="action" disabled={dateBusy || !dateValue || dateValue === target}>Save date</button>
          {target && <button type="button" className="filter" disabled={dateBusy} onClick={() => void updateDate("")}>Clear date</button>}
        </div>
      </form>}
      {dateWriteError && <p role="alert" className="planner-error">{dateWriteError}</p>}
    </section>

    <section className="surface detail-panel" aria-labelledby="checklist-heading">
      <div className="card-top">
        <h2 id="checklist-heading">Trip checklist</h2>
        {items !== null && <span className="tag">{done}/{items.length} done</span>}
      </div>
      {listError && <p role="alert" className="planner-error">{listError}</p>}
      {!listError && items === null && <p role="status">Loading checklist…</p>}
      {!listError && items !== null && <>
        {!items.length && <p className="muted">Add something to do before you leave.</p>}
        {items.length > 0 && <ul className="checklist">
          {items.map((item) => <li key={item.id}>
            <label>
              <input type="checkbox" checked={item.done} disabled={listBusy}
                onChange={() => void updateList(() => toggleChecklistItem(tripId, item))} />
              <span>{item.text}</span>
            </label>
            {(isOwner || item.createdBy === uid) && <button type="button" className="filter" disabled={listBusy}
              aria-label={`Remove ${item.text}`}
              onClick={() => void updateList(() => deleteChecklistItem(tripId, item.id))}>Remove</button>}
          </li>)}
        </ul>}
        <form className="checklist-add" onSubmit={(event) => {
          event.preventDefault();
          void updateList(async () => {
            await addChecklistItem(tripId, uid, text);
            setText("");
          });
        }}>
          <input className="field" value={text} maxLength={120} aria-label="New checklist item"
            placeholder="e.g. Book the train" onChange={(event) => setText(event.target.value)} disabled={listBusy} required />
          <button className="action" disabled={listBusy || !text.trim()}>Add item</button>
        </form>
      </>}
      {listWriteError && <p role="alert" className="planner-error">{listWriteError}</p>}
    </section>
  </div>;
}
