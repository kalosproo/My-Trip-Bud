"use client";

import {
  addDoc, collection, deleteDoc, doc, onSnapshot, orderBy, query,
  serverTimestamp, setDoc, Timestamp, updateDoc,
} from "firebase/firestore";
import { db } from "./firebase";

export type ChecklistItem = { id: string; text: string; done: boolean; createdBy: string };

const checklist = (tripId: string) => collection(db, "trips", tripId, "checklist");
const schedule = (tripId: string) => doc(db, "trips", tripId, "planning", "schedule");

export function watchChecklist(tripId: string, onItems: (items: ChecklistItem[]) => void, onError: (error: Error) => void) {
  return onSnapshot(query(checklist(tripId), orderBy("createdAt")), (snapshot) => {
    onItems(snapshot.docs.map((item) => ({ ...item.data(), id: item.id } as ChecklistItem)));
  }, onError);
}

export function watchTargetDate(tripId: string, onDate: (date: string) => void, onError: (error: Error) => void) {
  return onSnapshot(schedule(tripId), (snapshot) => {
    const date = snapshot.data()?.targetDate as Timestamp | undefined;
    onDate(date ? date.toDate().toISOString().slice(0, 10) : "");
  }, onError);
}

export async function saveTargetDate(tripId: string, date: string) {
  if (!date) {
    await deleteDoc(schedule(tripId));
    return;
  }
  const value = new Date(date + "T00:00:00Z");
  if (!Number.isFinite(value.getTime()) || value.toISOString().slice(0, 10) !== date || date < "2000-01-01" || date > "2199-12-31") {
    throw new Error("Choose a valid target date between 2000 and 2199.");
  }
  await setDoc(schedule(tripId), { targetDate: Timestamp.fromDate(value) });
}

export async function addChecklistItem(tripId: string, uid: string, text: string) {
  const trimmed = text.trim();
  if (!trimmed || trimmed.length > 120) throw new Error("Enter a checklist item of 1–120 characters.");
  await addDoc(checklist(tripId), { text: trimmed, done: false, createdBy: uid, createdAt: serverTimestamp() });
}

export function toggleChecklistItem(tripId: string, item: ChecklistItem) {
  return updateDoc(doc(checklist(tripId), item.id), { done: !item.done });
}

export function deleteChecklistItem(tripId: string, itemId: string) {
  return deleteDoc(doc(checklist(tripId), itemId));
}
