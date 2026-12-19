"use client";

import type { ReactNode } from "react";
import { shop } from "@/data/shop";
import { useLang } from "./LangProvider";
import { Mark } from "./Logo";

export type Bubble = { text: string; time: string; label?: string };

/** A phone showing the shop's WhatsApp chat. Purely visual: nothing is sent. */
export function WaPhone({ bubbles, footer }: { bubbles: Bubble[]; footer?: ReactNode }) {
  const { t } = useLang();
  return (
    <div className="phone" role="img" aria-label={t({ id: "Contoh pesan WhatsApp dari barbershop", en: "Example WhatsApp messages from the barbershop" })}>
      <div className="phone-notch" aria-hidden="true" />
      <div className="wa-top">
        <Mark size={30} />
        <div>
          <strong>{shop.name}</strong>
          <small>{t({ id: "Akun bisnis", en: "Business account" })}</small>
        </div>
      </div>
      <div className="wa-body">
        {bubbles.map((bubble, i) => (
          <div key={i} className="wa-msg">
            {bubble.label && <span className="wa-label">{bubble.label}</span>}
            <div className="wa-bubble">
              {bubble.text}
              <span className="wa-time">{bubble.time} ✓✓</span>
            </div>
          </div>
        ))}
      </div>
      {footer && <div className="wa-foot">{footer}</div>}
    </div>
  );
}
