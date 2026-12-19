"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import type { CSSProperties } from "react";
import { barbers, findBarber } from "@/data/barbers";
import { findAddOn, findService, services } from "@/data/services";
import { shop } from "@/data/shop";
import { createBooking } from "@/lib/bookings";
import { duration, maskPhone, rupiah } from "@/lib/format";
import { reminderPlan, waLink } from "@/lib/reminders";
import type { Reminder } from "@/lib/reminders";
import { ANY, daySlots, quote, worksOn } from "@/lib/schedule";
import { dayStats } from "@/lib/stats";
import { addBooking, bookingsFor, bookingsOn, resetDemo, setStatus, useStore } from "@/lib/store";
import { addDays, dayOfWeek, daysBetween, formatDate, formatTime, isDate, relativeDate, shortDate, toMinutes, whenLabel } from "@/lib/time";
import type { LocalNow } from "@/lib/time";
import type { Booking } from "@/lib/types";
import { Avatar } from "../Avatar";
import { useLang } from "../LangProvider";
import { nowInstant, useNow } from "../useNow";
import { REMINDER_LABEL, STATUS, useOrigin } from "../booking/Ticket";

const OPEN = toMinutes(shop.open);
const CLOSE = toMinutes(shop.close);
const PX = 1.6; // pixels per minute on the calendar

type Drawer = { kind: "booking"; code: string } | { kind: "walkin" } | null;

function Kpis({ date, bookings }: { date: string; bookings: Booking[] }) {
  const { t } = useLang();
  const s = dayStats(date, bookings);
  const cards = [
    { label: t({ id: "Booking", en: "Bookings" }), value: String(s.bookings), sub: t({ id: `${s.online} online · ${s.bookings - s.online} walk-in`, en: `${s.online} online · ${s.bookings - s.online} walk-in` }) },
    {
      label: t({ id: "Okupansi kursi", en: "Chair occupancy" }),
      value: `${Math.round(s.occupancy * 100)}%`,
      sub: t({ id: "dari jam kerja semua barber", en: "of all barbers' hours" }),
      meter: s.occupancy,
    },
    { label: t({ id: "Estimasi omzet", en: "Expected revenue" }), value: rupiah(s.revenue), sub: t({ id: `${s.done} selesai · ${s.upcoming} menunggu`, en: `${s.done} done · ${s.upcoming} to go` }) },
    {
      label: t({ id: "Tidak datang", en: "No-shows" }),
      value: String(s.noShows),
      sub: t({ id: "pengingat WA menekan angka ini", en: "WhatsApp reminders keep this low" }),
    },
  ];
  return (
    <ul className="kpis">
      {cards.map((card) => (
        <li key={card.label} className="kpi">
          <span className="kpi-label">{card.label}</span>
          <strong className="kpi-value">{card.value}</strong>
          {card.meter !== undefined && (
            <span className="meter" aria-hidden="true">
              <span style={{ width: `${Math.round(card.meter * 100)}%` }} />
            </span>
          )}
          <span className="kpi-sub">{card.sub}</span>
        </li>
      ))}
    </ul>
  );
}

function Calendar({ date, bookings, now, focus, onOpen }: { date: string; bookings: Booking[]; now: LocalNow; focus: string | null; onOpen: (code: string) => void }) {
  const { lang, t } = useLang();
  const working = barbers.filter((b) => worksOn(b, date));
  const off = barbers.filter((b) => !worksOn(b, date));
  const hours = Array.from({ length: (CLOSE - OPEN) / 60 + 1 }, (_, i) => OPEN + i * 60);
  const height = (CLOSE - OPEN) * PX;
  const showNow = date === now.date && now.minutes >= OPEN && now.minutes <= CLOSE;
  const friday = dayOfWeek(date) === 5;
  const shade = (from: number, to: number): CSSProperties => ({ top: (from - OPEN) * PX, height: (to - from) * PX });

  return (
    <div className="cal-wrap">
      <div className="cal" style={{ "--cols": working.length } as CSSProperties}>
        <div className="cal-corner" />
        {working.map((barber) => {
          const count = bookings.filter((b) => b.barberId === barber.id && b.status !== "cancelled").length;
          return (
            <div key={barber.id} className="cal-head">
              <Avatar barber={barber} size={28} />
              <span>
                <strong>{barber.name}</strong>
                <small>
                  {count} {t({ id: "booking", en: "bookings" })} · {formatTime(barber.shift.start, lang)}–{formatTime(barber.shift.end, lang)}
                </small>
              </span>
            </div>
          );
        })}
        <div className="cal-times" style={{ height }}>
          {hours.map((m) => (
            <span key={m} style={{ top: (m - OPEN) * PX }}>
              {formatTime(`${String(m / 60).padStart(2, "0")}:00`, lang)}
            </span>
          ))}
        </div>
        {working.map((barber) => {
          const start = toMinutes(barber.shift.start);
          const end = toMinutes(barber.shift.end);
          return (
            <div key={barber.id} className="cal-col" style={{ height }}>
              {hours.slice(0, -1).map((m) => (
                <span key={m} className="cal-line" style={{ top: (m - OPEN) * PX }} />
              ))}
              {start > OPEN && <span className="cal-off" style={shade(OPEN, start)} />}
              {end < CLOSE && <span className="cal-off" style={shade(end, CLOSE)} />}
              {friday && (
                <span className="cal-break" style={shade(toMinutes(shop.fridayBreak.start), toMinutes(shop.fridayBreak.end))}>
                  {t({ id: "Jumatan", en: "Friday prayer" })}
                </span>
              )}
              {bookings
                .filter((b) => b.barberId === barber.id)
                .map((b) => {
                  const top = (toMinutes(b.start) - OPEN) * PX;
                  const h = b.minutes * PX - 3;
                  const service = findService(b.serviceId);
                  const endTime = toMinutes(b.start) + b.minutes;
                  return (
                    <button
                      key={b.code}
                      type="button"
                      className={`cal-block is-${b.status}${b.source === "walkin" ? " is-walkin" : ""}${focus === b.code ? " is-focus" : ""}${h < 50 ? " is-short" : ""}`}
                      style={{ top, height: h, "--tone": barber.tone } as CSSProperties}
                      onClick={() => onOpen(b.code)}
                      aria-label={`${formatTime(b.start, lang)} ${b.name}, ${service?.name[lang]}, ${STATUS[b.status][lang]}`}
                    >
                      <span className="cb-time">
                        {formatTime(b.start, lang)}–{formatTime(`${String(Math.floor(endTime / 60)).padStart(2, "0")}:${String(endTime % 60).padStart(2, "0")}`, lang)}
                      </span>
                      <span className="cb-name">{b.name}</span>
                      <span className="cb-service">{service?.name[lang]}</span>
                    </button>
                  );
                })}
            </div>
          );
        })}
        {showNow && (
          <div className="cal-now" style={{ top: (now.minutes - OPEN) * PX }} aria-hidden="true">
            <span>{formatTime(now.time, lang)}</span>
          </div>
        )}
      </div>
      {off.length > 0 && (
        <p className="cal-offnote muted small">
          {t({ id: "Libur hari ini", en: "Off today" })}: {off.map((b) => b.name).join(", ")}
        </p>
      )}
      <ul className="legend">
        <li><span className="lg lg-confirmed" />{STATUS.confirmed[lang]}</li>
        <li><span className="lg lg-done" />{STATUS.done[lang]}</li>
        <li><span className="lg lg-noshow" />{STATUS.noshow[lang]}</li>
        <li><span className="lg lg-walkin" />Walk-in</li>
      </ul>
    </div>
  );
}

type QueueItem = { booking: Booking; reminder: Reminder };

function ReminderQueue({ items, now, onOpen }: { items: QueueItem[]; now: LocalNow; onOpen: (code: string) => void }) {
  const { lang, t } = useLang();
  return (
    <section className="panel">
      <h2 className="panel-title">
        {t({ id: "Antrean pengingat WhatsApp", en: "WhatsApp reminder queue" })}
        <span className="count">{items.length}</span>
      </h2>
      {items.length === 0 ? (
        <p className="muted small">{t({ id: "Tidak ada pengingat terjadwal.", en: "Nothing scheduled." })}</p>
      ) : (
        <ul className="queue">
          {items.slice(0, 7).map(({ booking, reminder }) => (
            <li key={`${booking.code}-${reminder.kind}`}>
              <button type="button" onClick={() => onOpen(booking.code)}>
                <span className="q-when">
                  <strong>{formatTime(reminder.time, lang)}</strong>
                  <small>{whenLabel(reminder.date, now.date, lang)}</small>
                </span>
                <span className="q-what">
                  <strong>{booking.name}</strong>
                  <small>
                    {REMINDER_LABEL[reminder.kind][lang]} · {booking.code}
                  </small>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {items.length > 7 && <p className="muted small">+{items.length - 7} {t({ id: "lainnya", en: "more" })}</p>}
    </section>
  );
}

function Week({ store, now, date, onPick }: { store: ReturnType<typeof useStore>; now: LocalNow; date: string; onPick: (d: string) => void }) {
  const { lang, t } = useLang();
  const days = Array.from({ length: 7 }, (_, i) => addDays(now.date, i));
  return (
    <section className="panel">
      <h2 className="panel-title">{t({ id: "Okupansi 7 hari", en: "7-day occupancy" })}</h2>
      <div className="week-bars">
        {days.map((d) => {
          const s = dayStats(d, bookingsOn(store, d, now));
          const pct = Math.round(s.occupancy * 100);
          return (
            <button key={d} type="button" className={`wbar${d === date ? " is-active" : ""}`} onClick={() => onPick(d)} aria-label={`${formatDate(d, lang)}: ${pct}%`}>
              <span className="wbar-pct">{pct}%</span>
              <span className="wbar-track">
                <span style={{ height: `${Math.max(4, pct)}%` }} />
              </span>
              <span className="wbar-day">{shortDate(d, lang).split(",")[0]}</span>
            </button>
          );
        })}
      </div>
      <p className="muted small">{t({ id: "Hari yang sepi cocok untuk promo atau shift lebih pendek.", en: "Quiet days are good for promos or shorter shifts." })}</p>
    </section>
  );
}

function BookingDrawer({ booking, now, onClose }: { booking: Booking; now: LocalNow; onClose: () => void }) {
  const { lang, t } = useLang();
  const origin = useOrigin();
  const service = findService(booking.serviceId);
  const barber = findBarber(booking.barberId);
  const plan = reminderPlan(booking, now, lang, origin);
  const started = daysBetween(now.date, booking.date) < 0 || (booking.date === now.date && toMinutes(booking.start) <= now.minutes);
  return (
    <>
      <div className="drawer-head">
        <div>
          <p className="kicker">{booking.code}</p>
          <h2>{booking.name}</h2>
        </div>
        <span className={`status status-${booking.status}`}>{STATUS[booking.status][lang]}</span>
      </div>
      <dl className="ticket-dl">
        <div>
          <dt>{t({ id: "Waktu", en: "When" })}</dt>
          <dd>
            {formatDate(booking.date, lang)}, {formatTime(booking.start, lang)} ({duration(booking.minutes, lang)})
          </dd>
        </div>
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
          <dt>{t({ id: "Kontak", en: "Contact" })}</dt>
          <dd>{booking.phone ? maskPhone(booking.phone) : "—"}</dd>
        </div>
        <div>
          <dt>{t({ id: "Sumber", en: "Source" })}</dt>
          <dd>{booking.source === "walkin" ? "Walk-in" : t({ id: "Booking online", en: "Online booking" })}</dd>
        </div>
        <div>
          <dt>{t({ id: "Tagihan", en: "Bill" })}</dt>
          <dd>{rupiah(booking.price)}</dd>
        </div>
        {booking.note && (
          <div className="full">
            <dt>{t({ id: "Catatan", en: "Note" })}</dt>
            <dd>“{booking.note}”</dd>
          </div>
        )}
      </dl>

      <div className="drawer-actions">
        {booking.status !== "done" && booking.status !== "cancelled" && (
          <button type="button" className="btn btn-ink" onClick={() => setStatus(booking.code, "done")} disabled={!started}>
            ✓ {t({ id: "Selesai", en: "Done" })}
          </button>
        )}
        {booking.status === "confirmed" && (
          <button type="button" className="btn btn-ghost" onClick={() => setStatus(booking.code, "noshow")} disabled={!started}>
            {t({ id: "Tidak datang", en: "No-show" })}
          </button>
        )}
        {booking.status === "confirmed" && (
          <button type="button" className="btn btn-ghost" onClick={() => setStatus(booking.code, "cancelled")}>
            {t({ id: "Batalkan", en: "Cancel" })}
          </button>
        )}
        {booking.status !== "confirmed" && (
          <button type="button" className="btn btn-ghost" onClick={() => setStatus(booking.code, "confirmed")}>
            {t({ id: "Kembalikan", en: "Undo" })}
          </button>
        )}
      </div>
      {!started && booking.status === "confirmed" && (
        <p className="muted small">{t({ id: "Tandai selesai atau tidak datang setelah jadwal dimulai.", en: "Mark done or no-show once the appointment has started." })}</p>
      )}

      <h3 className="side-title">{t({ id: "Pesan WhatsApp", en: "WhatsApp messages" })}</h3>
      <ul className="drawer-msgs">
        {plan.map((r) => (
          <li key={r.kind} className={`is-${r.state}`}>
            <span>
              <strong>{REMINDER_LABEL[r.kind][lang]}</strong>
              <small>{r.state === "skipped" ? t({ id: "dilewati", en: "skipped" }) : `${whenLabel(r.date, now.date, lang)} ${formatTime(r.time, lang)}`}</small>
            </span>
            {r.state !== "skipped" && booking.status === "confirmed" && (
              <a href={waLink(r.text)} target="_blank" rel="noopener" className="link-arrow">
                {t({ id: "Kirim manual", en: "Send now" })} ↗
              </a>
            )}
          </li>
        ))}
      </ul>
      <button type="button" className="btn btn-ghost drawer-close-bottom" onClick={onClose}>
        {t({ id: "Tutup", en: "Close" })}
      </button>
    </>
  );
}

function WalkIn({ bookings, now, onDone }: { bookings: Booking[]; now: LocalNow; onDone: (code: string) => void }) {
  const { lang, t } = useLang();
  const [serviceId, setServiceId] = useState("signature");
  const [barberId, setBarberId] = useState(ANY);
  const [name, setName] = useState("");
  const totals = quote(serviceId)!;
  // Walk-ins sit down right away: drop the online lead time.
  const walkNow = { ...now, minutes: now.minutes - shop.leadTimeMin };
  const slots = daySlots({ date: now.date, serviceId, minutes: totals.minutes, barberId, bookings, now: walkNow })
    .filter((s) => s.free.length && toMinutes(s.time) >= now.minutes - 15)
    .slice(0, 6);
  const [time, setTime] = useState<string | null>(null);
  useEffect(() => setTime(null), [serviceId, barberId]);

  const add = () => {
    const chosen = time ?? slots[0]?.time;
    if (!chosen) return;
    const result = createBooking(
      { serviceId, addOns: [], barberId, date: now.date, time: chosen, name: name.trim() || "Walk-in", phone: "", reminders: { dayBefore: false, twoHours: false } },
      bookings,
      now,
      { source: "walkin", createdAt: nowInstant().toISOString() },
    );
    if (result.ok) {
      addBooking(result.booking, false);
      onDone(result.booking.code);
    }
  };

  return (
    <>
      <div className="drawer-head">
        <div>
          <p className="kicker">{t({ id: "Tamu datang langsung", en: "Walk-in guest" })}</p>
          <h2>{t({ id: "Tambah walk-in", en: "Add a walk-in" })}</h2>
        </div>
      </div>
      <div className="field">
        <label htmlFor="w-service">{t({ id: "Layanan", en: "Service" })}</label>
        <select id="w-service" value={serviceId} onChange={(e) => setServiceId(e.target.value)}>
          {services.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name[lang]} · {duration(s.minutes, lang)}
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor="w-barber">{t({ id: "Barber", en: "Barber" })}</label>
        <select id="w-barber" value={barberId} onChange={(e) => setBarberId(e.target.value)}>
          <option value={ANY}>{t({ id: "Siapa saja yang kosong", en: "Whoever is free" })}</option>
          {barbers
            .filter((b) => b.skills.includes(serviceId) && worksOn(b, now.date))
            .map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor="w-name">
          {t({ id: "Nama", en: "Name" })} <span className="muted">({t({ id: "opsional", en: "optional" })})</span>
        </label>
        <input id="w-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Walk-in" maxLength={40} />
      </div>
      <p className="field-label">{t({ id: "Jam kosong terdekat", en: "Nearest free times" })}</p>
      {slots.length === 0 ? (
        <p className="alert alert-soft">{t({ id: "Tidak ada kursi kosong lagi hari ini untuk layanan ini.", en: "No free chair left today for this service." })}</p>
      ) : (
        <div className="slot-grid">
          {slots.map((s, i) => (
            <button key={s.time} type="button" className="slot" aria-pressed={(time ?? slots[0]!.time) === s.time} onClick={() => setTime(s.time)}>
              {formatTime(s.time, lang)}
              <small>{findBarber(s.free[0])?.name}{i === 0 && !time ? " ✓" : ""}</small>
            </button>
          ))}
        </div>
      )}
      <div className="drawer-actions">
        <button type="button" className="btn btn-red" disabled={slots.length === 0} onClick={add}>
          {t({ id: "Masukkan ke jadwal", en: "Add to schedule" })}
        </button>
      </div>
    </>
  );
}

export function Owner() {
  const { lang, t } = useLang();
  const now = useNow();
  const store = useStore();
  const params = useSearchParams();
  const router = useRouter();
  const [date, setDate] = useState<string | null>(null);
  const [drawer, setDrawer] = useState<Drawer>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (!now || date) return;
    const q = params.get("date");
    const inRange = q && isDate(q) && Math.abs(daysBetween(now.date, q)) <= 13;
    setDate(inRange ? q : now.date);
    const code = params.get("kode");
    if (code) setDrawer({ kind: "booking", code });
  }, [now, date, params]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setDrawer(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const dayBookings = useMemo(() => (now && date ? bookingsOn(store, date, now) : []), [store, now, date]);
  const queue = useMemo(() => {
    if (!now) return [];
    const origin = typeof window === "undefined" ? "" : window.location.origin;
    const range = [now.date, addDays(now.date, 1), addDays(now.date, 2)];
    return bookingsFor(store, range, now)
      .filter((b) => b.status === "confirmed")
      .flatMap((booking) => reminderPlan(booking, now, lang, origin).filter((r) => r.state === "scheduled").map((reminder) => ({ booking, reminder })))
      .sort((a, b) => `${a.reminder.date} ${a.reminder.time}`.localeCompare(`${b.reminder.date} ${b.reminder.time}`));
  }, [store, now, lang]);

  if (!now || !date) return <div className="wrap owner-loading" aria-busy="true" />;

  const pick = (d: string) => {
    setDate(d);
    setDrawer(null);
    router.replace(d === now.date ? "/owner" : `/owner?date=${d}`, { scroll: false });
  };
  const open = (code: string) => setDrawer({ kind: "booking", code });
  const drawerBooking =
    drawer?.kind === "booking"
      ? (bookingsFor(store, [date, ...Array.from({ length: 14 }, (_, i) => addDays(now.date, i))], now).find((b) => b.code === drawer.code) ?? null)
      : null;
  const offset = daysBetween(now.date, date);

  return (
    <div className="owner">
      <div className="wrap">
        <header className="owner-head">
          <div>
            <p className="eyebrow">
              <span className="eyebrow-line" aria-hidden="true" />
              {t({ id: "Dashboard pemilik · demo", en: "Owner dashboard · demo" })}
            </p>
            <h1 className="display display-md">{Math.abs(offset) <= 1 ? relativeDate(date, now.date, lang) : formatDate(date, lang)}</h1>
            <p className="muted">
              {Math.abs(offset) <= 1 ? `${formatDate(date, lang, true)} · ` : ""}
              {t({ id: "jam toko", en: "shop time" })} {formatTime(now.time, lang)} WIB
            </p>
          </div>
          <div className="owner-tools">
            <div className="day-nav" role="group" aria-label={t({ id: "Pilih tanggal", en: "Pick a date" })}>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => pick(addDays(date, -1))} disabled={offset <= -13} aria-label={t({ id: "Hari sebelumnya", en: "Previous day" })}>
                ←
              </button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => pick(now.date)} disabled={offset === 0}>
                {t({ id: "Hari ini", en: "Today" })}
              </button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => pick(addDays(date, 1))} disabled={offset >= 13} aria-label={t({ id: "Hari berikutnya", en: "Next day" })}>
                →
              </button>
            </div>
            <button type="button" className="btn btn-red btn-sm" onClick={() => setDrawer({ kind: "walkin" })} disabled={offset !== 0}>
              + Walk-in
            </button>
          </div>
        </header>

        <Kpis date={date} bookings={dayBookings} />

        <div className="owner-grid">
          <Calendar date={date} bookings={dayBookings} now={now} focus={drawer?.kind === "booking" ? drawer.code : null} onOpen={open} />
          <div className="owner-side">
            <ReminderQueue items={queue} now={now} onOpen={open} />
            <Week store={store} now={now} date={date} onPick={pick} />
            <section className="panel panel-soft">
              <h2 className="panel-title">{t({ id: "Tentang demo ini", en: "About this demo" })}</h2>
              <p className="small">
                {t({
                  id: "Booking lain di kalender adalah data contoh yang sama untuk setiap pengunjung. Booking dan perubahan yang kamu buat hanya tersimpan di browser ini.",
                  en: "Other bookings on the calendar are sample data, the same for every visitor. Bookings and changes you make are stored only in this browser.",
                })}
              </p>
              <div className="done-links">
                <Link href="/booking" className="link-arrow">
                  {t({ id: "Buat booking sebagai tamu", en: "Book as a guest" })} →
                </Link>
                {confirmReset ? (
                  <span className="reset-confirm">
                    {t({ id: "Hapus semua data demo?", en: "Clear all demo data?" })}{" "}
                    <button type="button" className="link-danger" onClick={() => { resetDemo(); setConfirmReset(false); setDrawer(null); }}>
                      {t({ id: "Ya, reset", en: "Yes, reset" })}
                    </button>{" "}
                    <button type="button" className="link-plain" onClick={() => setConfirmReset(false)}>
                      {t({ id: "Batal", en: "Cancel" })}
                    </button>
                  </span>
                ) : (
                  <button type="button" className="link-plain" onClick={() => setConfirmReset(true)}>
                    {t({ id: "Reset demo", en: "Reset demo" })}
                  </button>
                )}
              </div>
            </section>
          </div>
        </div>
      </div>

      {drawer && (
        <div className="drawer-layer">
          <button type="button" className="drawer-scrim" aria-label={t({ id: "Tutup", en: "Close" })} onClick={() => setDrawer(null)} />
          <aside className="drawer" role="dialog" aria-modal="true" aria-label={drawer.kind === "walkin" ? "Walk-in" : t({ id: "Detail booking", en: "Booking details" })}>
            <button type="button" className="drawer-x" onClick={() => setDrawer(null)} aria-label={t({ id: "Tutup", en: "Close" })}>
              ×
            </button>
            {drawer.kind === "walkin" ? (
              <WalkIn bookings={dayBookings} now={now} onDone={(code) => setDrawer({ kind: "booking", code })} />
            ) : drawerBooking ? (
              <BookingDrawer booking={drawerBooking} now={now} onClose={() => setDrawer(null)} />
            ) : (
              <p className="muted">{t({ id: "Booking tidak ditemukan.", en: "Booking not found." })}</p>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
