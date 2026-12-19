"use client";

import { useEffect, useState } from "react";
import { message } from "@/lib/reminders";
import type { Booking } from "@/lib/types";
import { useLang } from "../LangProvider";
import { WaPhone } from "../WaPhone";

const SAMPLE: Booking = {
  code: "GRS-7K2Q",
  serviceId: "skin-fade",
  addOns: [],
  barberId: "bima",
  date: "2026-12-26",
  start: "16:30",
  minutes: 60,
  price: 100_000,
  name: "Adi",
  phone: "",
  reminders: { dayBefore: true, twoHours: true },
  status: "confirmed",
  source: "online",
  createdAt: "2026-12-24T03:12:00.000Z",
};

export function HowItWorks() {
  const { lang, t } = useLang();
  const [origin, setOrigin] = useState("https://garis-barber.vercel.app");
  useEffect(() => setOrigin(window.location.origin), []);

  const steps = [
    {
      title: t({ id: "Pilih layanan & barber", en: "Pick a service & barber" }),
      body: t({
        id: "Harga dan durasi terlihat dari awal. Mau barber tertentu atau siapa saja yang paling cepat, terserah kamu.",
        en: "Price and duration up front. A specific barber or whoever is free first, your call.",
      }),
    },
    {
      title: t({ id: "Ambil jam yang masih kosong", en: "Grab an open time" }),
      body: t({
        id: "Yang tampil hanya jam yang benar-benar kosong untuk durasi layananmu. Tidak ada bentrok, tidak ada “nanti dikabari admin”.",
        en: "You only see times that are truly free for your service length. No clashes, no “we'll get back to you”.",
      }),
    },
    {
      title: t({ id: "Datang, kami ingatkan", en: "Show up, we'll remind you" }),
      body: t({
        id: "Konfirmasi langsung masuk WhatsApp, lalu pengingat H-1 jam 19.00 dan dua jam sebelum jadwal. Berhalangan? Ganti jadwal sendiri lewat tautan di pesan.",
        en: "Confirmation lands on WhatsApp right away, then reminders at 7 pm the day before and two hours ahead. Can't make it? Reschedule from the link in the message.",
      }),
    },
  ];

  const bubbles = [
    { label: t({ id: "Konfirmasi · langsung", en: "Confirmation · instantly" }), text: message("confirmation", SAMPLE, lang, origin), time: "10.12" },
    { label: t({ id: "H-1 · 19.00", en: "Day before · 7 pm" }), text: message("dayBefore", SAMPLE, lang, origin), time: "19.00" },
    { label: t({ id: "2 jam sebelum", en: "2 hours before" }), text: message("twoHours", SAMPLE, lang, origin), time: "14.30" },
  ];

  return (
    <section className="section" id="cara-kerja">
      <div className="wrap how-grid">
        <div>
          <header className="section-head section-head-stack">
            <p className="section-num">03</p>
            <div>
              <h2 className="section-title">{t({ id: "Booking satu menit", en: "One-minute booking" })}</h2>
              <p className="section-lede">
                {t({
                  id: "Tanpa aplikasi, tanpa daftar akun. Cukup nama dan nomor WhatsApp.",
                  en: "No app, no account. Just a name and a WhatsApp number.",
                })}
              </p>
            </div>
          </header>
          <ol className="steps">
            {steps.map((step, i) => (
              <li key={i}>
                <span className="step-num">{i + 1}</span>
                <div>
                  <h3>{step.title}</h3>
                  <p>{step.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
        <WaPhone bubbles={bubbles} />
      </div>
    </section>
  );
}
