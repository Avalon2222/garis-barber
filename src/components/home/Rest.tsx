"use client";

import Link from "next/link";
import { barbers } from "@/data/barbers";
import { policies, shop } from "@/data/shop";
import { dayNames, formatTime, toMinutes } from "@/lib/time";
import type { Text } from "@/lib/types";
import { Avatar } from "../Avatar";
import { useLang } from "../LangProvider";
import { useNow } from "../useNow";

export function OwnerTeaser() {
  const { t } = useLang();
  const rows = [
    { barber: barbers[0]!, blocks: [[0, 18], [22, 46], [52, 70], [76, 96]] },
    { barber: barbers[1]!, blocks: [[18, 34], [40, 62], [70, 92]] },
    { barber: barbers[2]!, blocks: [[0, 26], [30, 44], [52, 72]] },
    { barber: barbers[3]!, blocks: [[6, 20], [26, 38], [44, 66], [70, 82]] },
  ];
  return (
    <section className="section owner-teaser">
      <div className="wrap teaser-grid">
        <div>
          <p className="kicker kicker-light">{t({ id: "Di balik layar · demo", en: "Behind the counter · demo" })}</p>
          <h2 className="section-title">{t({ id: "Semua booking, satu layar.", en: "Every booking, one screen." })}</h2>
          <p className="section-lede">
            {t({
              id: "Pemilik melihat jadwal semua barber hari ini, okupansi kursi, estimasi omzet, dan antrean pengingat WhatsApp. Tamu walk-in dimasukkan dari layar yang sama, jadi jadwal online tidak pernah bentrok.",
              en: "The owner sees every barber's day, chair occupancy, expected revenue and the WhatsApp reminder queue. Walk-ins go in from the same screen, so online bookings never clash.",
            })}
          </p>
          <ul className="check-list">
            <li>{t({ id: "Tandai selesai atau tidak datang dengan satu ketukan", en: "Mark done or no-show in one tap" })}</li>
            <li>{t({ id: "Pengingat otomatis H-1 dan 2 jam sebelum", en: "Automatic reminders the day before and 2 hours ahead" })}</li>
            <li>{t({ id: "Okupansi 7 hari untuk atur shift dan promo", en: "7-day occupancy to plan shifts and promos" })}</li>
          </ul>
          <Link href="/owner" className="btn btn-paper btn-lg">
            {t({ id: "Buka dashboard pemilik", en: "Open the owner dashboard" })} →
          </Link>
        </div>
        <Link href="/owner" className="teaser-board" aria-label={t({ id: "Pratinjau dashboard pemilik", en: "Owner dashboard preview" })}>
          {rows.map(({ barber, blocks }) => (
            <div key={barber.id} className="teaser-row">
              <Avatar barber={barber} size={28} />
              <div className="teaser-track">
                {blocks.map(([from, to], i) => (
                  <span key={i} style={{ left: `${from}%`, width: `${to! - from!}%`, background: barber.tone }} />
                ))}
              </div>
            </div>
          ))}
          <span className="teaser-now" style={{ left: "58%" }} aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}

const REVIEWS: { quote: Text; who: string; meta: Text }[] = [
  {
    quote: {
      id: "Booking jam 7 pagi dari kasur, jam 5 sore langsung duduk. Tidak perlu menunggu dipanggil.",
      en: "Booked at 7 am from bed, sat in the chair at 5 pm. No waiting around to be called.",
    },
    who: "Reza",
    meta: { id: "Skin Fade dengan Bima", en: "Skin Fade with Bima" },
  },
  {
    quote: {
      id: "Pengingat H-1 itu penyelamat. Saya dua kali hampir lupa, dua kali diselamatkan WhatsApp.",
      en: "The day-before reminder is a lifesaver. Nearly forgot twice, saved by WhatsApp twice.",
    },
    who: "Laras",
    meta: { id: "Hair Colour dengan Sekar", en: "Hair Colour with Sekar" },
  },
  {
    quote: {
      id: "Anak saya biasanya rewel, tapi Dimas sabar sekali. Sekarang dia yang minta booking.",
      en: "My son is usually fussy, but Dimas is so patient. Now he's the one asking to book.",
    },
    who: "Hendra",
    meta: { id: "Kids Cut dengan Dimas", en: "Kids Cut with Dimas" },
  },
];

export function Reviews() {
  const { lang, t } = useLang();
  return (
    <section className="section">
      <div className="wrap">
        <header className="section-head">
          <p className="section-num">04</p>
          <div>
            <h2 className="section-title">{t({ id: "Kata mereka", en: "What they say" })}</h2>
            <p className="section-lede small">{t({ id: "Ulasan ilustrasi untuk proyek konsep.", en: "Illustrative reviews for a concept project." })}</p>
          </div>
        </header>
        <ul className="review-grid">
          {REVIEWS.map((review) => (
            <li key={review.who} className="review">
              <p className="review-quote">“{review.quote[lang]}”</p>
              <p className="review-who">
                <strong>{review.who}</strong> · {review.meta[lang]}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function openState(minutes: number, dow: number): "open" | "break" | "closed" {
  if (minutes < toMinutes(shop.open) || minutes >= toMinutes(shop.close)) return "closed";
  if (dow === 5 && minutes >= toMinutes(shop.fridayBreak.start) && minutes < toMinutes(shop.fridayBreak.end)) return "break";
  return "open";
}

export function Visit() {
  const { lang, t } = useLang();
  const now = useNow();
  const state = now ? openState(now.minutes, now.dow) : null;
  const order = [1, 2, 3, 4, 5, 6, 0];
  return (
    <section id="lokasi" className="section section-bone">
      <div className="wrap visit-grid">
        <div>
          <header className="section-head section-head-stack">
            <p className="section-num">05</p>
            <div>
              <h2 className="section-title">{t({ id: "Datang ke kursi kami", en: "Come sit with us" })}</h2>
            </div>
          </header>
          <p className="visit-address">{shop.address}</p>
          <p className="muted">
            {t({
              id: "Parkir motor di depan, mobil di kantong parkir 50 m ke utara. Dekat halte Kemang Raya.",
              en: "Motorbike parking out front, cars in the lot 50 m north. Near the Kemang Raya bus stop.",
            })}
          </p>
          {state && (
            <p className={`open-state is-${state}`}>
              <span className="dot" aria-hidden="true" />
              {state === "open"
                ? t({ id: `Buka sekarang · tutup ${formatTime(shop.close, "id")}`, en: `Open now · closes ${formatTime(shop.close, "en")}` })
                : state === "break"
                  ? t({ id: "Istirahat salat Jumat · buka lagi 13.00", en: "Friday prayer break · back at 1:00 pm" })
                  : t({ id: `Tutup · buka lagi ${formatTime(shop.open, "id")}`, en: `Closed · opens ${formatTime(shop.open, "en")}` })}
            </p>
          )}
          <table className="hours">
            <caption className="sr">{t({ id: "Jam buka", en: "Opening hours" })}</caption>
            <tbody>
              {order.map((dow) => (
                <tr key={dow} className={now?.dow === dow ? "is-today" : undefined}>
                  <th scope="row">{dayNames[lang][dow]}</th>
                  <td>
                    {formatTime(shop.open, lang)}–{formatTime(shop.close, lang)}
                    {dow === 5 && <small>{t({ id: " · istirahat 11.30–13.00", en: " · break 11:30–1:00" })}</small>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <ul className="policy-list">
          {policies.map((policy) => (
            <li key={policy.title.id}>
              <h3>{policy.title[lang]}</h3>
              <p>{policy.body[lang]}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

const FAQ: { q: Text; a: Text }[] = [
  {
    q: { id: "Harus booking dulu? Bisa walk-in?", en: "Do I have to book? Can I walk in?" },
    a: {
      id: "Walk-in tetap kami layani kalau ada kursi kosong, tapi tamu yang booking selalu didahulukan. Cek jam kosong di atas sebelum berangkat.",
      en: "Walk-ins are welcome when a chair is free, but booked guests always go first. Check the open times above before you head over.",
    },
  },
  {
    q: { id: "Bagaimana cara ganti jadwal atau batal?", en: "How do I reschedule or cancel?" },
    a: {
      id: "Buka tautan di pesan konfirmasi WhatsApp, atau menu “Cek booking” dengan kode booking. Bisa sampai 2 jam sebelum jadwal.",
      en: "Open the link in your WhatsApp confirmation, or “My booking” with your booking code. Up to 2 hours before.",
    },
  },
  {
    q: { id: "Kalau telat bagaimana?", en: "What if I'm running late?" },
    a: {
      id: "Kabari lewat WhatsApp. Sampai 15 menit kami tunggu, lebih dari itu slot bisa dipakai tamu berikutnya dan kamu kami carikan jam lain hari itu.",
      en: "Let us know on WhatsApp. We'll hold the chair for 15 minutes; after that it may go to the next guest and we'll find you another time that day.",
    },
  },
  {
    q: { id: "Bayarnya bagaimana?", en: "How do I pay?" },
    a: {
      id: "Setelah selesai, di kasir: tunai, QRIS, atau kartu debit. Tidak ada DP untuk booking online.",
      en: "After your cut, at the counter: cash, QRIS or debit card. No deposit for online bookings.",
    },
  },
  {
    q: { id: "Nomor WhatsApp saya dipakai untuk apa?", en: "What's my WhatsApp number used for?" },
    a: {
      id: "Hanya untuk konfirmasi dan pengingat booking. Di demo ini, nomor bahkan tidak keluar dari browser kamu.",
      en: "Only for booking confirmations and reminders. In this demo it doesn't even leave your browser.",
    },
  },
];

export function Faq() {
  const { lang, t } = useLang();
  return (
    <section className="section" id="faq">
      <div className="wrap faq-grid">
        <header className="section-head section-head-stack">
          <p className="section-num">06</p>
          <div>
            <h2 className="section-title">{t({ id: "Sering ditanya", en: "Good to know" })}</h2>
          </div>
        </header>
        <div className="faq">
          {FAQ.map((item) => (
            <details key={item.q.id}>
              <summary>{item.q[lang]}</summary>
              <p>{item.a[lang]}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

export function FinalCta() {
  const { t } = useLang();
  return (
    <section className="final-cta">
      <div className="wrap final-row">
        <h2 className="display display-sm">{t({ id: "Kursimu sudah menunggu.", en: "Your chair is waiting." })}</h2>
        <Link href="/booking" className="btn btn-red btn-lg">
          {t({ id: "Booking sekarang", en: "Book now" })}
        </Link>
      </div>
    </section>
  );
}
