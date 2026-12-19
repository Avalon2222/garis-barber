import assert from "node:assert/strict";
import { test } from "node:test";
import { canChange, createBooking, reschedule } from "../src/lib/bookings.ts";
import type { Draft } from "../src/lib/bookings.ts";
import { isCode, normalizeCode, rng } from "../src/lib/random.ts";
import { ANY } from "../src/lib/schedule.ts";
import { seedBookings } from "../src/lib/seed.ts";
import { capacity, dayStats } from "../src/lib/stats.ts";
import { addDays, localNow } from "../src/lib/time.ts";

const now = localNow(new Date("2026-12-26T01:00:00Z")); // Sat 08:00 WIB

const draft: Draft = {
  serviceId: "skin-fade",
  addOns: ["wash"],
  barberId: "bima",
  date: "2026-12-27",
  time: "15:00",
  name: "  Adi   Pratama ",
  phone: "0812 5550 1234",
  reminders: { dayBefore: true, twoHours: false },
};

test("a valid draft becomes a confirmed booking with totals from the menu", () => {
  const result = createBooking(draft, [], now, { random: rng(1), createdAt: "2026-12-26T01:00:00.000Z" });
  assert.ok(result.ok);
  const b = result.booking;
  assert.ok(isCode(b.code));
  assert.equal(b.name, "Adi Pratama");
  assert.equal(b.phone, "6281255501234");
  assert.equal(b.minutes, 75);
  assert.equal(b.price, 120_000);
  assert.equal(b.status, "confirmed");
  assert.equal(b.barberId, "bima");
});

test("validation errors", () => {
  assert.deepEqual(createBooking({ ...draft, name: "A" }, [], now), { ok: false, error: "name" });
  assert.deepEqual(createBooking({ ...draft, phone: "12345" }, [], now), { ok: false, error: "phone" });
  assert.deepEqual(createBooking({ ...draft, serviceId: "x" }, [], now), { ok: false, error: "service" });
  assert.deepEqual(createBooking({ ...draft, date: addDays(now.date, 14) }, [], now), { ok: false, error: "date" });
  assert.deepEqual(createBooking({ ...draft, date: "2026-12-25" }, [], now), { ok: false, error: "date" });
  assert.deepEqual(createBooking({ ...draft, time: "25:00" }, [], now), { ok: false, error: "date" });
});

test("a slot can't be booked twice", () => {
  const first = createBooking(draft, [], now, { random: rng(2) });
  assert.ok(first.ok);
  assert.deepEqual(createBooking(draft, [first.booking], now, { random: rng(3) }), { ok: false, error: "taken" });
  // "Any barber" finds someone else for the same time.
  const any = createBooking({ ...draft, barberId: ANY }, [first.booking], now, { random: rng(4) });
  assert.ok(any.ok);
  assert.notEqual(any.booking.barberId, "bima");
});

test("walk-ins skip the phone requirement and the online lead time", () => {
  const at1405 = localNow(new Date("2026-12-26T07:05:00Z"));
  const walkIn = createBooking({ ...draft, date: at1405.date, time: "14:30", phone: "", barberId: ANY }, [], at1405, { source: "walkin", random: rng(5) });
  assert.ok(walkIn.ok);
  assert.equal(walkIn.booking.source, "walkin");
  const online = createBooking({ ...draft, date: at1405.date, time: "14:30", barberId: ANY }, [], at1405, { random: rng(6) });
  assert.deepEqual(online, { ok: false, error: "taken" });
});

test("reschedule keeps the code, frees the old slot and respects the cutoff", () => {
  const made = createBooking(draft, [], now, { random: rng(7) });
  assert.ok(made.ok);
  const moved = reschedule(made.booking, { date: "2026-12-27", time: "15:30", barberId: "bima" }, [made.booking], now);
  assert.ok(moved.ok, "overlapping its own old slot is fine");
  assert.equal(moved.booking.code, made.booking.code);
  assert.equal(moved.booking.start, "15:30");
  const late = localNow(new Date("2026-12-27T07:30:00Z")); // 14:30 on the day, 30 min before
  assert.equal(canChange(made.booking, late), false);
  assert.equal(canChange(made.booking, now), true);
  assert.equal(canChange({ ...made.booking, status: "cancelled" }, now), false);
});

test("booking codes: readable alphabet and forgiving input", () => {
  assert.equal(isCode("GRS-7K2Q"), true);
  assert.equal(isCode("GRS-7K0Q"), false);
  assert.equal(normalizeCode(" grs 7k2q "), "GRS-7K2Q");
  assert.equal(normalizeCode("7k2q"), "GRS-7K2Q");
});

test("seeded bookings are stable, never overlap and stay inside shifts", () => {
  const date = "2026-12-26";
  const a = seedBookings(date, now);
  const b = seedBookings(date, now);
  assert.deepEqual(a, b);
  assert.ok(a.length > 10, "a Saturday should be busy");
  const byBarber = new Map<string, typeof a>();
  for (const x of a) byBarber.set(x.barberId, [...(byBarber.get(x.barberId) ?? []), x]);
  for (const list of byBarber.values()) {
    const sorted = [...list].sort((p, q) => p.start.localeCompare(q.start));
    for (let i = 1; i < sorted.length; i++) {
      const prev = sorted[i - 1]!;
      const [h, m] = prev.start.split(":").map(Number);
      const prevEnd = h! * 60 + m! + prev.minutes;
      const [h2, m2] = sorted[i]!.start.split(":").map(Number);
      assert.ok(h2! * 60 + m2! >= prevEnd, `overlap at ${sorted[i]!.start}`);
    }
  }
  assert.ok(a.every((x) => x.status === "confirmed"), "before opening nothing is done yet");
});

test("seeded statuses follow the clock", () => {
  const evening = localNow(new Date("2026-12-26T12:00:00Z")); // 19:00
  const list = seedBookings("2026-12-26", evening);
  assert.ok(list.some((x) => x.status === "done"));
  assert.ok(list.filter((x) => x.start < "17:00").every((x) => x.status !== "confirmed" || x.start >= "18:00"));
});

test("stats: occupancy, revenue and no-shows", () => {
  assert.equal(capacity("2026-12-26"), (11 + 9 + 8 + 9) * 60);
  const made = createBooking(draft, [], now, { random: rng(9) });
  assert.ok(made.ok);
  const stats = dayStats("2026-12-27", [made.booking, { ...made.booking, code: "GRS-AAAA", status: "noshow" }]);
  assert.equal(stats.bookings, 2);
  assert.equal(stats.noShows, 1);
  assert.equal(stats.revenue, 120_000);
  assert.ok(stats.occupancy > 0 && stats.occupancy < 1);
});

test("seeded schedule doesn't shift as the clock moves", () => {
  const morning = localNow(new Date("2026-12-26T01:00:00Z"));
  const evening = localNow(new Date("2026-12-26T13:00:00Z"));
  const slotsOf = (list: ReturnType<typeof seedBookings>) => list.map((b) => `${b.barberId} ${b.start} ${b.minutes} ${b.code}`);
  assert.deepEqual(slotsOf(seedBookings("2026-12-26", morning)), slotsOf(seedBookings("2026-12-26", evening)));
});
