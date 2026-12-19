import { findBarber } from "../data/barbers.ts";
import { findService } from "../data/services.ts";
import { shop } from "../data/shop.ts";
import { manageLink } from "./reminders.ts";
import { toInstant } from "./time.ts";
import type { Booking, Lang } from "./types.ts";

const stamp = (date: Date) => date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

/** iCalendar text escaping (RFC 5545 §3.3.11). */
function escape(text: string): string {
  return text.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/[,;]/g, (match) => `\\${match}`);
}

/** A calendar file with the appointment and a 2-hour alarm. */
export function bookingIcs(booking: Booking, lang: Lang, origin: string, now: Date = new Date()): string {
  const service = findService(booking.serviceId)?.name[lang] ?? booking.serviceId;
  const barber = findBarber(booking.barberId)?.name ?? booking.barberId;
  const start = toInstant(booking.date, booking.start);
  const end = new Date(start.getTime() + booking.minutes * 60_000);
  const summary = lang === "id" ? `${service} dengan ${barber} · ${shop.name}` : `${service} with ${barber} · ${shop.name}`;
  const description = `${lang === "id" ? "Kode booking" : "Booking code"}: ${booking.code}\n${manageLink(origin, booking.code)}`;
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Garis Barber Co.//Booking//ID",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${booking.code}@garis-barber`,
    `DTSTAMP:${stamp(now)}`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(end)}`,
    `SUMMARY:${escape(summary)}`,
    `LOCATION:${escape(shop.address)}`,
    `DESCRIPTION:${escape(description)}`,
    "BEGIN:VALARM",
    "TRIGGER:-PT2H",
    "ACTION:DISPLAY",
    `DESCRIPTION:${escape(summary)}`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}
