/** Deep link into the booking flow. Any field left out is asked for in the flow. */
export function bookingHref(params: { service?: string; barber?: string; date?: string; time?: string }): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) if (value) query.set(key, value);
  const text = query.toString();
  return text ? `/booking?${text}` : "/booking";
}
