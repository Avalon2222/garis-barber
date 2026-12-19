"use client";

import Link from "next/link";
import { addOns, categories, services } from "@/data/services";
import type { Category } from "@/data/services";
import { duration, rupiah } from "@/lib/format";
import { bookingHref } from "@/lib/links";
import { barbersFor } from "@/lib/schedule";
import { useLang } from "../LangProvider";

const COLUMNS: Category[][] = [["cut"], ["beard", "color", "kids"]];

export function Services() {
  const { lang, t } = useLang();
  return (
    <section id="layanan" className="section">
      <div className="wrap">
        <header className="section-head">
          <p className="section-num">01</p>
          <div>
            <h2 className="section-title">{t({ id: "Layanan & harga", en: "Services & prices" })}</h2>
            <p className="section-lede">
              {t({
                id: "Harga sudah termasuk cuci dan styling kecuali disebut lain. Durasi yang tertulis adalah waktu kursi yang kami siapkan untukmu.",
                en: "Prices include wash and styling unless noted. The time shown is how long we keep the chair for you.",
              })}
            </p>
          </div>
        </header>

        <div className="menu-board">
          {COLUMNS.map((column, i) => (
            <div key={i} className="menu-col">
              {column.map((category) => (
                <div key={category} className="menu-group">
                  <h3 className="group-title">{categories[category][lang]}</h3>
                  <ul>
                    {services
                      .filter((s) => s.category === category)
                      .map((service) => (
                        <li key={service.id} className="menu-item">
                          <div className="mi-top">
                            <h4>{service.name[lang]}</h4>
                            {service.popular && <span className="badge">{t({ id: "Favorit", en: "Popular" })}</span>}
                            <span className="mi-dots" aria-hidden="true" />
                            <span className="price">
                              {service.category === "color" && <small>{t({ id: "mulai ", en: "from " })}</small>}
                              {rupiah(service.price)}
                            </span>
                          </div>
                          <p>{service.blurb[lang]}</p>
                          <div className="mi-foot">
                            <span className="pill">{duration(service.minutes, lang)}</span>
                            <span className="muted small mi-who">
                              {barbersFor(service.id)
                                .map((b) => b.name)
                                .join(" · ")}
                            </span>
                            <Link href={bookingHref({ service: service.id })} className="link-arrow" aria-label={`${t({ id: "Booking", en: "Book" })} ${service.name[lang]}`}>
                              {t({ id: "Booking", en: "Book" })} →
                            </Link>
                          </div>
                        </li>
                      ))}
                  </ul>
                </div>
              ))}
            </div>
          ))}
        </div>

        <div className="addon-strip">
          <p className="addon-title">{t({ id: "Tambahan, bisa dipilih saat booking", en: "Add-ons, pick them while booking" })}</p>
          <ul>
            {addOns.map((addOn) => (
              <li key={addOn.id}>
                <span>{addOn.name[lang]}</span>
                <span className="muted">
                  +{duration(addOn.minutes, lang)} · +{rupiah(addOn.price)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
