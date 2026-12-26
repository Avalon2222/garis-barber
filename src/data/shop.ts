import type { Text } from "../lib/types.ts";

/**
 * Garis Barber Co. is a fictional barbershop. Every name, address, number and
 * price in this folder is made up for a concept project.
 */
export const shop = {
  name: "Garis Barber Co.",
  short: "Garis",
  area: "Kemang",
  city: "Jakarta Selatan",
  address: "Jl. Bangka Raya No. 27, Kemang, Jakarta Selatan",
  /** A placeholder, shown for the look only. Indonesia has no range reserved for made-up numbers, so the digits are zeros and reach nobody. */
  phoneDisplay: "0812-0000-0000",
  utcOffsetHours: 7,
  timezoneLabel: "WIB",
  /** Opening hours, the same every day. */
  open: "10:00",
  close: "21:00",
  /** Friday prayer break: no appointments overlap it. */
  fridayBreak: { start: "11:30", end: "13:00" },
  /** Start times are offered on this grid. */
  slotStepMin: 30,
  /** A slot must start at least this long after "now". */
  leadTimeMin: 30,
  /** How many days ahead guests can book, today included. */
  bookingWindowDays: 14,
  /** Day-before reminder goes out at this time. */
  dayBeforeReminderAt: "19:00",
  /** Guests can reschedule or cancel up to this long before the appointment. */
  changeCutoffMin: 120,
  agencyUrl: "https://adfastones.com/?ref=garis-barber",
} as const;

export const policies: { title: Text; body: Text }[] = [
  {
    title: { id: "Datang 5 menit lebih awal", en: "Arrive 5 minutes early" },
    body: {
      id: "Kursi disiapkan tepat di jam booking. Telat lebih dari 15 menit, slot bisa kami berikan ke tamu berikutnya.",
      en: "Your chair is ready right on time. More than 15 minutes late and we may give the slot to the next guest.",
    },
  },
  {
    title: { id: "Ganti jadwal gratis", en: "Free rescheduling" },
    body: {
      id: "Ubah atau batalkan sendiri sampai 2 jam sebelum jadwal, tanpa perlu chat admin.",
      en: "Change or cancel on your own up to 2 hours before, no need to message us.",
    },
  },
  {
    title: { id: "Bayar setelah selesai", en: "Pay when you're done" },
    body: {
      id: "Tunai, QRIS, atau kartu debit di kasir. Tidak ada DP untuk booking online.",
      en: "Cash, QRIS or debit card at the counter. No deposit for online bookings.",
    },
  },
];
