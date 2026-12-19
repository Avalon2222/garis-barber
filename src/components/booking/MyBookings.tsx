"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { shop } from "@/data/shop";
import { canChange, reschedule } from "@/lib/bookings";
import { duration } from "@/lib/format";
import { isCode, normalizeCode } from "@/lib/random";
import { message, waLink } from "@/lib/reminders";
import { ANY, bookingDays } from "@/lib/schedule";
import { bookingsFor, findMine, replaceBooking, setStatus, useStore } from "@/lib/store";
import { formatDate, formatTime } from "@/lib/time";
import type { LocalNow } from "@/lib/time";
import type { Booking } from "@/lib/types";
import { useLang } from "../LangProvider";
import { useNow } from "../useNow";
import { SlotPicker } from "./SlotPicker";
import { ReminderTimeline, TicketCard, downloadIcs, useOrigin } from "./Ticket";

function Manage({ booking, now }: { booking: Booking; now: LocalNow }) {
  const { lang, t } = useLang();
  const store = useStore();
  const origin = useOrigin();
  const [mode, setMode] = useState<"idle" | "move" | "cancel">("idle");
  const [date, setDate] = useState<string | null>(booking.date);
  const [time, setTime] = useState<string | null>(null);
  const [anyBarber, setAnyBarber] = useState(false);
  const [flash, setFlash] = useState<string | null>(null);
  const bookings = useMemo(() => bookingsFor(store, bookingDays(now), now), [store, now]);
  const changeable = canChange(booking, now);
  const onDate = useCallback((d: string) => {
    setDate(d);
    setTime(null);
  }, []);
  const onTime = useCallback((tm: string) => setTime(tm), []);

  const move = () => {
    if (!date || !time) return;
    const result = reschedule(booking, { date, time, barberId: anyBarber ? ANY : booking.barberId }, bookings, now);
    if (!result.ok) {
      setFlash(t({ id: "Jam itu baru saja terisi. Pilih jam lain.", en: "That time was just taken. Pick another." }));
      return;
    }
    replaceBooking(result.booking);
    setMode("idle");
    setTime(null);
    setFlash(
      t({
        id: `Jadwal dipindah ke ${formatDate(result.booking.date, "id")}, ${formatTime(result.booking.start, "id")}. Konfirmasi baru dikirim ke WhatsApp.`,
        en: `Moved to ${formatDate(result.booking.date, "en")}, ${formatTime(result.booking.start, "en")}. A new confirmation went to WhatsApp.`,
      }),
    );
  };

  return (
    <div className="manage">
      <TicketCard booking={booking} now={now} />
      {flash && (
        <p className="flash" role="status">
          {flash}
        </p>
      )}
      {booking.status === "confirmed" && !changeable && (
        <p className="alert alert-soft">
          {t({
            id: `Kurang dari 2 jam sebelum jadwal, perubahan lewat WhatsApp ${shop.phoneDisplay} ya.`,
            en: `Less than 2 hours to go, so please message us on WhatsApp at ${shop.phoneDisplay}.`,
          })}
        </p>
      )}
      <div className="done-actions">
        {changeable && (
          <>
            <button type="button" className="btn btn-red" aria-expanded={mode === "move"} onClick={() => setMode(mode === "move" ? "idle" : "move")}>
              {t({ id: "Ganti jadwal", en: "Reschedule" })}
            </button>
            <button type="button" className="btn btn-ghost" aria-expanded={mode === "cancel"} onClick={() => setMode(mode === "cancel" ? "idle" : "cancel")}>
              {t({ id: "Batalkan", en: "Cancel" })}
            </button>
          </>
        )}
        {booking.status === "confirmed" && (
          <>
            <button type="button" className="btn btn-ink" onClick={() => downloadIcs(booking, lang, origin)}>
              {t({ id: "Kalender", en: "Calendar" })}
            </button>
            <a className="btn btn-wa" href={waLink(message("confirmation", booking, lang, origin))} target="_blank" rel="noopener">
              WhatsApp
            </a>
          </>
        )}
        {booking.status === "cancelled" && (
          <Link className="btn btn-red" href={`/booking?service=${booking.serviceId}&barber=${booking.barberId}`}>
            {t({ id: "Booking ulang", en: "Book again" })}
          </Link>
        )}
      </div>

      {mode === "cancel" && (
        <div className="confirm-box">
          <p>{t({ id: "Yakin batalkan booking ini? Kursinya akan dibuka untuk tamu lain.", en: "Cancel this booking? The chair opens up for other guests." })}</p>
          <div className="done-actions">
            <button
              type="button"
              className="btn btn-red"
              onClick={() => {
                setStatus(booking.code, "cancelled");
                setMode("idle");
                setFlash(t({ id: "Booking dibatalkan. Pengingat yang terjadwal ikut dihentikan.", en: "Booking cancelled. Scheduled reminders are stopped too." }));
              }}
            >
              {t({ id: "Ya, batalkan", en: "Yes, cancel" })}
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => setMode("idle")}>
              {t({ id: "Tidak jadi", en: "Keep it" })}
            </button>
          </div>
        </div>
      )}

      {mode === "move" && (
        <div className="move-box">
          <h3 className="side-title">{t({ id: "Pilih jadwal baru", en: "Pick a new time" })}</h3>
          <label className="switch-row compact">
            <input type="checkbox" role="switch" checked={anyBarber} onChange={(e) => { setAnyBarber(e.target.checked); setTime(null); }} />
            <span className="switch" aria-hidden="true" />
            <span>{t({ id: "Boleh dengan barber lain", en: "Any barber is fine" })}</span>
          </label>
          <SlotPicker
            serviceId={booking.serviceId}
            minutes={booking.minutes}
            barberId={anyBarber ? ANY : booking.barberId}
            bookings={bookings}
            now={now}
            date={date}
            time={time}
            ignoreCode={booking.code}
            onDate={onDate}
            onTime={onTime}
          />
          <p className="muted small">{duration(booking.minutes, lang)} · WIB</p>
          <button type="button" className="btn btn-red" disabled={!time} onClick={move}>
            {t({ id: "Simpan jadwal baru", en: "Save new time" })}
          </button>
        </div>
      )}

      <h3 className="side-title">{t({ id: "Pesan WhatsApp", en: "WhatsApp messages" })}</h3>
      <ReminderTimeline booking={booking} now={now} />
    </div>
  );
}

export function MyBookings() {
  const { lang, t } = useLang();
  const now = useNow();
  const store = useStore();
  const params = useSearchParams();
  const router = useRouter();
  const [code, setCode] = useState("");
  const [lookupError, setLookupError] = useState(false);
  const selected = params.get("kode");

  useEffect(() => {
    if (selected) setCode(selected);
  }, [selected]);

  const booking = selected ? findMine(store, selected) : undefined;
  const mine = store.mine.map((c) => findMine(store, c)).filter((b): b is Booking => !!b);

  const lookup = (event: FormEvent) => {
    event.preventDefault();
    const normalized = normalizeCode(code);
    if (!isCode(normalized) || !findMine(store, normalized)) {
      setLookupError(true);
      return;
    }
    setLookupError(false);
    router.push(`/booking/saya?kode=${normalized}`);
  };

  return (
    <div className="wrap my">
      <header className="booking-head">
        <p className="eyebrow">
          <span className="eyebrow-line" aria-hidden="true" />
          {shop.name}
        </p>
        <h1 className="display display-md">{t({ id: "Booking saya", en: "My booking" })}</h1>
      </header>

      <div className="my-grid">
        <div>
          {selected && now && booking && <Manage key={booking.code} booking={booking} now={now} />}
          {selected && now && !booking && (
            <p className="alert">
              {t({
                id: "Kode ini tidak ditemukan di perangkat ini. Di demo, booking hanya tersimpan di browser tempat kamu memesan.",
                en: "This code isn't on this device. In the demo, bookings live only in the browser you booked from.",
              })}
            </p>
          )}
          {!selected && (
            <div className="empty-state">
              <p>
                {mine.length
                  ? t({ id: "Pilih booking di samping, atau cari dengan kode.", en: "Pick a booking on the side, or look one up by code." })
                  : t({ id: "Belum ada booking dari perangkat ini.", en: "No bookings from this device yet." })}
              </p>
              <Link href="/booking" className="btn btn-red">
                {t({ id: "Booking sekarang", en: "Book now" })}
              </Link>
            </div>
          )}
        </div>

        <aside className="my-side">
          <form className="lookup" onSubmit={lookup}>
            <label htmlFor="lookup-code">{t({ id: "Cari dengan kode booking", en: "Find by booking code" })}</label>
            <div className="lookup-row">
              <input
                id="lookup-code"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="GRS-7K2Q"
                autoCapitalize="characters"
                aria-invalid={lookupError}
              />
              <button type="submit" className="btn btn-ink">
                {t({ id: "Cari", en: "Find" })}
              </button>
            </div>
            {lookupError && <p className="field-error">{t({ id: "Kode tidak ditemukan di perangkat ini.", en: "Code not found on this device." })}</p>}
          </form>
          {mine.length > 0 && (
            <>
              <h2 className="side-title">{t({ id: "Dari perangkat ini", en: "From this device" })}</h2>
              <ul className="mine-list">
                {mine.map((b) => (
                  <li key={b.code}>
                    <Link href={`/booking/saya?kode=${b.code}`} className={`mine-item${b.code === selected ? " is-active" : ""}`} aria-current={b.code === selected ? "page" : undefined}>
                      <strong>{b.code}</strong>
                      <span>
                        {formatDate(b.date, lang)} · {formatTime(b.start, lang)}
                      </span>
                      <small className={`status status-${b.status}`}>{b.status === "confirmed" ? "●" : "○"}</small>
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
