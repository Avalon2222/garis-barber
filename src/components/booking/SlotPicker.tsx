"use client";

import { useEffect, useMemo, useRef } from "react";
import { findBarber } from "@/data/barbers";
import { bookingDays, daySlots, freeCount, periodOf } from "@/lib/schedule";
import type { Period, Slot } from "@/lib/schedule";
import { daysBetween, dayShort, formatTime, monthShort } from "@/lib/time";
import type { LocalNow } from "@/lib/time";
import type { Booking, Text } from "@/lib/types";
import { useLang } from "../LangProvider";

const PERIODS: { id: Period; label: Text }[] = [
  { id: "morning", label: { id: "Pagi", en: "Morning" } },
  { id: "afternoon", label: { id: "Siang & sore", en: "Afternoon" } },
  { id: "evening", label: { id: "Malam", en: "Evening" } },
];

type Props = {
  serviceId: string;
  minutes: number;
  barberId: string;
  bookings: Booking[];
  now: LocalNow;
  date: string | null;
  time: string | null;
  ignoreCode?: string;
  onDate: (date: string) => void;
  onTime: (time: string, barberId: string) => void;
};

/** Date strip plus time grid. Only shows times that are free for the whole service. */
export function SlotPicker({ serviceId, minutes, barberId, bookings, now, date, time, ignoreCode, onDate, onTime }: Props) {
  const { lang, t } = useLang();
  const stripRef = useRef<HTMLDivElement>(null);

  const days = useMemo(
    () =>
      bookingDays(now).map((day) => {
        const slots = daySlots({ date: day, serviceId, minutes, barberId, bookings, now, ignoreCode });
        return { date: day, slots, free: freeCount(slots), working: slots.length > 0 };
      }),
    [now, serviceId, minutes, barberId, bookings, ignoreCode],
  );

  const active = days.find((d) => d.date === date) ?? null;

  // Pick the first day with a free slot if nothing (or a full day) is selected.
  useEffect(() => {
    if (date && days.some((d) => d.date === date)) return;
    const first = days.find((d) => d.free > 0);
    if (first) onDate(first.date);
  }, [date, days, onDate]);

  useEffect(() => {
    const el = stripRef.current?.querySelector<HTMLElement>("[aria-pressed='true']");
    el?.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
  }, [date]);

  const grouped = (slots: Slot[]) => PERIODS.map((p) => ({ ...p, slots: slots.filter((s) => periodOf(s.time) === p.id) })).filter((g) => g.slots.length > 0);

  return (
    <div className="slot-picker">
      <div className="date-strip" ref={stripRef} role="group" aria-label={t({ id: "Tanggal", en: "Date" })}>
        {days.map((day) => {
          const [, m, d] = day.date.split("-").map(Number);
          const diff = daysBetween(now.date, day.date);
          const dow = new Date(`${day.date}T00:00:00Z`).getUTCDay();
          const label = diff === 0 ? t({ id: "Hari ini", en: "Today" }) : diff === 1 ? t({ id: "Besok", en: "Tmrw" }) : dayShort[lang][dow];
          return (
            <button
              key={day.date}
              type="button"
              className={`date-pill${day.free === 0 ? " is-full" : ""}`}
              aria-pressed={day.date === date}
              disabled={day.free === 0}
              onClick={() => onDate(day.date)}
            >
              <small>{label}</small>
              <strong>{d}</strong>
              <small>{monthShort[lang][m! - 1]}</small>
              <span className="date-avail">
                {!day.working ? t({ id: "Libur", en: "Off" }) : day.free === 0 ? t({ id: "Penuh", en: "Full" }) : `${day.free} ${t({ id: "slot", en: "open" })}`}
              </span>
            </button>
          );
        })}
      </div>

      {active && active.free === 0 && (
        <p className="empty-note">{t({ id: "Tidak ada jam kosong di hari ini. Coba tanggal lain.", en: "No open times this day. Try another date." })}</p>
      )}

      {active && active.free > 0 && (
        <div className="slot-groups">
          {grouped(active.slots).map((group) => (
            <div key={group.id} className="slot-group">
              <h4>
                {group.label[lang]}
                <span>
                  {group.slots.filter((s) => s.free.length).length}/{group.slots.length}
                </span>
              </h4>
              <div className="slot-grid" role="group" aria-label={group.label[lang]}>
                {group.slots.map((slot) => {
                  const free = slot.free.length > 0;
                  const selected = slot.time === time;
                  const who = selected && slot.free[0] ? findBarber(slot.free[0])?.name : null;
                  return (
                    <button
                      key={slot.time}
                      type="button"
                      className="slot"
                      aria-pressed={selected}
                      disabled={!free}
                      onClick={() => onTime(slot.time, slot.free[0]!)}
                      aria-label={`${formatTime(slot.time, lang)}${free ? "" : `, ${t({ id: "terisi", en: "taken" })}`}`}
                    >
                      {formatTime(slot.time, lang)}
                      {who && barberId === "any" && <small>{who}</small>}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
