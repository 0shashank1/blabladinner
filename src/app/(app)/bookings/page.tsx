"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useMyBookings } from "@/features/booking/api";
import { formatDinnerDateTime, formatMoneyMinor } from "@/lib/format";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import type { components } from "@/lib/api/schema";

type Booking = components["schemas"]["BookingResponse"];

const UPCOMING = new Set(["REQUESTED", "PENDING_HOST_APPROVAL", "CONFIRMED"]);
const PAST = new Set(["REJECTED", "EXPIRED", "CANCELLED_BY_GUEST", "CANCELLED_BY_HOST", "NO_SHOW", "COMPLETED"]);

function statusLabel(status?: string) {
  switch (status) {
    case "REQUESTED": return "Requested";
    case "PENDING_HOST_APPROVAL": return "Pending host approval";
    case "CONFIRMED": return "Confirmed";
    case "REJECTED": return "Declined";
    case "EXPIRED": return "Expired";
    case "CANCELLED_BY_GUEST": return "Cancelled";
    case "CANCELLED_BY_HOST": return "Cancelled by host";
    case "NO_SHOW": return "No show";
    case "COMPLETED": return "Completed";
    default: return status ?? "Booking";
  }
}

function money(b?: Booking["bill"]) {
  if (!b?.total) return null;
  return formatMoneyMinor(b.total.amount, b.total.currency);
}

export default function BookingsPage() {
  const { data: bookings, isLoading, error, refetch } = useMyBookings();
  const [tab, setTab] = useState<"upcoming" | "past">("upcoming");

  const filtered = useMemo(() => {
    const items = bookings ?? [];
    return items.filter((b) => (tab === "upcoming" ? UPCOMING.has(b.status ?? "") : PAST.has(b.status ?? "")));
  }, [bookings, tab]);

  return (
    <main className="container-content py-10">
      <h1 className="type-title-1 text-text">Bookings</h1>
      <p className="type-body text-text-secondary mt-3 max-w-2xl">Your upcoming and past dinner bookings.</p>

      <div className="mt-6 inline-flex rounded-pill bg-bg-subtle p-1 gap-1">
        {(["upcoming", "past"] as const).map((t) => (
          <button key={t} type="button" onClick={() => setTab(t)} className={`rounded-pill px-4 py-2 type-subhead font-medium ${tab === t ? "bg-surface-raised text-text shadow-[var(--shadow-1)] ring-1 ring-separator" : "text-text-secondary"}`}>
            {t === "upcoming" ? "Upcoming" : "Past"}
          </button>
        ))}
      </div>

      <div className="mt-8 space-y-4">
        {isLoading ? (
          Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-28 w-full rounded-[var(--r-xl)]" />)
        ) : error ? (
          <div className="rounded-[var(--r-xl)] bg-bg-subtle px-6 py-10 text-center">
            <p className="type-headline text-text">Couldn’t load bookings</p>
            <p className="type-body text-text-secondary mt-2">Something went wrong on our side. Try again.</p>
            <div className="mt-5"><Button variant="secondary" onClick={() => refetch()}>Try again</Button></div>
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-[var(--r-xl)] bg-bg-subtle px-6 py-10">
            <p className="type-headline text-text">{tab === "upcoming" ? "No upcoming bookings" : "No past bookings"}</p>
            <p className="type-body text-text-secondary mt-2">{tab === "upcoming" ? "When you reserve a seat, you’ll see the details here." : "Your completed and cancelled bookings will appear here."}</p>
            {tab === "upcoming" ? <div className="mt-5"><Button href="/search" variant="secondary">Find a dinner</Button></div> : null}
          </div>
        ) : (
          filtered.map((b) => (
            <Link key={b.id} href={`/bookings/${b.id}`} className="block rounded-[var(--r-xl)] border border-separator bg-surface p-5 hover:bg-bg-subtle transition-colors">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="type-footnote text-text-secondary">{statusLabel(b.status)}</p>
                  <p className="type-headline text-text mt-1">{b.dinnerTiming?.startAt && b.dinnerTiming?.timeZone ? formatDinnerDateTime(b.dinnerTiming.startAt, b.dinnerTiming.timeZone) : "Dinner booking"}</p>
                  <p className="type-subhead text-text-secondary mt-2">{b.slots ?? 0} seat{(b.slots ?? 0) === 1 ? "" : "s"}{b.bookingMode === "REQUIRES_APPROVAL" ? " · Request" : ""}</p>
                </div>
                <div className="text-right">
                  {money(b.bill) ? <p className="type-subhead font-medium text-text tabular-nums">{money(b.bill)}</p> : null}
                  <p className="type-footnote text-text-secondary mt-1">View details</p>
                </div>
              </div>
            </Link>
          ))
        )}
      </div>
    </main>
  );
}
