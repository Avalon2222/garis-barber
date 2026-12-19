"use client";

import { useSyncExternalStore } from "react";
import { seedBookings } from "./seed.ts";
import type { LocalNow } from "./time.ts";
import type { Booking, BookingStatus } from "./types.ts";

/**
 * Everything the demo "saves" lives in this browser's localStorage: bookings made
 * here, plus status changes the owner makes to seeded bookings. Nothing goes to a server.
 */
const KEY = "garis-barber:v1";

export type State = {
  bookings: Booking[];
  overrides: Record<string, BookingStatus>;
  /** Codes booked online from this browser, newest first. */
  mine: string[];
};

const EMPTY: State = { bookings: [], overrides: {}, mine: [] };

let state: State = EMPTY;
let loaded = false;
const listeners = new Set<() => void>();

function read(): State {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return EMPTY;
    const parsed = JSON.parse(raw) as Partial<State>;
    return {
      bookings: Array.isArray(parsed.bookings) ? parsed.bookings : [],
      overrides: parsed.overrides && typeof parsed.overrides === "object" ? parsed.overrides : {},
      mine: Array.isArray(parsed.mine) ? parsed.mine : [],
    };
  } catch {
    return EMPTY;
  }
}

function ensureLoaded() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  state = read();
  window.addEventListener("storage", (event) => {
    if (event.key !== KEY) return;
    state = read();
    listeners.forEach((listener) => listener());
  });
}

function commit(next: State) {
  state = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Private mode or full storage: the demo still works for this visit.
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  ensureLoaded();
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useStore(): State {
  return useSyncExternalStore(
    subscribe,
    () => {
      ensureLoaded();
      return state;
    },
    () => EMPTY,
  );
}

/** Seeded bookings (with owner overrides) plus bookings made in this browser, for one date. */
export function bookingsOn(current: State, date: string, now: LocalNow): Booking[] {
  const seeded = seedBookings(date, now).map((b) => (current.overrides[b.code] ? { ...b, status: current.overrides[b.code]! } : b));
  return [...seeded, ...current.bookings.filter((b) => b.date === date)].sort((a, b) => a.start.localeCompare(b.start));
}

export function bookingsFor(current: State, dates: string[], now: LocalNow): Booking[] {
  return dates.flatMap((date) => bookingsOn(current, date, now));
}

export function addBooking(booking: Booking, mine: boolean) {
  ensureLoaded();
  commit({
    ...state,
    bookings: [...state.bookings, booking],
    mine: mine ? [booking.code, ...state.mine.filter((c) => c !== booking.code)] : state.mine,
  });
}

export function replaceBooking(booking: Booking) {
  ensureLoaded();
  commit({ ...state, bookings: state.bookings.map((b) => (b.code === booking.code ? booking : b)) });
}

export function setStatus(code: string, status: BookingStatus) {
  ensureLoaded();
  if (state.bookings.some((b) => b.code === code)) {
    commit({ ...state, bookings: state.bookings.map((b) => (b.code === code ? { ...b, status } : b)) });
  } else {
    commit({ ...state, overrides: { ...state.overrides, [code]: status } });
  }
}

export function findMine(current: State, code: string): Booking | undefined {
  return current.bookings.find((b) => b.code === code);
}

export function resetDemo() {
  ensureLoaded();
  commit(EMPTY);
}
