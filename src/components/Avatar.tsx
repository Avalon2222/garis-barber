import type { Barber } from "@/data/barbers";

/** A monogram tile in the barber's colour with a striped corner. No photos of real people. */
export function Avatar({ barber, size = 44 }: { barber: Barber; size?: number }) {
  return (
    <span className="avatar" style={{ width: size, height: size, background: barber.tone, fontSize: size * 0.5 }} aria-hidden="true">
      <span className="avatar-stripes" />
      <span className="avatar-letter">{barber.name[0]}</span>
    </span>
  );
}
