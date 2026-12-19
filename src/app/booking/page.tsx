import type { Metadata } from "next";
import { Suspense } from "react";
import { BookingFlow } from "@/components/booking/BookingFlow";

export const metadata: Metadata = {
  title: "Booking",
  description: "Pilih layanan, barber, dan jam yang masih kosong. Konfirmasi dan pengingat lewat WhatsApp.",
  alternates: { canonical: "/booking" },
};

export default function BookingPage() {
  return (
    <Suspense fallback={<div className="wrap booking-fallback" />}>
      <BookingFlow />
    </Suspense>
  );
}
