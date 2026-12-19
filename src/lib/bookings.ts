import { findBarber } from "../data/barbers.ts";
import { addOns, findService } from "../data/services.ts";
import { shop } from "../data/shop.ts";
import { cleanName, normalizePhone } from "./format.ts";
import { makeCode } from "./random.ts";
import { ANY, confirmSlot, quote } from "./schedule.ts";
import { daysBetween, isDate, isTime, minutesUntil } from "./time.ts";
import type { LocalNow } from "./time.ts";
import type { Booking, BookingSource } from "./types.ts";

export type Draft = {
  serviceId: string;
  addOns: string[];
  barberId: string;
  date: string;
  time: string;
  name: string;
  phone: string;
  note?: string;
  reminders: { dayBefore: boolean; twoHours: boolean };
};

export type BookingError = "service" | "name" | "phone" | "date" | "taken";

/**
 * Validates a draft against the current schedule and returns the booking. This is the
 * only place a booking is made, so the slot is always checked again at the last moment.
 */
export function createBooking(
  draft: Draft,
  existing: Booking[],
  now: LocalNow,
  options: { source?: BookingSource; createdAt?: string; random?: () => number } = {},
): { ok: true; booking: Booking } | { ok: false; error: BookingError } {
  const service = findService(draft.serviceId);
  const validAddOns = draft.addOns.filter((id) => addOns.some((a) => a.id === id));
  const totals = quote(draft.serviceId, validAddOns);
  if (!service || !totals) return { ok: false, error: "service" };
  const name = cleanName(draft.name);
  if (name.length < 2) return { ok: false, error: "name" };
  const source = options.source ?? "online";
  const phone = normalizePhone(draft.phone);
  if (!phone && source === "online") return { ok: false, error: "phone" };
  if (!isDate(draft.date) || !isTime(draft.time)) return { ok: false, error: "date" };
  const ahead = daysBetween(now.date, draft.date);
  if (ahead < 0 || ahead >= shop.bookingWindowDays) return { ok: false, error: "date" };
  if (draft.barberId !== ANY && !findBarber(draft.barberId)) return { ok: false, error: "taken" };

  const barberId = confirmSlot({
    date: draft.date,
    time: draft.time,
    serviceId: service.id,
    minutes: totals.minutes,
    barberId: draft.barberId,
    bookings: existing,
    // Walk-ins start right now, so the online lead time doesn't apply to them.
    now: source === "walkin" ? { ...now, minutes: now.minutes - shop.leadTimeMin } : now,
  });
  if (!barberId) return { ok: false, error: "taken" };

  const random = options.random ?? Math.random;
  const taken = new Set(existing.map((b) => b.code));
  let code = makeCode(random);
  for (let i = 0; taken.has(code) && i < 20; i++) code = makeCode(random);

  return {
    ok: true,
    booking: {
      code,
      serviceId: service.id,
      addOns: validAddOns,
      barberId,
      date: draft.date,
      start: draft.time,
      minutes: totals.minutes,
      price: totals.price,
      name,
      phone: phone ?? "",
      note: draft.note?.trim().slice(0, 200) || undefined,
      reminders: { ...draft.reminders },
      status: "confirmed",
      source,
      createdAt: options.createdAt ?? new Date().toISOString(),
    },
  };
}

/** Guests can change or cancel until shortly before the appointment. */
export function canChange(booking: Booking, now: LocalNow): boolean {
  return booking.status === "confirmed" && minutesUntil(now, booking.date, booking.start) >= shop.changeCutoffMin;
}

/** Moves a booking to a new slot, keeping its code. */
export function reschedule(
  booking: Booking,
  target: { date: string; time: string; barberId: string },
  existing: Booking[],
  now: LocalNow,
): { ok: true; booking: Booking } | { ok: false; error: BookingError } {
  if (!canChange(booking, now)) return { ok: false, error: "date" };
  const ahead = daysBetween(now.date, target.date);
  if (ahead < 0 || ahead >= shop.bookingWindowDays) return { ok: false, error: "date" };
  const barberId = confirmSlot({
    date: target.date,
    time: target.time,
    serviceId: booking.serviceId,
    minutes: booking.minutes,
    barberId: target.barberId,
    bookings: existing,
    now,
    ignoreCode: booking.code,
  });
  if (!barberId) return { ok: false, error: "taken" };
  return { ok: true, booking: { ...booking, date: target.date, start: target.time, barberId } };
}
