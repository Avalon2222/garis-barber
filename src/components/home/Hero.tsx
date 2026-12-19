"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { findBarber } from "@/data/barbers";
import { findService } from "@/data/services";
import { bookingHref } from "@/lib/links";
import { ANY, bookingDays, nextSlots, quote } from "@/lib/schedule";
import { bookingsFor, useStore } from "@/lib/store";
import { formatTime, relativeDate } from "@/lib/time";
import { duration, rupiah } from "@/lib/format";
import { Avatar } from "../Avatar";
import { useLang } from "../LangProvider";
import { useNow } from "../useNow";

const QUICK = ["signature", "skin-fade", "combo", "beard"];

function LiveSlots() {
  const { lang, t } = useLang();
  const now = useNow();
  const store = useStore();
  const [serviceId, setServiceId] = useState("signature");
  const service = findService(serviceId)!;
  const totals = quote(serviceId)!;

  const slots = useMemo(() => {
    if (!now) return null;
    const bookings = bookingsFor(store, bookingDays(now), now);
    return nextSlots({ serviceId, minutes: totals.minutes, barberId: ANY, bookings, now }, 4);
  }, [now, store, serviceId, totals.minutes]);

  return (
    <div className="ticket live-card" aria-labelledby="live-title">
      <div className="pole-band pole-animated" aria-hidden="true" />
      <div className="live-head">
        <p className="kicker">
          <span className="pulse" aria-hidden="true" />
          {t({ id: "Langsung dari jadwal barber", en: "Live from the barbers' schedule" })}
        </p>
        <h2 id="live-title">{t({ id: "Kursi kosong berikutnya", en: "Next open chairs" })}</h2>
      </div>
      <div className="chip-row" role="radiogroup" aria-label={t({ id: "Layanan", en: "Service" })}>
        {QUICK.map((id) => (
          <button key={id} type="button" role="radio" aria-checked={id === serviceId} className="chip" onClick={() => setServiceId(id)}>
            {findService(id)!.name[lang]}
          </button>
        ))}
      </div>
      <p className="live-meta">
        {duration(service.minutes, lang)} · {rupiah(service.price)}
      </p>
      <ul className="live-list" aria-live="polite">
        {slots === null
          ? Array.from({ length: 4 }, (_, i) => <li key={i} className="live-row skeleton" />)
          : slots.map((slot) => {
              const barber = findBarber(slot.barberId)!;
              return (
                <li key={`${slot.date}-${slot.time}`}>
                  <Link className="live-row" href={bookingHref({ service: serviceId, barber: barber.id, date: slot.date, time: slot.time })}>
                    <span className="live-when">
                      <small>{now ? relativeDate(slot.date, now.date, lang) : ""}</small>
                      <strong>{formatTime(slot.time, lang)}</strong>
                    </span>
                    <span className="live-who">
                      <Avatar barber={barber} size={30} />
                      {barber.name}
                    </span>
                    <span className="live-go">{t({ id: "Ambil", en: "Take it" })} →</span>
                  </Link>
                </li>
              );
            })}
      </ul>
      <Link href={bookingHref({ service: serviceId })} className="live-more">
        {t({ id: "Lihat semua jam & barber", en: "See every time & barber" })}
      </Link>
    </div>
  );
}

export function Hero() {
  const { t } = useLang();
  return (
    <section className="hero">
      <div className="wrap hero-grid">
        <div className="hero-copy">
          <p className="eyebrow">
            <span className="eyebrow-line" aria-hidden="true" />
            {t({ id: "Barbershop · Kemang, Jakarta Selatan", en: "Barbershop · Kemang, South Jakarta" })}
          </p>
          <h1 className="display">
            {t({ id: "Potong rapi.", en: "Sharp cuts." })}
            <br />
            <span className="display-red">{t({ id: "Tanpa antre.", en: "Zero queue." })}</span>
          </h1>
          <p className="hero-lede">
            <em>{t({ id: "Pilih kursi, pilih jam, datang tepat waktu.", en: "Pick a chair, pick a time, walk right in." })}</em>{" "}
            {t({
              id: "Jadwal empat barber kami terbuka 24 jam di sini. Booking dalam satu menit, lalu kami ingatkan lewat WhatsApp sehari dan dua jam sebelumnya.",
              en: "Our four barbers' calendars are open here around the clock. Book in a minute and we'll remind you on WhatsApp the day before and two hours ahead.",
            })}
          </p>
          <div className="hero-actions">
            <Link href="/booking" className="btn btn-red btn-lg">
              {t({ id: "Booking sekarang", en: "Book now" })}
            </Link>
            <Link href="/#layanan" className="btn btn-ghost btn-lg">
              {t({ id: "Lihat layanan & harga", en: "Services & prices" })}
            </Link>
          </div>
          <dl className="hero-facts">
            <div>
              <dt>4</dt>
              <dd>{t({ id: "barber, jadwal real-time", en: "barbers, live calendars" })}</dd>
            </div>
            <div>
              <dt>10–21</dt>
              <dd>{t({ id: "buka setiap hari", en: "open every day" })}</dd>
            </div>
            <div>
              <dt>0</dt>
              <dd>{t({ id: "DP, bayar setelah selesai", en: "deposit, pay after" })}</dd>
            </div>
          </dl>
        </div>
        <LiveSlots />
      </div>
    </section>
  );
}
