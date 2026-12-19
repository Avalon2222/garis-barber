import type { Lang } from "./types.ts";

/** "Rp 85.000" in both languages: rupiah is always written the Indonesian way on this site. */
export function rupiah(value: number): string {
  return `Rp ${Math.round(value).toLocaleString("id-ID")}`;
}

/** "45 menit" / "45 min", "1 jam 15 menit" / "1 h 15 min". */
export function duration(minutes: number, lang: Lang): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (lang === "id") return [h ? `${h} jam` : "", m ? `${m} menit` : ""].filter(Boolean).join(" ");
  return [h ? `${h} h` : "", m ? `${m} min` : ""].filter(Boolean).join(" ");
}

/**
 * Turns what people actually type ("0812 5550 1234", "+62 812-5550-1234", "812…")
 * into 62812…, or null when it can't be an Indonesian mobile number.
 */
export function normalizePhone(input: string): string | null {
  let digits = input.replace(/[^\d+]/g, "");
  if (digits.startsWith("+")) digits = digits.slice(1);
  if (digits.includes("+")) return null;
  if (digits.startsWith("62")) digits = digits.slice(2);
  else if (digits.startsWith("0")) digits = digits.slice(1);
  if (!/^8\d{8,11}$/.test(digits)) return null;
  return `62${digits}`;
}

/** 6281255501234 → "0812-5550-1234". */
export function displayPhone(phone: string): string {
  if (!/^62\d+$/.test(phone)) return phone;
  const local = `0${phone.slice(2)}`;
  return local.replace(/^(\d{4})(\d{4})(\d+)$/, "$1-$2-$3");
}

/** Shows only the last 4 digits: "0812-••••-1234". */
export function maskPhone(phone: string): string {
  const shown = displayPhone(phone);
  return shown.replace(/^(\d{4})-(\d{4})-/, "$1-••••-");
}

/** Name cleanup: trims, collapses spaces, caps length. */
export function cleanName(input: string): string {
  return input.replace(/\s+/g, " ").trim().slice(0, 40);
}

export function firstName(name: string): string {
  return cleanName(name).split(" ")[0] ?? name;
}
