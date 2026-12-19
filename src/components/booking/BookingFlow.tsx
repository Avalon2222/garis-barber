"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import { barbers, findBarber } from "@/data/barbers";
import { addOns, categories, findService, services } from "@/data/services";
import type { Category } from "@/data/services";
import { shop } from "@/data/shop";
import { createBooking } from "@/lib/bookings";
import type { BookingError } from "@/lib/bookings";
import { duration, normalizePhone, rupiah } from "@/lib/format";
import { ANY, bookingDays, canDo, earliestSlot, quote } from "@/lib/schedule";
import { addBooking, bookingsFor, useStore } from "@/lib/store";
import { addDays, formatDate, formatTime, isDate, isTime, shortDate, toMinutes, fromMinutes, whenLabel } from "@/lib/time";
import type { Booking } from "@/lib/types";
import { Avatar } from "../Avatar";
import { useLang } from "../LangProvider";
import { nowInstant, useNow } from "../useNow";
import { BookingDone } from "./BookingDone";
import { SlotPicker } from "./SlotPicker";

type Step = 0 | 1 | 2 | 3;
const CATEGORY_ORDER: Category[] = ["cut", "beard", "color", "kids"];

export function BookingFlow() {
  const { lang, t } = useLang();
  const params = useSearchParams();
  const now = useNow();
  const store = useStore();

  const [step, setStep] = useState<Step>(0);
  const [serviceId, setServiceId] = useState<string | null>(null);
  const [extras, setExtras] = useState<string[]>([]);
  const [barberId, setBarberId] = useState<string>(ANY);
  const [date, setDate] = useState<string | null>(null);
  const [time, setTime] = useState<string | null>(null);
  const [assigned, setAssigned] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [note, setNote] = useState("");
  const [dayBefore, setDayBefore] = useState(true);
  const [twoHours, setTwoHours] = useState(true);
  const [touched, setTouched] = useState(false);
  const [error, setError] = useState<BookingError | null>(null);
  const [done, setDone] = useState<Booking | null>(null);
  const topRef = useRef<HTMLDivElement>(null);
  const started = useRef(false);

  // Deep links (?service=&barber=&date=&time=) jump straight to the first missing step.
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const service = findService(params.get("service"));
    const barber = findBarber(params.get("barber"));
    const qDate = params.get("date");
    const qTime = params.get("time");
    if (service) setServiceId(service.id);
    if (barber && (!service || canDo(barber, service.id))) setBarberId(barber.id);
    if (service && isDate(qDate) && isTime(qTime)) {
      setDate(qDate);
      setTime(qTime);
      setAssigned(barber?.id ?? null);
      setStep(3);
    } else if (service && barber) setStep(2);
    else if (service) setStep(1);
  }, [params]);

  const service = findService(serviceId);
  const totals = serviceId ? quote(serviceId, extras) : null;
  const bookings = useMemo(() => (now ? bookingsFor(store, bookingDays(now), now) : []), [store, now]);

  const go = (next: Step) => {
    setStep(next);
    setError(null);
    requestAnimationFrame(() => topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  const chooseService = (id: string) => {
    setServiceId(id);
    setTime(null);
    const current = findBarber(barberId);
    if (current && !canDo(current, id)) setBarberId(ANY);
  };

  const onDate = useCallback((next: string) => {
    setDate(next);
    setTime(null);
  }, []);
  const onTime = useCallback((next: string, who: string) => {
    setTime(next);
    setAssigned(who);
  }, []);

  const phoneOk = normalizePhone(phone) !== null;
  const nameOk = name.trim().length >= 2;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setTouched(true);
    if (!now || !serviceId || !date || !time || !nameOk || !phoneOk) return;
    const result = createBooking(
      { serviceId, addOns: extras, barberId: barberId === ANY ? ANY : barberId, date, time, name, phone, note, reminders: { dayBefore, twoHours } },
      bookings,
      now,
      { createdAt: nowInstant().toISOString() },
    );
    if (!result.ok) {
      setError(result.error);
      if (result.error === "taken") {
        setTime(null);
        go(2);
      }
      return;
    }
    addBooking(result.booking, true);
    setDone(result.booking);
    requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: "smooth" }));
  };

  if (done) return <BookingDone booking={done} onAgain={() => { setDone(null); setStep(0); setTime(null); setTouched(false); }} />;

  const stepLabels = [
    t({ id: "Layanan", en: "Service" }),
    t({ id: "Barber", en: "Barber" }),
    t({ id: "Waktu", en: "Time" }),
    t({ id: "Data diri", en: "Details" }),
  ];
  const canNext = step === 0 ? !!serviceId : step === 1 ? true : step === 2 ? !!time : false;
  const assignedBarber = findBarber(barberId === ANY ? assigned : barberId);

  // When reminders would go out, shown next to the switches.
  const reminderWhen = (kind: "dayBefore" | "twoHours") => {
    if (!date || !time || !now) return "";
    if (kind === "dayBefore") {
      const sendDate = addDays(date, -1);
      if (sendDate < now.date || (sendDate === now.date && now.minutes >= toMinutes(shop.dayBeforeReminderAt)))
        return t({ id: "terlewat, jadwal terlalu dekat", en: "too close, will be skipped" });
      return `${shortDate(sendDate, lang)}, ${formatTime(shop.dayBeforeReminderAt, lang)}`;
    }
    const at = toMinutes(time) - 120;
    return `${whenLabel(date, now.date, lang)}, ${formatTime(fromMinutes(Math.max(0, at)), lang)}`;
  };

  return (
    <div className="booking" ref={topRef}>
      <div className="wrap">
        <header className="booking-head">
          <p className="eyebrow">
            <span className="eyebrow-line" aria-hidden="true" />
            {shop.name}
          </p>
          <h1 className="display display-md">{t({ id: "Booking kursi", en: "Book a chair" })}</h1>
          <ol className="stepper" aria-label={t({ id: "Langkah", en: "Steps" })}>
            {stepLabels.map((label, i) => (
              <li key={label} className={i === step ? "is-current" : i < step ? "is-done" : ""} aria-current={i === step ? "step" : undefined}>
                <button type="button" onClick={() => i < step && go(i as Step)} disabled={i >= step}>
                  <span className="stepper-num">{i < step ? "✓" : i + 1}</span>
                  <span className="stepper-label">{label}</span>
                </button>
              </li>
            ))}
          </ol>
        </header>

        <div className="booking-grid">
          <div className="booking-main">
            {step === 0 && (
              <section aria-labelledby="s-service">
                <h2 id="s-service" className="step-title">{t({ id: "Mau dikerjakan apa?", en: "What are we doing today?" })}</h2>
                {CATEGORY_ORDER.map((category) => (
                  <fieldset key={category} className="option-group">
                    <legend>{categories[category][lang]}</legend>
                    <div className="option-list">
                      {services
                        .filter((s) => s.category === category)
                        .map((s) => (
                          <label key={s.id} className={`option${serviceId === s.id ? " is-selected" : ""}`}>
                            <input type="radio" name="service" value={s.id} checked={serviceId === s.id} onChange={() => chooseService(s.id)} />
                            <span className="option-body">
                              <span className="option-name">
                                {s.name[lang]}
                                {s.popular && <span className="badge">{t({ id: "Favorit", en: "Popular" })}</span>}
                              </span>
                              <span className="option-desc">{s.blurb[lang]}</span>
                            </span>
                            <span className="option-side">
                              <strong>{rupiah(s.price)}</strong>
                              <small>{duration(s.minutes, lang)}</small>
                            </span>
                          </label>
                        ))}
                    </div>
                  </fieldset>
                ))}
                <fieldset className="option-group">
                  <legend>{t({ id: "Tambahan (opsional)", en: "Add-ons (optional)" })}</legend>
                  <div className="addon-list">
                    {addOns.map((a) => {
                      const on = extras.includes(a.id);
                      return (
                        <label key={a.id} className={`addon${on ? " is-selected" : ""}`}>
                          <input
                            type="checkbox"
                            checked={on}
                            onChange={() => {
                              setExtras((list) => (on ? list.filter((x) => x !== a.id) : [...list, a.id]));
                              setTime(null);
                            }}
                          />
                          <span>{a.name[lang]}</span>
                          <small>
                            +{rupiah(a.price)} · +{duration(a.minutes, lang)}
                          </small>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
              </section>
            )}

            {step === 1 && service && (
              <section aria-labelledby="s-barber">
                <h2 id="s-barber" className="step-title">{t({ id: "Sama siapa?", en: "Who's cutting?" })}</h2>
                <div className="barber-options">
                  {[null, ...barbers].map((barber) => {
                    const id = barber?.id ?? ANY;
                    const able = !barber || canDo(barber, service.id);
                    const first =
                      now && able && totals
                        ? earliestSlot({ serviceId: service.id, minutes: totals.minutes, barberId: id, bookings, now })
                        : null;
                    return (
                      <label key={id} className={`barber-option${barberId === id ? " is-selected" : ""}${able ? "" : " is-disabled"}`}>
                        <input type="radio" name="barber" value={id} checked={barberId === id} disabled={!able} onChange={() => { setBarberId(id); setTime(null); }} />
                        {barber ? <Avatar barber={barber} size={48} /> : <span className="avatar avatar-any" aria-hidden="true">✶</span>}
                        <span className="option-body">
                          <span className="option-name">{barber ? barber.name : t({ id: "Siapa saja", en: "Anyone" })}</span>
                          <span className="option-desc">
                            {barber ? barber.role[lang] : t({ id: "Kami pilihkan barber yang kosong paling cepat", en: "We'll pick whoever is free first" })}
                          </span>
                          <span className="option-next">
                            {!able
                              ? t({ id: `Tidak mengerjakan ${service.name.id}`, en: `Doesn't do ${service.name.en}` })
                              : !now
                                ? "…"
                                : first
                                  ? `${t({ id: "Paling cepat", en: "Earliest" })}: ${whenLabel(first.date, now.date, lang)} ${formatTime(first.time, lang)}`
                                  : t({ id: "Penuh 2 minggu ke depan", en: "Fully booked for 2 weeks" })}
                          </span>
                        </span>
                      </label>
                    );
                  })}
                </div>
              </section>
            )}

            {step === 2 && service && totals && (
              <section aria-labelledby="s-time">
                <h2 id="s-time" className="step-title">{t({ id: "Kapan kosongnya?", en: "When suits you?" })}</h2>
                {error === "taken" && (
                  <p className="alert" role="alert">
                    {t({ id: "Jam itu baru saja terisi. Pilih jam lain, ya.", en: "That time was just taken. Please pick another." })}
                  </p>
                )}
                {now ? (
                  <SlotPicker
                    serviceId={service.id}
                    minutes={totals.minutes}
                    barberId={barberId}
                    bookings={bookings}
                    now={now}
                    date={date}
                    time={time}
                    onDate={onDate}
                    onTime={onTime}
                  />
                ) : (
                  <div className="skeleton-block" />
                )}
                <p className="muted small slot-note">
                  {t({
                    id: `Jam dalam WIB. Kursi disiapkan ${duration(totals.minutes, "id")} untukmu.`,
                    en: `Times in WIB. We keep the chair for ${duration(totals.minutes, "en")}.`,
                  })}
                </p>
              </section>
            )}

            {step === 3 && service && (
              <form id="details-form" aria-labelledby="s-details" onSubmit={submit} noValidate>
                <h2 id="s-details" className="step-title">{t({ id: "Atas nama siapa?", en: "Who's the booking for?" })}</h2>
                <div className="field">
                  <label htmlFor="f-name">{t({ id: "Nama", en: "Name" })}</label>
                  <input
                    id="f-name"
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    maxLength={40}
                    aria-invalid={touched && !nameOk}
                    aria-describedby="f-name-err"
                    placeholder={t({ id: "Nama panggilan juga boleh", en: "A nickname is fine" })}
                  />
                  {touched && !nameOk && (
                    <p id="f-name-err" className="field-error">
                      {t({ id: "Isi nama minimal 2 huruf.", en: "Please enter at least 2 letters." })}
                    </p>
                  )}
                </div>
                <div className="field">
                  <label htmlFor="f-phone">{t({ id: "Nomor WhatsApp", en: "WhatsApp number" })}</label>
                  <div className="phone-input">
                    <span aria-hidden="true">+62</span>
                    <input
                      id="f-phone"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel-national"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      aria-invalid={touched && !phoneOk}
                      aria-describedby="f-phone-hint"
                      placeholder="812 3456 7890"
                    />
                  </div>
                  <p id="f-phone-hint" className={touched && !phoneOk ? "field-error" : "field-hint"}>
                    {touched && !phoneOk
                      ? t({ id: "Nomor HP Indonesia, contoh 0812 3456 7890.", en: "An Indonesian mobile number, e.g. 0812 3456 7890." })
                      : t({ id: "Demo: nomor hanya disimpan di browser ini, tidak ada pesan yang dikirim.", en: "Demo: the number stays in this browser and no message is sent." })}
                  </p>
                </div>
                <div className="field">
                  <label htmlFor="f-note">
                    {t({ id: "Catatan untuk barber", en: "Note for your barber" })} <span className="muted">({t({ id: "opsional", en: "optional" })})</span>
                  </label>
                  <textarea
                    id="f-note"
                    rows={2}
                    maxLength={200}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder={t({ id: "Misal: samping tipis, atas jangan terlalu pendek", en: "E.g. short on the sides, keep length on top" })}
                  />
                </div>
                <fieldset className="reminder-set">
                  <legend>{t({ id: "Pengingat WhatsApp", en: "WhatsApp reminders" })}</legend>
                  <label className="switch-row">
                    <input type="checkbox" role="switch" checked={dayBefore} onChange={(e) => setDayBefore(e.target.checked)} />
                    <span className="switch" aria-hidden="true" />
                    <span>
                      {t({ id: "H-1 jam 19.00", en: "Day before at 7 pm" })}
                      <small>{reminderWhen("dayBefore")}</small>
                    </span>
                  </label>
                  <label className="switch-row">
                    <input type="checkbox" role="switch" checked={twoHours} onChange={(e) => setTwoHours(e.target.checked)} />
                    <span className="switch" aria-hidden="true" />
                    <span>
                      {t({ id: "2 jam sebelum jadwal", en: "2 hours before" })}
                      <small>{reminderWhen("twoHours")}</small>
                    </span>
                  </label>
                </fieldset>
                {error && error !== "taken" && (
                  <p className="alert" role="alert">
                    {t({ id: "Ada data yang belum pas. Cek lagi, ya.", en: "Something's not quite right. Please check again." })}
                  </p>
                )}
              </form>
            )}
          </div>

          <aside className="summary" aria-label={t({ id: "Ringkasan booking", en: "Booking summary" })}>
            <div className="ticket summary-ticket">
              <div className="pole-band" aria-hidden="true" />
              <div className="summary-body">
                <p className="kicker">{t({ id: "Ringkasan", en: "Summary" })}</p>
                <dl>
                  <div>
                    <dt>{t({ id: "Layanan", en: "Service" })}</dt>
                    <dd>
                      {service ? service.name[lang] : "—"}
                      {extras.length > 0 && (
                        <small>
                          + {extras.map((id) => addOns.find((a) => a.id === id)!.name[lang]).join(", ")}
                        </small>
                      )}
                    </dd>
                  </div>
                  <div>
                    <dt>{t({ id: "Barber", en: "Barber" })}</dt>
                    <dd>
                      {assignedBarber && (step >= 2 || barberId !== ANY) ? (
                        <span className="summary-barber">
                          <Avatar barber={assignedBarber} size={22} />
                          {assignedBarber.name}
                          {barberId === ANY && <small>({t({ id: "otomatis", en: "auto" })})</small>}
                        </span>
                      ) : barberId === ANY ? (
                        t({ id: "Siapa saja", en: "Anyone" })
                      ) : (
                        "—"
                      )}
                    </dd>
                  </div>
                  <div>
                    <dt>{t({ id: "Waktu", en: "When" })}</dt>
                    <dd>{date && time ? `${formatDate(date, lang)}, ${formatTime(time, lang)}` : date ? formatDate(date, lang) : "—"}</dd>
                  </div>
                  <div>
                    <dt>{t({ id: "Durasi", en: "Duration" })}</dt>
                    <dd>{totals ? duration(totals.minutes, lang) : "—"}</dd>
                  </div>
                </dl>
                <div className="summary-total">
                  <span>{t({ id: "Total, bayar di tempat", en: "Total, pay in store" })}</span>
                  <strong>{totals ? rupiah(totals.price) : "—"}</strong>
                </div>
              </div>
            </div>
          </aside>
        </div>

        <div className="booking-bar">
          <div className="booking-bar-inner">
            <div className="bar-total">
              <small>{totals ? duration(totals.minutes, lang) : t({ id: "Pilih layanan", en: "Pick a service" })}</small>
              <strong>{totals ? rupiah(totals.price) : "—"}</strong>
            </div>
            <div className="bar-actions">
              {step > 0 && (
                <button type="button" className="btn btn-ghost btn-back" onClick={() => go((step - 1) as Step)} aria-label={t({ id: "Kembali", en: "Back" })}>
                  <span aria-hidden="true">←</span>
                  <span className="hide-sm">{t({ id: "Kembali", en: "Back" })}</span>
                </button>
              )}
              {step < 3 ? (
                <button type="button" className="btn btn-red" disabled={!canNext} onClick={() => go((step + 1) as Step)}>
                  {t({ id: "Lanjut", en: "Next" })} →
                </button>
              ) : (
                <button type="submit" form="details-form" className="btn btn-red">
                  {t({ id: "Konfirmasi booking", en: "Confirm booking" })}
                </button>
              )}
            </div>
          </div>
        </div>
        <p className="booking-foot muted small">
          {t({ id: "Sudah pernah booking?", en: "Booked before?" })} <Link href="/booking/saya">{t({ id: "Cek, ubah, atau batalkan di sini", en: "Check, change or cancel here" })}</Link>.
        </p>
      </div>
    </div>
  );
}
