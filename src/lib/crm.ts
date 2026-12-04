import type { Booking, Customer, Service } from "@prisma/client";

export type VisitBooking = Booking & { service?: Service | null };

export function visitBookings(bookings: VisitBooking[], now = new Date()) {
  return bookings
    .filter((booking) => booking.status !== "cancelled" && booking.status !== "no_show" && booking.startAt < now)
    .sort((a, b) => b.startAt.getTime() - a.startAt.getTime());
}

export function customerSummary(customer: Customer, bookings: VisitBooking[], now = new Date()) {
  const visits = visitBookings(bookings, now);
  const upcoming = bookings.filter((booking) => booking.status === "confirmed" && booking.startAt >= now).length;
  const noShows = bookings.filter((booking) => booking.status === "no_show").length;
  return {
    id: customer.id,
    name: customer.name,
    phone: customer.phone,
    notes: customer.notes,
    tags: customer.tags,
    noShowCount: noShows,
    lastVisit: visits[0]?.startAt ?? null,
    totalSpend: visits.reduce((sum, booking) => sum + booking.priceEstimate, 0),
    visits: visits.length,
    upcoming,
  };
}

export function missYouCustomers(
  rows: Array<{ customer: Customer; bookings: VisitBooking[] }>,
  weeks: number,
  now = new Date(),
) {
  const cutoff = now.getTime() - weeks * 7 * 24 * 60 * 60 * 1000;
  return rows
    .map((row) => ({ customer: row.customer, summary: customerSummary(row.customer, row.bookings, now) }))
    .filter((row) => {
      if (!row.summary.lastVisit || row.summary.upcoming > 0) return false;
      return row.summary.lastVisit.getTime() < cutoff;
    })
    .sort((a, b) => (a.summary.lastVisit?.getTime() ?? 0) - (b.summary.lastVisit?.getTime() ?? 0));
}
