"use client";

import { Suspense, use, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "@/components/providers/session-provider";
import { useCancelBooking } from "@/features/booking/api";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDinnerDateTime, formatMoneyMinor } from "@/lib/format";
import { parseProblem } from "@/lib/api/problem";
import { messageForError } from "@/lib/api/errors";
import type { components } from "@/lib/api/schema";

type Booking = components["schemas"]["BookingResponse"];

async function fetchBooking(id: string, token?: string | null): Promise<Booking> {
  const res = await fetch(`/api/v1/bookings/${id}`, {
    headers: { Accept: "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    cache: "no-store",
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw data ?? { title: "Couldn't load booking", status: res.status };
  return data as Booking;
}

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

function money(amount?: { amount: number; currency: string } | null) {
  if (!amount) return "—";
  return formatMoneyMinor(amount.amount, amount.currency);
}

function BookingDetailContent({ bookingId }: { bookingId: string }) {
  const search = useSearchParams();
  const created = search.get("created") === "1";
  const { session } = useSession();
  const qc = useQueryClient();
  const cancel = useCancelBooking();
  const [pollTimedOut, setPollTimedOut] = useState(false);
  const [cancelConfirm, setCancelConfirm] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [now] = useState(() => Date.now());
  const attempts = useRef(0);

  const { data: booking, isLoading, error } = useQuery({
    queryKey: ["bookings", bookingId],
    queryFn: () => fetchBooking(bookingId, session?.accessToken),
    refetchInterval: (query) => {
      const b = query.state.data as Booking | undefined;
      if (!b) return created ? 1000 : false;
      if (b.status !== "REQUESTED") return false;
      const delays = [1000, 2000, 3000];
      const next = delays[Math.min(attempts.current, delays.length - 1)];
      attempts.current += 1;
      if (attempts.current > 10) {
        setPollTimedOut(true);
        return false;
      }
      return next;
    },
  });

  const onCancel = async () => {
    setCancelError(null);
    try {
      await cancel.mutateAsync({ bookingId });
      setCancelConfirm(false);
    } catch (e) {
      const err = parseProblem(e);
      setCancelError(messageForError(err).message);
    }
  };

  if (isLoading) {
    return <main className="container-content py-10"><Skeleton className="h-6 w-40" /><Skeleton className="h-12 w-80 mt-4" /><Skeleton className="h-64 w-full mt-8 rounded-[var(--r-xl)]" /></main>;
  }
  if (error || !booking) {
    return (
      <main className="container-content py-10">
        <Alert variant="danger" title="Couldn't load booking" description="We couldn't load this booking. Try again." />
        <div className="mt-4"><Button variant="secondary" onClick={() => qc.invalidateQueries({ queryKey: ["bookings", bookingId] })}>Try again</Button></div>
      </main>
    );
  }

  const canCancel = ["REQUESTED", "PENDING_HOST_APPROVAL", "CONFIRMED"].includes(booking.status ?? "");
  const startAt = booking.dinnerTiming?.startAt ? new Date(booking.dinnerTiming.startAt) : null;
  const freeHours = booking.cancellationPolicy?.freeCancellationHoursBeforeStart ?? 0;
  const isLateCancel = !!(startAt && freeHours > 0 && (startAt.getTime() - now) < freeHours * 3600 * 1000);

  return (
    <main className="container-content py-10">
      <p className="type-subhead text-text-secondary">Booking</p>
      <h1 className="type-title-1 text-text mt-2">{statusLabel(booking.status)}</h1>
      {booking.dinnerTiming?.startAt && booking.dinnerTiming?.timeZone ? (
        <p className="type-body text-text-secondary mt-3">{formatDinnerDateTime(booking.dinnerTiming.startAt, booking.dinnerTiming.timeZone)}</p>
      ) : null}

      {booking.status === "REQUESTED" && created ? (
        <div className="mt-6"><Alert variant="info" title="We're confirming your booking" description={pollTimedOut ? "This is taking longer than usual. You can stay on this page and we'll keep it here, or check back from your bookings." : "This usually takes a moment."} /></div>
      ) : null}
      {booking.status === "PENDING_HOST_APPROVAL" ? (
        <div className="mt-6"><Alert variant="info" title="Request sent" description="The host needs to confirm this booking. We'll update the status here." /></div>
      ) : null}
      {booking.status === "CONFIRMED" ? (
        <div className="mt-6"><Alert variant="success" title="You're confirmed" description="Your seat is reserved. The exact address is shared below." /></div>
      ) : null}
      {booking.status === "CANCELLED_BY_GUEST" || booking.status === "CANCELLED_BY_HOST" ? (
        <div className="mt-6"><Alert variant="warning" title="Booking cancelled" description={booking.cancellation?.reason || "This booking was cancelled."} /></div>
      ) : null}
      {booking.status === "REJECTED" || booking.status === "EXPIRED" ? (
        <div className="mt-6"><Alert variant="warning" title={statusLabel(booking.status)} description="This booking didn't go through. You can try another dinner." /></div>
      ) : null}

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(320px,0.9fr)]">
        <div className="space-y-6">
          <section className="rounded-[var(--r-xl)] border border-separator bg-surface p-6">
            <h2 className="type-title-3 text-text">Booking details</h2>
            <dl className="mt-4 space-y-3 type-subhead">
              <div className="flex justify-between gap-4"><dt className="text-text-secondary">Booking ID</dt><dd className="text-text font-mono text-[13px]">{booking.id}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-text-secondary">Seats</dt><dd className="text-text tabular-nums">{booking.slots}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-text-secondary">Status</dt><dd className="text-text">{statusLabel(booking.status)}</dd></div>
            </dl>
            {booking.attendees?.length ? (
              <div className="mt-5">
                <p className="type-footnote text-text-secondary mb-2">Guests</p>
                <ul className="space-y-1">
                  {booking.attendees.map((a, i) => <li key={i} className="type-subhead text-text">{a.displayName}{a.dietaryNote ? <span className="text-text-secondary"> · {a.dietaryNote}</span> : null}</li>)}
                </ul>
              </div>
            ) : null}
            {booking.guestNote ? <p className="type-subhead text-text-secondary mt-5"><span className="text-text">Note:</span> {booking.guestNote}</p> : null}
          </section>

          <section className="rounded-[var(--r-xl)] border border-separator bg-surface p-6">
            <h2 className="type-title-3 text-text">Where</h2>
            {booking.status === "CONFIRMED" ? (
              <p className="type-body text-text-secondary mt-3">Exact address and access notes will appear here when the host has shared them.</p>
            ) : (
              <p className="type-body text-text-secondary mt-3">Exact address is shared after the booking is confirmed.</p>
            )}
          </section>

          {canCancel ? (
            <section className="rounded-[var(--r-xl)] border border-separator bg-surface p-6">
              <h2 className="type-title-3 text-text">Cancel booking</h2>
              <p className="type-subhead text-text-secondary mt-2">
                {isLateCancel ? "This cancellation is inside the free-cancellation window. The host's policy may apply." : "You can cancel this booking if your plans change."}
              </p>
              {cancelError ? <p className="type-subhead text-danger mt-3">{cancelError}</p> : null}
              {!cancelConfirm ? (
                <div className="mt-4"><Button variant="secondary" onClick={() => setCancelConfirm(true)}>Cancel booking</Button></div>
              ) : (
                <div className="mt-4 rounded-[var(--r-lg)] bg-bg-subtle p-4">
                  <p className="type-subhead text-text">{isLateCancel ? "This may be a late cancellation. Are you sure?" : "Cancel this booking?"}</p>
                  <div className="mt-4 flex gap-3">
                    <Button variant="danger" loading={cancel.isPending} onClick={onCancel}>Yes, cancel</Button>
                    <Button variant="secondary" onClick={() => setCancelConfirm(false)}>Keep booking</Button>
                  </div>
                </div>
              )}
            </section>
          ) : null}
        </div>

        <aside className="lg:sticky lg:top-24 h-fit rounded-[var(--r-xl)] border border-separator bg-surface p-6 shadow-[var(--shadow-2)]">
          <h2 className="type-title-3 text-text">Price breakdown</h2>
          <div className="mt-5 space-y-3">
            {booking.bill?.lines?.map((line, i) => (
              <div key={`${line.code}-${i}`} className="flex items-baseline justify-between gap-4 type-subhead">
                <span className="text-text-secondary">{line.description || line.code}</span>
                <span className="text-text tabular-nums">{money(line.amount)}</span>
              </div>
            ))}
            <div className="border-t border-separator pt-3 flex items-baseline justify-between gap-4">
              <span className="type-headline text-text">Total</span>
              <span className="type-headline text-text tabular-nums">{money(booking.bill?.total)}</span>
            </div>
          </div>
          <p className="type-footnote text-text-secondary mt-4">Pay at the dinner</p>
        </aside>
      </div>
    </main>
  );
}

export default function BookingDetailPage({ params }: { params: Promise<{ bookingId: string }> }) {
  const { bookingId } = use(params);
  return <Suspense fallback={<main className="container-content py-10"><Skeleton className="h-6 w-40" /><Skeleton className="h-12 w-80 mt-4" /><Skeleton className="h-64 w-full mt-8 rounded-[var(--r-xl)]" /></main>}><BookingDetailContent bookingId={bookingId} /></Suspense>;
}
