import { findBarber } from "../data/barbers.ts";
import { findService } from "../data/services.ts";
import { shop } from "../data/shop.ts";
import { duration, firstName, rupiah } from "./format.ts";
import { addDays, formatDate, formatTime, localNow, minutesUntil, toMinutes, fromMinutes } from "./time.ts";
import type { LocalNow } from "./time.ts";
import type { Booking, Lang } from "./types.ts";

export type ReminderKind = "confirmation" | "dayBefore" | "twoHours";
export type ReminderState = "sent" | "scheduled" | "skipped";

export type Reminder = {
  kind: ReminderKind;
  /** Shop-local send time. */
  date: string;
  time: string;
  state: ReminderState;
  text: string;
};

/** The link guests get to view, move or cancel their booking. */
export function manageLink(origin: string, code: string): string {
  return `${origin.replace(/\/$/, "")}/booking/saya?kode=${code}`;
}

export function message(kind: ReminderKind, booking: Booking, lang: Lang, origin: string): string {
  const service = findService(booking.serviceId)?.name[lang] ?? booking.serviceId;
  const barber = findBarber(booking.barberId)?.name ?? booking.barberId;
  const name = firstName(booking.name);
  const date = formatDate(booking.date, lang);
  const time = `${formatTime(booking.start, lang)} ${shop.timezoneLabel}`;
  const link = manageLink(origin, booking.code);

  if (lang === "id") {
    if (kind === "confirmation") {
      return [
        `Halo ${name}, booking kamu di ${shop.name} sudah masuk ✂️`,
        "",
        `📅 ${date}`,
        `⏰ ${time} (${duration(booking.minutes, lang)})`,
        `💈 ${service} dengan ${barber}`,
        `💵 ${rupiah(booking.price)}, bayar di kasir`,
        `🔖 Kode: ${booking.code}`,
        "",
        `Ubah atau batalkan: ${link}`,
        "Sampai ketemu!",
      ].join("\n");
    }
    if (kind === "dayBefore") {
      return `Halo ${name}, pengingat untuk besok: ${service} dengan ${barber}, ${date} jam ${time}. Kalau berhalangan, ubah jadwal di ${link} supaya kursinya bisa dipakai tamu lain. Terima kasih!`;
    }
    return `Halo ${name}, 2 jam lagi giliran kamu di kursi ${barber} (jam ${time}). Alamat: ${shop.address}. Tunjukkan kode ${booking.code} di kasir. Sampai ketemu! ✂️`;
  }

  if (kind === "confirmation") {
    return [
      `Hi ${name}, your booking at ${shop.name} is in ✂️`,
      "",
      `📅 ${date}`,
      `⏰ ${time} (${duration(booking.minutes, lang)})`,
      `💈 ${service} with ${barber}`,
      `💵 ${rupiah(booking.price)}, pay at the counter`,
      `🔖 Code: ${booking.code}`,
      "",
      `Change or cancel: ${link}`,
      "See you soon!",
    ].join("\n");
  }
  if (kind === "dayBefore") {
    return `Hi ${name}, a reminder for tomorrow: ${service} with ${barber}, ${date} at ${time}. Can't make it? Reschedule at ${link} so someone else can take the chair. Thank you!`;
  }
  return `Hi ${name}, you're in ${barber}'s chair in 2 hours (${time}). Address: ${shop.address}. Show code ${booking.code} at the counter. See you! ✂️`;
}

/** createdAt (ISO) as a shop-local date and time. */
function createdLocal(booking: Booking): LocalNow {
  const parsed = new Date(booking.createdAt);
  return localNow(Number.isNaN(parsed.getTime()) ? new Date(0) : parsed);
}

/**
 * The WhatsApp messages a booking triggers: a confirmation right away, then the
 * reminders the guest opted into. A reminder whose send time had already passed when
 * the booking was made is skipped (no "see you tomorrow" for a same-day booking).
 */
export function reminderPlan(booking: Booking, now: LocalNow, lang: Lang, origin: string): Reminder[] {
  const created = createdLocal(booking);
  const plan: Reminder[] = [
    { kind: "confirmation", date: created.date, time: created.time, state: "sent", text: message("confirmation", booking, lang, origin) },
  ];
  const add = (kind: ReminderKind, enabled: boolean, date: string, time: string) => {
    const afterBooking = minutesUntil(created, date, time) > 0;
    const passed = minutesUntil(now, date, time) <= 0;
    let state: ReminderState = !enabled || !afterBooking ? "skipped" : passed ? "sent" : "scheduled";
    if (booking.status === "cancelled" && state === "scheduled") state = "skipped";
    plan.push({ kind, date, time, state, text: message(kind, booking, lang, origin) });
  };
  add("dayBefore", booking.reminders.dayBefore, addDays(booking.date, -1), shop.dayBeforeReminderAt);
  const twoHoursBefore = toMinutes(booking.start) - 120;
  const twoHoursDate = twoHoursBefore < 0 ? addDays(booking.date, -1) : booking.date;
  add("twoHours", booking.reminders.twoHours, twoHoursDate, fromMinutes((twoHoursBefore + 1440) % 1440));
  return plan;
}

/**
 * A WhatsApp share link. The demo never fills in a number, so WhatsApp asks who to
 * send it to instead of messaging a real person.
 */
export function waLink(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
