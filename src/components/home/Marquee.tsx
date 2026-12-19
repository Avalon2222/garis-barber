"use client";

import { services } from "@/data/services";
import { useLang } from "../LangProvider";

export function Marquee() {
  const { lang } = useLang();
  const items = [...services.map((s) => s.name[lang]), lang === "id" ? "Pengingat WhatsApp" : "WhatsApp reminders"];
  const row = (hidden: boolean) => (
    <div className="marquee-row" aria-hidden={hidden || undefined}>
      {items.map((item) => (
        <span key={item}>
          {item}
          <i aria-hidden="true">✂</i>
        </span>
      ))}
    </div>
  );
  return (
    <div className="marquee">
      <div className="marquee-track">
        {row(false)}
        {row(true)}
      </div>
    </div>
  );
}
