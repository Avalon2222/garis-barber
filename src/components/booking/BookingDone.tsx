"use client";

import Link from "next/link";
import { message, waLink } from "@/lib/reminders";
import type { Booking } from "@/lib/types";
import { useLang } from "../LangProvider";
import { useNow } from "../useNow";
import { ReminderTimeline, TicketCard, downloadIcs, useOrigin } from "./Ticket";

export function BookingDone({ booking, onAgain }: { booking: Booking; onAgain: () => void }) {
  const { lang, t } = useLang();
  const now = useNow();
  const origin = useOrigin();
  return (
    <div className="done wrap">
      <div className="done-head">
        <span className="done-check" aria-hidden="true">
          <svg viewBox="0 0 52 52">
            <circle cx="26" cy="26" r="24" />
            <path d="M15 27 l7 7 l15 -16" />
          </svg>
        </span>
        <div>
          <h1 className="display display-md">{t({ id: "Kursimu sudah dipesan.", en: "Your chair is booked." })}</h1>
          <p className="muted">
            {t({
              id: "Konfirmasi dikirim ke WhatsApp kamu. Simpan kode booking untuk ubah atau batalkan.",
              en: "A confirmation went to your WhatsApp. Keep the code to change or cancel.",
            })}
          </p>
        </div>
      </div>

      <div className="done-grid">
        <div>
          <TicketCard booking={booking} now={now} />
          <div className="done-actions">
            <button type="button" className="btn btn-ink" onClick={() => downloadIcs(booking, lang, origin)}>
              {t({ id: "Tambah ke kalender", en: "Add to calendar" })}
            </button>
            <a className="btn btn-wa" href={waLink(message("confirmation", booking, lang, origin))} target="_blank" rel="noopener">
              {t({ id: "Simpan ke WhatsApp", en: "Save to WhatsApp" })}
            </a>
            <Link className="btn btn-ghost" href={`/booking/saya?kode=${booking.code}`}>
              {t({ id: "Ubah / batalkan", en: "Change / cancel" })}
            </Link>
          </div>
        </div>
        <div className="done-side">
          <h2 className="side-title">{t({ id: "Pesan WhatsApp untuk booking ini", en: "WhatsApp messages for this booking" })}</h2>
          {now && <ReminderTimeline booking={booking} now={now} />}
          <p className="demo-note">
            <b>{t({ id: "Catatan demo", en: "Demo note" })}:</b>{" "}
            {t({
              id: "Di versi produksi, pesan ini dikirim otomatis lewat WhatsApp Business API pada jam yang tertera. Di demo ini kamu bisa melihat isinya dan membukanya di WhatsApp sendiri.",
              en: "In production these go out automatically through the WhatsApp Business API at the times shown. In this demo you can read them and open them in WhatsApp yourself.",
            })}
          </p>
          <div className="done-links">
            <button type="button" className="link-arrow" onClick={onAgain}>
              {t({ id: "Booking lagi untuk orang lain", en: "Book again for someone else" })} →
            </button>
            <Link className="link-arrow" href={`/owner?date=${booking.date}&kode=${booking.code}`}>
              {t({ id: "Lihat dari sisi pemilik", en: "See it from the owner's side" })} →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
