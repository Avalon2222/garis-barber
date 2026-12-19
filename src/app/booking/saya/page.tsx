import type { Metadata } from "next";
import { Suspense } from "react";
import { MyBookings } from "@/components/booking/MyBookings";

export const metadata: Metadata = {
  title: "Booking saya",
  description: "Lihat, ganti jadwal, atau batalkan booking dengan kode booking.",
  alternates: { canonical: "/booking/saya" },
  robots: { index: false },
};

export default function MyBookingPage() {
  return (
    <Suspense fallback={<div className="wrap booking-fallback" />}>
      <MyBookings />
    </Suspense>
  );
}
