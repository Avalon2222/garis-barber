"use client";

import { useEffect, useState } from "react";
import { localNow } from "@/lib/time";
import type { LocalNow } from "@/lib/time";

/**
 * The shop's clock, updated every 30 seconds. Null during the server render, so
 * anything time-dependent renders after hydration. `?t=2026-12-26T14:10` (WIB)
 * freezes the clock for demos and screenshots.
 */
export function useNow(): LocalNow | null {
  const [now, setNow] = useState<LocalNow | null>(null);
  useEffect(() => {
    const frozen = new URLSearchParams(window.location.search).get("t");
    if (frozen && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(frozen)) {
      const instant = new Date(`${frozen}:00+07:00`);
      if (!Number.isNaN(instant.getTime())) {
        setNow(localNow(instant));
        return;
      }
    }
    const tick = () => setNow(localNow());
    tick();
    const id = window.setInterval(tick, 30_000);
    return () => window.clearInterval(id);
  }, []);
  return now;
}

/** The current instant, honouring `?t=` like useNow. */
export function nowInstant(): Date {
  if (typeof window !== "undefined") {
    const frozen = new URLSearchParams(window.location.search).get("t");
    if (frozen && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(frozen)) return new Date(`${frozen}:00+07:00`);
  }
  return new Date();
}
