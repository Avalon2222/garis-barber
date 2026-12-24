"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import type { MouseEvent } from "react";
import { shop } from "@/data/shop";
import { useLang } from "./LangProvider";
import { Wordmark } from "./Logo";

export function ConceptBar() {
  const { t } = useLang();
  return (
    <div className="concept-bar">
      <span>
        <b>{t({ id: "Proyek konsep", en: "Concept project" })}</b>
        {" · "}
        {t({ id: "Barbershop fiktif, booking hanya simulasi", en: "Fictional barbershop, bookings are simulated" })}
      </span>
      <a href={shop.agencyUrl} target="_blank" rel="noopener">
        {t({ id: "Dibuat oleh ADFA STONES", en: "Built by ADFA STONES" })} ↗
      </a>
    </div>
  );
}

export function LangSwitch() {
  const { lang, setLang } = useLang();
  return (
    <div className="lang-switch" role="group" aria-label="Language">
      {(["id", "en"] as const).map((code) => (
        <button key={code} type="button" aria-pressed={lang === code} onClick={() => setLang(code)}>
          {code === "id" ? "ID" : "EN"}
        </button>
      ))}
    </div>
  );
}

export function Header() {
  const { t } = useLang();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Link ke halaman yang sama tidak selalu menggulir sampai atas, jadi digulir sendiri.
  const goHome = (event: MouseEvent<HTMLAnchorElement>) => {
    setOpen(false);
    if (pathname !== "/" || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (window.location.hash) window.history.replaceState(null, "", window.location.pathname + window.location.search);
    window.scrollTo({ top: 0 });
  };

  const links = [
    { href: "/#layanan", label: t({ id: "Layanan", en: "Services" }) },
    { href: "/#barber", label: t({ id: "Barber", en: "Barbers" }) },
    { href: "/#lokasi", label: t({ id: "Lokasi", en: "Visit" }) },
    { href: "/booking/saya", label: t({ id: "Cek booking", en: "My booking" }) },
    { href: "/owner", label: t({ id: "Dashboard pemilik", en: "Owner view" }) },
  ];

  return (
    <header className={`site-header${scrolled ? " is-scrolled" : ""}${open ? " is-open" : ""}`}>
      <div className="wrap header-row">
        <Link href="/" className="brand" aria-label={`${shop.name}, ${t({ id: "beranda", en: "home" })}`} onClick={goHome}>
          <Wordmark />
        </Link>
        <nav className="nav" aria-label={t({ id: "Navigasi utama", en: "Main navigation" })}>
          {links.map((link) => (
            <Link key={link.href} href={link.href} aria-current={pathname === link.href ? "page" : undefined}>
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="header-actions">
          <LangSwitch />
          <Link href="/booking" className="btn btn-red btn-sm header-cta">
            {t({ id: "Booking", en: "Book" })}
          </Link>
          <button
            type="button"
            className="menu-btn"
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={t({ id: "Menu", en: "Menu" })}
            onClick={() => setOpen((v) => !v)}
          >
            <span />
            <span />
          </button>
        </div>
      </div>
      <nav id="mobile-nav" className="mobile-nav" aria-label={t({ id: "Navigasi utama", en: "Main navigation" })} hidden={!open}>
        {links.map((link) => (
          <Link key={link.href} href={link.href} onClick={() => setOpen(false)}>
            {link.label}
          </Link>
        ))}
        <Link href="/booking" className="btn btn-red" onClick={() => setOpen(false)}>
          {t({ id: "Booking sekarang", en: "Book now" })}
        </Link>
      </nav>
    </header>
  );
}

export function Footer() {
  const { t } = useLang();
  return (
    <footer className="site-footer">
      <div className="pole-band" aria-hidden="true" />
      <div className="wrap footer-grid">
        <div>
          <Wordmark />
          <p className="footer-note">
            {t({
              id: "Barbershop kecil di Kemang dengan jadwal yang rapi. Booking online, datang tepat waktu, pulang dengan potongan yang pas.",
              en: "A small Kemang barbershop that runs on time. Book online, arrive on time, leave with the right cut.",
            })}
          </p>
        </div>
        <div>
          <h3>{t({ id: "Alamat", en: "Address" })}</h3>
          <p>{shop.address}</p>
          <p className="muted">{shop.phoneDisplay} (WhatsApp)</p>
        </div>
        <div>
          <h3>{t({ id: "Jam buka", en: "Hours" })}</h3>
          <p>{t({ id: "Setiap hari 10.00–21.00 WIB", en: "Daily 10:00 am–9:00 pm WIB" })}</p>
          <p className="muted">{t({ id: "Jumat istirahat 11.30–13.00", en: "Friday break 11:30 am–1:00 pm" })}</p>
        </div>
        <div>
          <h3>{t({ id: "Pintasan", en: "Shortcuts" })}</h3>
          <p>
            <Link href="/booking">{t({ id: "Booking kursi", en: "Book a chair" })}</Link>
          </p>
          <p>
            <Link href="/booking/saya">{t({ id: "Ubah atau batalkan", en: "Change or cancel" })}</Link>
          </p>
          <p>
            <Link href="/owner">{t({ id: "Dashboard pemilik (demo)", en: "Owner dashboard (demo)" })}</Link>
          </p>
        </div>
      </div>
      <div className="wrap footer-bottom">
        <p>
          {t({
            id: "Garis Barber Co. adalah bisnis fiktif. Nama, alamat, nomor, ulasan, dan harga di situs ini rekaan untuk proyek konsep. Booking hanya disimpan di browser kamu.",
            en: "Garis Barber Co. is a fictional business. Names, address, numbers, reviews and prices on this site are made up for a concept project. Bookings are stored only in your browser.",
          })}
        </p>
        <a href={shop.agencyUrl} target="_blank" rel="noopener">
          {t({ id: "Concept project oleh ADFA STONES ↗", en: "Concept project by ADFA STONES ↗" })}
        </a>
      </div>
    </footer>
  );
}
