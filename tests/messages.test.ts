import assert from "node:assert/strict";
import { test } from "node:test";
import { duration, displayPhone, maskPhone, normalizePhone, rupiah } from "../src/lib/format.ts";
import { bookingIcs } from "../src/lib/ics.ts";
import { reminderPlan, waLink } from "../src/lib/reminders.ts";
import { formatDate, formatTime, localNow } from "../src/lib/time.ts";
import type { Booking } from "../src/lib/types.ts";

const base: Booking = {
  code: "GRS-7K2Q",
  serviceId: "signature",
  addOns: [],
  barberId: "bima",
  date: "2026-12-27",
  start: "15:00",
  minutes: 45,
  price: 85_000,
  name: "Adi Pratama",
  phone: "6281255501234",
  reminders: { dayBefore: true, twoHours: true },
  status: "confirmed",
  source: "online",
  createdAt: "2026-12-26T01:00:00.000Z", // Sat 08:00 WIB
};
const origin = "https://garis-barber.vercel.app";

test("phone numbers: common inputs normalise to 62…", () => {
  assert.equal(normalizePhone("0812-5550-1234"), "6281255501234");
  assert.equal(normalizePhone("+62 812 5550 1234"), "6281255501234");
  assert.equal(normalizePhone("812 5550 1234"), "6281255501234");
  assert.equal(normalizePhone("021 555 0123"), null);
  assert.equal(normalizePhone("0812"), null);
  assert.equal(displayPhone("6281255501234"), "0812-5550-1234");
  assert.equal(maskPhone("6281255501234"), "0812-••••-1234");
});

test("formats: rupiah, durations, times and dates", () => {
  assert.equal(rupiah(135000), "Rp 135.000");
  assert.equal(duration(75, "id"), "1 jam 15 menit");
  assert.equal(duration(45, "en"), "45 min");
  assert.equal(formatTime("14:30", "id"), "14.30");
  assert.equal(formatTime("14:30", "en"), "2:30 pm");
  assert.equal(formatTime("12:00", "en"), "12:00 pm");
  assert.equal(formatDate("2026-12-27", "id"), "Minggu, 27 Desember");
  assert.equal(formatDate("2026-12-27", "en"), "Sunday, 27 December");
});

test("reminder plan: confirmation now, day-before at 19:00, then 2 hours before", () => {
  const now = localNow(new Date("2026-12-26T01:05:00Z"));
  const plan = reminderPlan(base, now, "id", origin);
  assert.deepEqual(
    plan.map((r) => [r.kind, r.date, r.time, r.state]),
    [
      ["confirmation", "2026-12-26", "08:00", "sent"],
      ["dayBefore", "2026-12-26", "19:00", "scheduled"],
      ["twoHours", "2026-12-27", "13:00", "scheduled"],
    ],
  );
  assert.match(plan[0]!.text, /GRS-7K2Q/);
  assert.match(plan[0]!.text, /Rp 85\.000/);
  assert.match(plan[0]!.text, /\/booking\/saya\?kode=GRS-7K2Q/);
  assert.match(plan[1]!.text, /besok/);
});

test("reminder plan: same-day booking skips the day-before message; opt-outs are skipped", () => {
  const sameDay = { ...base, date: "2026-12-26", start: "18:00", createdAt: "2026-12-26T05:00:00.000Z" }; // booked 12:00
  const now = localNow(new Date("2026-12-26T05:01:00Z"));
  const plan = reminderPlan(sameDay, now, "en", origin);
  assert.equal(plan[1]!.state, "skipped");
  assert.equal(plan[2]!.state, "scheduled");
  assert.match(plan[2]!.text, /in 2 hours/);
  const optOut = reminderPlan({ ...base, reminders: { dayBefore: false, twoHours: false } }, now, "id", origin);
  assert.deepEqual(optOut.map((r) => r.state), ["sent", "skipped", "skipped"]);
});

test("reminders already due show as sent; cancelled bookings stop pending ones", () => {
  const later = localNow(new Date("2026-12-26T13:00:00Z")); // Sat 20:00
  const plan = reminderPlan(base, later, "id", origin);
  assert.deepEqual(plan.map((r) => r.state), ["sent", "sent", "scheduled"]);
  const cancelled = reminderPlan({ ...base, status: "cancelled" }, later, "id", origin);
  assert.equal(cancelled[2]!.state, "skipped");
});

test("WhatsApp links never include a phone number", () => {
  const link = waLink("Halo & selamat");
  assert.equal(link, "https://wa.me/?text=Halo%20%26%20selamat");
});

test("calendar file has the right UTC times and an alarm", () => {
  const ics = bookingIcs(base, "id", origin, new Date("2026-12-26T01:00:00Z"));
  assert.match(ics, /DTSTART:20261227T080000Z/);
  assert.match(ics, /DTEND:20261227T084500Z/);
  assert.match(ics, /TRIGGER:-PT2H/);
  assert.match(ics, /LOCATION:Jl\. Bangka Raya No\. 27\\, Kemang\\, Jakarta Selatan/);
  assert.ok(ics.includes("\r\n"));
});
