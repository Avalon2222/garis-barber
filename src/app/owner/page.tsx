import type { Metadata } from "next";
import { Suspense } from "react";
import { Owner } from "@/components/owner/Owner";

export const metadata: Metadata = {
  title: "Dashboard pemilik (demo)",
  description: "Jadwal semua barber, okupansi kursi, estimasi omzet, dan antrean pengingat WhatsApp dalam satu layar.",
  alternates: { canonical: "/owner" },
};

export default function OwnerPage() {
  return (
    <Suspense fallback={<div className="wrap owner-loading" />}>
      <Owner />
    </Suspense>
  );
}
