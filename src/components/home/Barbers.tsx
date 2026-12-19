"use client";

import Link from "next/link";
import { useMemo } from "react";
import { barbers } from "@/data/barbers";
import { findService } from "@/data/services";
import { bookingHref } from "@/lib/links";
import { bookingDays, earliestSlot } from "@/lib/schedule";
import { bookingsFor, useStore } from "@/lib/store";
import { dayNames, dayShort, formatTime, whenLabel } from "@/lib/time";
import { Avatar } from "../Avatar";
import { useLang } from "../LangProvider";
import { useNow } from "../useNow";

export function Barbers() {
  const { lang, t } = useLang();
  const now = useNow();
  const store = useStore();

  const next = useMemo(() => {
    if (!now) return null;
    const bookings = bookingsFor(store, bookingDays(now), now);
    return Object.fromEntries(
      barbers.map((barber) => [barber.id, earliestSlot({ serviceId: "signature", minutes: 45, barberId: barber.id, bookings, now })]),
    );
  }, [now, store]);

  return (
    <section id="barber" className="section section-ink">
      <div className="wrap">
        <header className="section-head">
          <p className="section-num">02</p>
          <div>
            <h2 className="section-title">{t({ id: "Pilih barbermu", en: "Pick your barber" })}</h2>
            <p className="section-lede">
              {t({
                id: "Sudah punya langganan? Booking langsung ke kursinya. Belum? Pilih “siapa saja” dan kami carikan jam paling cepat.",
                en: "Got a regular? Book their chair directly. New here? Pick “anyone” and we'll find the earliest time.",
              })}
            </p>
          </div>
        </header>
        <ul className="barber-grid">
          {barbers.map((barber) => {
            const slot = next?.[barber.id];
            return (
              <li key={barber.id} className="barber-card">
                <div className="barber-top">
                  <Avatar barber={barber} size={64} />
                  <div>
                    <h3>{barber.name}</h3>
                    <p className="barber-role">{barber.role[lang]}</p>
                  </div>
                </div>
                <p className="barber-bio">{barber.bio[lang]}</p>
                <ul className="tag-row" aria-label={t({ id: "Layanan", en: "Services" })}>
                  {barber.skills.slice(0, 4).map((id) => (
                    <li key={id} className="tag">
                      {findService(id)!.name[lang]}
                    </li>
                  ))}
                  {barber.skills.length > 4 && <li className="tag">+{barber.skills.length - 4}</li>}
                </ul>
                <ol className="week" aria-label={t({ id: "Hari kerja", en: "Working days" })}>
                  {[1, 2, 3, 4, 5, 6, 0].map((dow) => {
                    const off = barber.daysOff.includes(dow);
                    return (
                      <li key={dow} className={off ? "off" : ""} title={dayNames[lang][dow]}>
                        <span aria-hidden="true">{dayShort[lang][dow]!.slice(0, lang === "id" ? 3 : 2)}</span>
                        <span className="sr">
                          {dayNames[lang][dow]}: {off ? t({ id: "libur", en: "off" }) : t({ id: "masuk", en: "in" })}
                        </span>
                      </li>
                    );
                  })}
                </ol>
                <p className="barber-shift">
                  {formatTime(barber.shift.start, lang)}–{formatTime(barber.shift.end, lang)} · {barber.years} {t({ id: "tahun pengalaman", en: "years in" })}
                </p>
                <div className="barber-foot">
                  <span className="next-free">
                    {slot === undefined || next === null ? (
                      <span className="skeleton-text" />
                    ) : slot ? (
                      <>
                        <span className="dot-green" aria-hidden="true" />
                        {t({ id: "Kosong", en: "Free" })} {whenLabel(slot.date, now!.date, lang)} {formatTime(slot.time, lang)}
                      </>
                    ) : (
                      t({ id: "Penuh 2 minggu ke depan", en: "Fully booked for 2 weeks" })
                    )}
                  </span>
                  <Link href={bookingHref({ barber: barber.id })} className="btn btn-paper btn-sm">
                    {t({ id: "Booking", en: "Book" })} {barber.name}
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
