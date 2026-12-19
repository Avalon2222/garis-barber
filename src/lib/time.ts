import { shop } from "../data/shop.ts";
import type { Lang } from "./types.ts";

/** The shop's clock. All dates and times in this app are shop-local (WIB) strings. */
export type LocalNow = { date: string; time: string; minutes: number; dow: number };

const pad = (value: number) => String(value).padStart(2, "0");

export function localNow(now: Date = new Date()): LocalNow {
  const shifted = new Date(now.getTime() + shop.utcOffsetHours * 3_600_000);
  const minutes = shifted.getUTCHours() * 60 + shifted.getUTCMinutes();
  return {
    date: `${shifted.getUTCFullYear()}-${pad(shifted.getUTCMonth() + 1)}-${pad(shifted.getUTCDate())}`,
    time: fromMinutes(minutes),
    minutes,
    dow: shifted.getUTCDay(),
  };
}

export function isDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export function isTime(value: unknown): value is string {
  return typeof value === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

export function toMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h! * 60 + m!;
}

export function fromMinutes(minutes: number): string {
  return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
}

export function addDays(date: string, days: number): string {
  const parsed = new Date(`${date}T00:00:00Z`);
  parsed.setUTCDate(parsed.getUTCDate() + days);
  return parsed.toISOString().slice(0, 10);
}

export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

export function dayOfWeek(date: string): number {
  return new Date(`${date}T00:00:00Z`).getUTCDay();
}

/** Minutes from `now` until a shop-local date and time (negative when it has passed). */
export function minutesUntil(now: LocalNow, date: string, time: string): number {
  return daysBetween(now.date, date) * 1440 + toMinutes(time) - now.minutes;
}

/** A shop-local date and time as a real instant. */
export function toInstant(date: string, time: string): Date {
  return new Date(Date.parse(`${date}T${time}:00Z`) - shop.utcOffsetHours * 3_600_000);
}

export const dayNames: Record<Lang, string[]> = {
  id: ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"],
  en: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
};

export const dayShort: Record<Lang, string[]> = {
  id: ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"],
  en: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
};

export const monthNames: Record<Lang, string[]> = {
  id: ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"],
  en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
};

export const monthShort: Record<Lang, string[]> = {
  id: ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"],
  en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
};

/** "14.30" in Indonesian, "2:30 pm" in English. */
export function formatTime(time: string, lang: Lang): string {
  const minutes = toMinutes(time);
  if (lang === "id") return `${pad(Math.floor(minutes / 60))}.${pad(minutes % 60)}`;
  const h = Math.floor(minutes / 60);
  const suffix = h >= 12 ? "pm" : "am";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${pad(minutes % 60)} ${suffix}`;
}

/** "Sabtu, 26 Desember" / "Saturday, 26 December". */
export function formatDate(date: string, lang: Lang, withYear = false): string {
  const [y, m, d] = date.split("-").map(Number);
  const day = dayNames[lang][dayOfWeek(date)];
  const year = withYear ? ` ${y}` : "";
  return lang === "id" ? `${day}, ${d} ${monthNames.id[m! - 1]}${year}` : `${day}, ${d} ${monthNames.en[m! - 1]}${year}`;
}

/** "Hari ini", "Besok", or the formatted date. */
export function relativeDate(date: string, today: string, lang: Lang): string {
  const diff = daysBetween(today, date);
  if (diff === 0) return lang === "id" ? "Hari ini" : "Today";
  if (diff === 1) return lang === "id" ? "Besok" : "Tomorrow";
  if (diff === -1) return lang === "id" ? "Kemarin" : "Yesterday";
  return formatDate(date, lang);
}

/** "Sab, 26 Des" / "Sat, 26 Dec". */
export function shortDate(date: string, lang: Lang): string {
  const [, m, d] = date.split("-").map(Number);
  return `${dayShort[lang][dayOfWeek(date)]}, ${d} ${monthShort[lang][m! - 1]}`;
}

/** Lower-case "hari ini" / "besok" for running text, otherwise the short date. */
export function whenLabel(date: string, today: string, lang: Lang): string {
  const diff = daysBetween(today, date);
  if (diff === 0) return lang === "id" ? "hari ini" : "today";
  if (diff === 1) return lang === "id" ? "besok" : "tomorrow";
  return shortDate(date, lang);
}
