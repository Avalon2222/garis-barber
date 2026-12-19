import assert from "node:assert/strict";
import { test } from "node:test";
import { barbers } from "../src/data/barbers.ts";
import { addOns, services } from "../src/data/services.ts";
import { shop } from "../src/data/shop.ts";
import { ANY, barbersFor, bookingDays, daySlots, earliestSlot, nextSlots, periodOf, quote } from "../src/lib/schedule.ts";
import { localNow, toMinutes } from "../src/lib/time.ts";
import type { Booking } from "../src/lib/types.ts";

// Saturday 26 December 2026, 08:00 WIB: before opening.
const morning = localNow(new Date("2026-12-26T01:00:00Z"));

function booking(partial: Partial<Booking>): Booking {
  return {
    code: "GRS-TEST",
    serviceId: "signature",
    addOns: [],
    barberId: "bima",
    date: "2026-12-26",
    start: "10:00",
    minutes: 45,
    price: 85_000,
    name: "Tamu",
    phone: "6281255501234",
    reminders: { dayBefore: true, twoHours: true },
    status: "confirmed",
    source: "online",
    createdAt: "2026-12-20T03:00:00.000Z",
    ...partial,
  };
}

test("every service has a barber, a quarter-hour duration and a price", () => {
  for (const service of services) {
    assert.ok(barbersFor(service.id).length > 0, service.id);
    assert.equal(service.minutes % 15, 0, service.id);
    assert.ok(service.price > 0);
  }
  for (const addOn of addOns) assert.equal(addOn.minutes % 15, 0, addOn.id);
});

test("every barber has at least one day off and works inside opening hours", () => {
  for (const barber of barbers) {
    assert.ok(barber.daysOff.length >= 1);
    assert.ok(toMinutes(barber.shift.start) >= toMinutes(shop.open));
    assert.ok(toMinutes(barber.shift.end) <= toMinutes(shop.close));
  }
});

test("quote adds add-ons once and rejects unknown ids", () => {
  assert.deepEqual(quote("signature"), { minutes: 45, price: 85_000 });
  assert.deepEqual(quote("signature", ["wash", "wash", "massage"]), { minutes: 75, price: 135_000 });
  assert.equal(quote("nope"), null);
  assert.equal(quote("signature", ["nope"]), null);
});

test("an empty day offers every grid slot that fits before closing", () => {
  const slots = daySlots({ date: "2026-12-26", serviceId: "signature", minutes: 45, barberId: "bima", bookings: [], now: morning });
  assert.equal(slots[0]!.time, "10:00");
  // 45 minutes must end by 21:00, so the last start on a 30-minute grid is 20:00.
  assert.equal(slots.at(-1)!.time, "20:00");
  assert.ok(slots.every((s) => s.free.includes("bima")));
});

test("an existing booking blocks every overlapping start", () => {
  const taken = [booking({ start: "14:00", minutes: 60 })];
  const slots = daySlots({ date: "2026-12-26", serviceId: "signature", minutes: 45, barberId: "bima", bookings: taken, now: morning });
  const free = (time: string) => slots.find((s) => s.time === time)!.free.length > 0;
  assert.equal(free("13:00"), true); // 13:00-13:45 ends before 14:00
  assert.equal(free("13:30"), false); // 13:30-14:15 overlaps
  assert.equal(free("14:00"), false);
  assert.equal(free("14:30"), false);
  assert.equal(free("15:00"), true);
});

test("cancelled bookings and other barbers don't block", () => {
  const taken = [booking({ start: "14:00", status: "cancelled" }), booking({ code: "GRS-2222", start: "14:00", barberId: "raka" })];
  const slots = daySlots({ date: "2026-12-26", serviceId: "signature", minutes: 45, barberId: "bima", bookings: taken, now: morning });
  assert.ok(slots.find((s) => s.time === "14:00")!.free.includes("bima"));
});

test("day off returns no slots, and barbers only offer services they do", () => {
  // Bima is off on Tuesdays.
  assert.equal(daySlots({ date: "2026-12-29", serviceId: "signature", minutes: 45, barberId: "bima", bookings: [], now: morning }).length, 0);
  // Bima doesn't do colour.
  assert.equal(daySlots({ date: "2026-12-26", serviceId: "colour", minutes: 90, barberId: "bima", bookings: [], now: morning }).length, 0);
});

test("shift limits: Raka starts at noon, Sekar finishes at six", () => {
  const raka = daySlots({ date: "2026-12-26", serviceId: "scissor", minutes: 45, barberId: "raka", bookings: [], now: morning });
  assert.equal(raka[0]!.time, "12:00");
  const sekar = daySlots({ date: "2026-12-26", serviceId: "perm", minutes: 120, barberId: "sekar", bookings: [], now: morning });
  assert.equal(sekar.at(-1)!.time, "16:00");
});

test("Friday prayer break blocks overlapping appointments", () => {
  const friday = "2027-01-01";
  const slots = daySlots({ date: friday, serviceId: "signature", minutes: 45, barberId: "bima", bookings: [], now: morning });
  const free = (time: string) => slots.find((s) => s.time === time)!.free.length > 0;
  assert.equal(free("10:30"), true); // ends 11:15
  assert.equal(free("11:00"), false); // ends 11:45, inside the break
  assert.equal(free("12:30"), false);
  assert.equal(free("13:00"), true);
});

test("today: slots inside the lead time are not offered", () => {
  // Saturday 26 Dec 2026, 14:10 WIB.
  const now = localNow(new Date("2026-12-26T07:10:00Z"));
  const slots = daySlots({ date: now.date, serviceId: "signature", minutes: 45, barberId: "bima", bookings: [], now });
  const free = (time: string) => slots.find((s) => s.time === time)!.free.length > 0;
  assert.equal(free("14:30"), false); // only 20 minutes away
  assert.equal(free("15:00"), true);
  assert.equal(free("10:00"), false);
});

test("'any barber' lists everyone free and prefers the least busy barber", () => {
  const busyBima = [booking({ start: "16:00", minutes: 120 }), booking({ code: "GRS-3333", start: "18:00", minutes: 60 })];
  const slots = daySlots({ date: "2026-12-26", serviceId: "signature", minutes: 45, barberId: ANY, bookings: busyBima, now: morning });
  const ten = slots.find((s) => s.time === "10:00")!;
  assert.ok(ten.free.includes("bima"));
  assert.notEqual(ten.free[0], "bima");
  // Raka can't do 10:00 but his column exists from 12:00.
  assert.ok(!ten.free.includes("raka"));
});

test("earliest slot skips full days and past times", () => {
  const now = localNow(new Date("2026-12-26T13:50:00Z")); // 20:50, closing soon
  const first = earliestSlot({ serviceId: "signature", minutes: 45, barberId: ANY, bookings: [], now });
  assert.ok(first);
  assert.equal(first.date, "2026-12-27");
  assert.equal(first.time, "10:00");
  const three = nextSlots({ serviceId: "signature", minutes: 45, barberId: ANY, bookings: [], now }, 3);
  assert.deepEqual(three.map((s) => s.time), ["10:00", "10:30", "11:00"]);
});

test("booking window is 14 days starting today", () => {
  const days = bookingDays(morning);
  assert.equal(days.length, shop.bookingWindowDays);
  assert.equal(days[0], "2026-12-26");
  assert.equal(days.at(-1), "2027-01-08");
});

test("periods split the day", () => {
  assert.equal(periodOf("11:30"), "morning");
  assert.equal(periodOf("12:00"), "afternoon");
  assert.equal(periodOf("17:00"), "evening");
});
