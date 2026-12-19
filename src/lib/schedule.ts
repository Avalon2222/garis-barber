import { barbers, findBarber } from "../data/barbers.ts";
import type { Barber } from "../data/barbers.ts";
import { findAddOn, findService } from "../data/services.ts";
import { shop } from "../data/shop.ts";
import { addDays, dayOfWeek, fromMinutes, toMinutes } from "./time.ts";
import type { LocalNow } from "./time.ts";
import type { Booking } from "./types.ts";

export const ANY = "any";

export type Slot = {
  time: string;
  /** Barbers who can take this slot, in the order the shop would assign them. */
  free: string[];
};

export type Period = "morning" | "afternoon" | "evening";

/** Total chair time and price for a service plus add-ons. */
export function quote(serviceId: string, addOnIds: string[] = []): { minutes: number; price: number } | null {
  const service = findService(serviceId);
  if (!service) return null;
  let minutes = service.minutes;
  let price = service.price;
  for (const id of new Set(addOnIds)) {
    const addOn = findAddOn(id);
    if (!addOn) return null;
    minutes += addOn.minutes;
    price += addOn.price;
  }
  return { minutes, price };
}

export function worksOn(barber: Barber, date: string): boolean {
  return !barber.daysOff.includes(dayOfWeek(date));
}

export function canDo(barber: Barber, serviceId: string): boolean {
  return barber.skills.includes(serviceId);
}

/** Barbers who take this service, in display order. */
export function barbersFor(serviceId: string): Barber[] {
  return barbers.filter((barber) => canDo(barber, serviceId));
}

/** True when [start, end) overlaps a booking, a break or falls outside the barber's shift. */
function blocked(barber: Barber, date: string, start: number, end: number, bookings: Booking[], ignoreCode?: string): boolean {
  if (start < toMinutes(barber.shift.start) || end > toMinutes(barber.shift.end)) return true;
  if (start < toMinutes(shop.open) || end > toMinutes(shop.close)) return true;
  if (dayOfWeek(date) === 5) {
    const breakStart = toMinutes(shop.fridayBreak.start);
    const breakEnd = toMinutes(shop.fridayBreak.end);
    if (start < breakEnd && end > breakStart) return true;
  }
  return bookings.some((booking) => {
    if (booking.code === ignoreCode || booking.status === "cancelled") return false;
    if (booking.barberId !== barber.id || booking.date !== date) return false;
    const bStart = toMinutes(booking.start);
    return start < bStart + booking.minutes && end > bStart;
  });
}

/** Booked minutes for a barber on a date, used to spread "any barber" bookings fairly. */
export function load(barberId: string, date: string, bookings: Booking[]): number {
  return bookings
    .filter((booking) => booking.barberId === barberId && booking.date === date && booking.status !== "cancelled")
    .reduce((sum, booking) => sum + booking.minutes, 0);
}

export type SlotQuery = {
  date: string;
  serviceId: string;
  minutes: number;
  barberId: string;
  bookings: Booking[];
  now: LocalNow;
  /** When rescheduling, the booking being moved doesn't block itself. */
  ignoreCode?: string;
};

/**
 * Every start time on the grid for one day, with the barbers free for the whole
 * appointment. Slots in the past (or inside the lead time) come back with no one free.
 */
export function daySlots(query: SlotQuery): Slot[] {
  const { date, serviceId, minutes, barberId, bookings, now, ignoreCode } = query;
  const candidates = (barberId === ANY ? barbersFor(serviceId) : [findBarber(barberId)].filter((b): b is Barber => !!b && canDo(b, serviceId)))
    .filter((barber) => worksOn(barber, date));
  const earliest = date === now.date ? now.minutes + shop.leadTimeMin : date < now.date ? Infinity : -Infinity;
  const loads = new Map(candidates.map((barber) => [barber.id, load(barber.id, date, bookings)]));
  const order = [...candidates].sort((a, b) => loads.get(a.id)! - loads.get(b.id)!);

  const slots: Slot[] = [];
  const open = toMinutes(shop.open);
  const close = toMinutes(shop.close);
  for (let start = open; start + shop.slotStepMin <= close; start += shop.slotStepMin) {
    const end = start + minutes;
    const free = start < earliest || end > close ? [] : order.filter((barber) => !blocked(barber, date, start, end, bookings, ignoreCode)).map((b) => b.id);
    slots.push({ time: fromMinutes(start), free });
  }
  // Drop leading and trailing rows nobody could ever work (e.g. Raka starts at 12:00).
  const workable = (slot: Slot) => {
    const start = toMinutes(slot.time);
    return candidates.some((barber) => start >= toMinutes(barber.shift.start) && start + minutes <= toMinutes(barber.shift.end));
  };
  return slots.filter(workable);
}

export function freeCount(slots: Slot[]): number {
  return slots.filter((slot) => slot.free.length > 0).length;
}

export function periodOf(time: string): Period {
  const minutes = toMinutes(time);
  if (minutes < 12 * 60) return "morning";
  if (minutes < 17 * 60) return "afternoon";
  return "evening";
}

/** The days guests can pick from, today first. */
export function bookingDays(now: LocalNow): string[] {
  return Array.from({ length: shop.bookingWindowDays }, (_, i) => addDays(now.date, i));
}

export type Earliest = { date: string; time: string; barberId: string };

/** The first free slot from now on, within the booking window. */
export function earliestSlot(query: Omit<SlotQuery, "date">): Earliest | null {
  for (const date of bookingDays(query.now)) {
    const slot = daySlots({ ...query, date }).find((s) => s.free.length > 0);
    if (slot) return { date, time: slot.time, barberId: slot.free[0]! };
  }
  return null;
}

/** The next few free slots, across days, for the hero widget. */
export function nextSlots(query: Omit<SlotQuery, "date">, count: number): Earliest[] {
  const found: Earliest[] = [];
  for (const date of bookingDays(query.now)) {
    for (const slot of daySlots({ ...query, date })) {
      if (slot.free.length) found.push({ date, time: slot.time, barberId: slot.free[0]! });
      if (found.length >= count) return found;
    }
  }
  return found;
}

/** Checks a requested slot again right before booking. Returns the barber who gets it. */
export function confirmSlot(query: SlotQuery & { time: string }): string | null {
  const slot = daySlots(query).find((s) => s.time === query.time);
  return slot?.free[0] ?? null;
}
