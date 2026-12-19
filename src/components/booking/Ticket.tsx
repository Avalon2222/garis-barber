"use client";

import { useEffect, useState } from "react";
import { findBarber } from "@/data/barbers";
import { findAddOn, findService } from "@/data/services";
import { duration, maskPhone, rupiah } from "@/lib/format";
import { bookingIcs } from "@/lib/ics";
import { reminderPlan, waLink } from "@/lib/reminders";
import type { Reminder } from "@/lib/reminders";
import { daysBetween, formatDate, formatTime, relativeDate, whenLabel } from "@/lib/time";
import type { LocalNow } from "@/lib/time";
import type { Booking, BookingStatus, Text } from "@/lib/types";
import { Avatar } from "../Avatar";
import { useLang } from "../LangProvider";
import { nowInstant } from "../useNow";

export const STATUS: Record<BookingStatus, Text> = {
  confirmed: { id: "Terkonfirmasi", en: "Confirmed" },
  done: { id: "Selesai", en: "Done" },
  noshow: { id: "Tidak datang", en: "No-show" },
  cancelled: { id: "Dibatalkan", en: "Cancelled" },
};

export const REMINDER_LABEL: Record<Reminder["kind"], Text> = {
  confirmation: { id: "Konfirmasi", en: "Confirmation" },
  dayBefore: { id: "Pengingat H-1", en: "Day-before reminder" },
  twoHours: { id: "Pengingat 2 jam", en: "2-hour reminder" },
};

export const REMINDER_STATE: Record<Reminder["state"], Text> = {
  sent: { id: "Terkirim", en: "Sent" },
  scheduled: { id: "Terjadwal", en: "Scheduled" },
  skipped: { id: "Dilewati", en: "Skipped" },
};

export function useOrigin(): string {
  const [origin, setOrigin] = useState("https://garis-barber.vercel.app");
  useEffect(() => setOrigin(window.location.origin), []);
  return origin;
}

export function downloadIcs(booking: Booking, lang: "id" | "en", origin: string) {
  const blob = new Blob([bookingIcs(booking, lang, origin, nowInstant())], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${booking.code}.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** The booking as a perforated ticket. */
export function TicketCard({ booking, now, children }: { booking: Booking; now: LocalNow | null; children?: React.ReactNode }) {
  const { lang, t } = useLang();
  const service = findService(booking.serviceId);
  const barber = findBarber(booking.barberId);
  return (
    <article className={`ticket booking-ticket is-${booking.status}`}>
      <div className="pole-band" aria-hidden="true" />
      <div className="ticket-main">
        <div className="ticket-top">
          <div>
            <p className="kicker">{t({ id: "Kode booking", en: "Booking code" })}</p>
            <p className="ticket-code">{booking.code}</p>
          </div>
          <span className={`status status-${booking.status}`}>{STATUS[booking.status][lang]}</span>
        </div>
        <p className="ticket-when">
          <strong>{formatTime(booking.start, lang)}</strong>
          <span>
            {now && Math.abs(daysBetween(now.date, booking.date)) <= 1 ? `${relativeDate(booking.date, now.date, lang)} · ` : ""}
            {formatDate(booking.date, lang, true)}
          </span>
        </p>
        <dl className="ticket-dl">
          <div>
            <dt>{t({ id: "Layanan", en: "Service" })}</dt>
            <dd>
              {service?.name[lang]}
              {booking.addOns.length > 0 && <small> + {booking.addOns.map((id) => findAddOn(id)?.name[lang]).join(", ")}</small>}
            </dd>
          </div>
          <div>
            <dt>{t({ id: "Barber", en: "Barber" })}</dt>
            <dd className="ticket-barber">
              {barber && <Avatar barber={barber} size={22} />}
              {barber?.name}
            </dd>
          </div>
          <div>
            <dt>{t({ id: "Durasi", en: "Duration" })}</dt>
            <dd>{duration(booking.minutes, lang)}</dd>
          </div>
          <div>
            <dt>{t({ id: "Atas nama", en: "Name" })}</dt>
            <dd>
              {booking.name}
              {booking.phone && <small> · {maskPhone(booking.phone)}</small>}
            </dd>
          </div>
        </dl>
      </div>
      <div className="ticket-stub">
        <span>{t({ id: "Bayar di kasir", en: "Pay at the counter" })}</span>
        <strong>{rupiah(booking.price)}</strong>
      </div>
      {children}
    </article>
  );
}

/** The WhatsApp messages this booking triggers, as a timeline. */
export function ReminderTimeline({ booking, now }: { booking: Booking; now: LocalNow }) {
  const { lang, t } = useLang();
  const origin = useOrigin();
  const plan = reminderPlan(booking, now, lang, origin);
  const [open, setOpen] = useState<number | null>(0);
  return (
    <ol className="timeline">
      {plan.map((r, i) => (
        <li key={r.kind} className={`tl-item is-${r.state}`}>
          <span className="tl-dot" aria-hidden="true" />
          <div className="tl-body">
            <button type="button" className="tl-head" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)}>
              <strong>{REMINDER_LABEL[r.kind][lang]}</strong>
              <span>
                {r.state === "skipped" ? REMINDER_STATE.skipped[lang] : `${REMINDER_STATE[r.state][lang]} · ${whenLabel(r.date, now.date, lang)} ${formatTime(r.time, lang)}`}
              </span>
            </button>
            {open === i && r.state !== "skipped" && (
              <div className="wa-bubble wa-bubble-inline">
                {r.text}
                <a className="wa-share" href={waLink(r.text)} target="_blank" rel="noopener">
                  {t({ id: "Buka di WhatsApp", en: "Open in WhatsApp" })} ↗
                </a>
              </div>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}
