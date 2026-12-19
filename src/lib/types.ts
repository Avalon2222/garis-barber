export type Lang = "id" | "en";
export type Text = Record<Lang, string>;

export type BookingStatus = "confirmed" | "done" | "noshow" | "cancelled";
export type BookingSource = "online" | "walkin" | "seed";

export type Booking = {
  code: string;
  serviceId: string;
  addOns: string[];
  barberId: string;
  /** Shop-local date, YYYY-MM-DD. */
  date: string;
  /** Shop-local start time, HH:MM. */
  start: string;
  minutes: number;
  price: number;
  name: string;
  /** Normalised Indonesian mobile number (62…), or a masked one for seeded bookings. */
  phone: string;
  note?: string;
  reminders: { dayBefore: boolean; twoHours: boolean };
  status: BookingStatus;
  source: BookingSource;
  /** ISO timestamp. */
  createdAt: string;
};
