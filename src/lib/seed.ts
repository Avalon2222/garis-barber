import { barbers } from "../data/barbers.ts";
import { addOns, findService } from "../data/services.ts";
import { shop } from "../data/shop.ts";
import { hash, makeCode, rng } from "./random.ts";
import { worksOn } from "./schedule.ts";
import { addDays, dayOfWeek, fromMinutes, toMinutes } from "./time.ts";
import type { LocalNow } from "./time.ts";
import type { Booking } from "./types.ts";

/** Fictional regulars. */
const NAMES = [
  "Arif S.", "Bayu P.", "Reza M.", "Fajar N.", "Galih W.", "Yusuf A.", "Hendra K.", "Rizky F.", "Adit R.", "Kevin T.",
  "Andre L.", "Taufik H.", "Bagus D.", "Ilham Z.", "Jonathan S.", "Daniel P.", "Farhan A.", "Gilang R.", "Nanda P.", "Wahyu S.",
  "Rafi A.", "Satria B.", "Teguh W.", "Yoga P.", "Aldo M.", "Bram H.", "Dio F.", "Evan K.", "Fikri N.", "Hafiz R.",
  "Nadia K.", "Tasya P.", "Laras D.", "Putri A.",
];
const KIDS = ["Kenzo (anak)", "Arka (anak)", "Bima Jr. (anak)", "Raffa (anak)"];

/** How full the shop is by weekday, 0 = Sunday. Weekends and Friday evenings are busiest. */
const BUSY_BY_DAY = [0.6, 0.38, 0.4, 0.42, 0.45, 0.55, 0.66];

function hourFactor(minutes: number): number {
  if (minutes < 12 * 60) return 0.75;
  if (minutes < 16 * 60) return 0.85;
  if (minutes < 18 * 60) return 1.05;
  return 1.15;
}

/**
 * The bookings other guests already made for a date. Deterministic, so every visitor
 * sees the same full and free slots. Statuses follow the real clock: past appointments
 * are done (a few are no-shows), the rest are confirmed.
 */
export function seedBookings(date: string, now: LocalNow): Booking[] {
  const dow = dayOfWeek(date);
  const result: Booking[] = [];
  for (const barber of barbers) {
    if (!worksOn(barber, date)) continue;
    const random = rng(hash(`${date}:${barber.id}`));
    let cursor = toMinutes(barber.shift.start);
    const end = toMinutes(barber.shift.end);
    while (cursor < end) {
      if (dow === 5 && cursor >= toMinutes(shop.fridayBreak.start) && cursor < toMinutes(shop.fridayBreak.end)) {
        cursor = toMinutes(shop.fridayBreak.end);
        continue;
      }
      if (random() > BUSY_BY_DAY[dow]! * hourFactor(cursor)) {
        cursor += 30;
        continue;
      }
      const serviceId = barber.skills[Math.floor(random() * barber.skills.length)]!;
      const service = findService(serviceId)!;
      const addOn = random() < 0.18 ? addOns[Math.floor(random() * addOns.length)] : undefined;
      const minutes = service.minutes + (addOn?.minutes ?? 0);
      const finish = cursor + minutes;
      const crossesBreak = dow === 5 && cursor < toMinutes(shop.fridayBreak.end) && finish > toMinutes(shop.fridayBreak.start);
      if (finish > end || crossesBreak) {
        cursor += 30;
        continue;
      }
      const names = serviceId === "kids" ? KIDS : NAMES;
      const name = names[Math.floor(random() * names.length)]!;
      const startTime = fromMinutes(cursor);
      const past = date < now.date || (date === now.date && finish <= now.minutes);
      // Draw every roll whatever the clock says, so the schedule never shifts as time passes.
      const rolls = { noShow: random(), walkIn: random(), dayBefore: random(), twoHours: random() };
      const noShow = past && rolls.noShow < 0.05;
      // Walk-ins only show up for appointments that have already happened.
      const walkIn = past && rolls.walkIn < 0.1;
      result.push({
        code: makeCode(random),
        serviceId,
        addOns: addOn ? [addOn.id] : [],
        barberId: barber.id,
        date,
        start: startTime,
        minutes,
        price: service.price + (addOn?.price ?? 0),
        name,
        phone: `628125550${String(Math.floor(random() * 10_000)).padStart(4, "0")}`,
        reminders: walkIn ? { dayBefore: false, twoHours: false } : { dayBefore: rolls.dayBefore < 0.85, twoHours: rolls.twoHours < 0.7 },
        status: past ? (noShow ? "noshow" : "done") : "confirmed",
        source: walkIn ? "walkin" : "seed",
        createdAt: `${addDays(date, -1 - Math.floor(random() * 5))}T0${3 + Math.floor(random() * 6)}:${String(Math.floor(random() * 60)).padStart(2, "0")}:00.000Z`,
      });
      // Barbers round up to the next quarter hour between guests.
      cursor = Math.ceil(finish / 15) * 15;
    }
  }
  return result.sort((a, b) => a.start.localeCompare(b.start));
}
