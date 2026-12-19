import { barbers } from "../data/barbers.ts";
import { shop } from "../data/shop.ts";
import { worksOn } from "./schedule.ts";
import { dayOfWeek, toMinutes } from "./time.ts";
import type { Booking } from "./types.ts";

/** Chair minutes available on a date across all barbers working, minus the Friday break. */
export function capacity(date: string): number {
  let total = 0;
  for (const barber of barbers) {
    if (!worksOn(barber, date)) continue;
    let minutes = toMinutes(barber.shift.end) - toMinutes(barber.shift.start);
    if (dayOfWeek(date) === 5) {
      const overlap =
        Math.min(toMinutes(barber.shift.end), toMinutes(shop.fridayBreak.end)) -
        Math.max(toMinutes(barber.shift.start), toMinutes(shop.fridayBreak.start));
      minutes -= Math.max(0, overlap);
    }
    total += minutes;
  }
  return total;
}

export type DayStats = {
  bookings: number;
  done: number;
  noShows: number;
  upcoming: number;
  /** 0..1 share of chair time that is booked. */
  occupancy: number;
  /** Revenue from done plus still-confirmed bookings. */
  revenue: number;
  online: number;
};

export function dayStats(date: string, bookings: Booking[]): DayStats {
  const live = bookings.filter((b) => b.date === date && b.status !== "cancelled");
  const booked = live.filter((b) => b.status !== "noshow").reduce((sum, b) => sum + b.minutes, 0);
  const cap = capacity(date);
  return {
    bookings: live.length,
    done: live.filter((b) => b.status === "done").length,
    noShows: live.filter((b) => b.status === "noshow").length,
    upcoming: live.filter((b) => b.status === "confirmed").length,
    occupancy: cap ? Math.min(1, booked / cap) : 0,
    revenue: live.filter((b) => b.status !== "noshow").reduce((sum, b) => sum + b.price, 0),
    online: live.filter((b) => b.source !== "walkin").length,
  };
}
