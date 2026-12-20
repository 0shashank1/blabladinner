"use client";

import { use, useState } from "react";
import {
  useBookingDecision,
  useDinner,
  useDinnerAction,
  useDinnerBookings,
  useRecordNoShow,
  type Booking,
  type Dinner,
} from "@/features/host/api";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { Sheet } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDinnerDateTime, formatMoneyMinor } from "@/lib/format";
import { parseProblem } from "@/lib/api/problem";
import { messageForError } from "@/lib/api/errors";

const tabs = ["Overview", "Reservations", "Details"] as const;
type Tab = (typeof tabs)[number];

const activeStatuses = new Set(["REQUESTED", "PENDING_HOST_APPROVAL", "CONFIRMED"]);

export function DinnerManager({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data: dinner, isLoading, error, refetch } = useDinner(id);
  const { data: bookings, isLoading: bookingsLoading } = useDinnerBookings(id);
  const action = useDinnerAction();
  const decision = useBookingDecision();
  const noShow = useRecordNoShow();
  const [tab, setTab] = useState<Tab>("Overview");
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const showError = (cause: unknown) => setErrorMessage(messageForError(parseProblem(cause)).message);
  const runAction = async (kind: "publish" | "close-booking" | "reopen-booking" | "complete" | "cancel", reason?: string) => {
    setErrorMessage(null); setNotice(null);
    try {
      await action.mutateAsync({ id, action: kind, reason });
      setCancelOpen(false);
      setNotice(kind === "publish" ? "Dinner published" : kind === "close-booking" ? "Booking closed" : kind === "reopen-booking" ? "Booking reopened" : kind === "complete" ? "Dinner completed" : "Dinner cancelled");
    } catch (cause) { showError(cause); }
  };

  if (isLoading || bookingsLoading) return <main className="container-content py-10"><Skeleton className="h-6 w-40" /><Skeleton className="h-12 w-80 mt-3" /><Skeleton className="h-96 w-full mt-8 rounded-[var(--r-xl)]" /></main>;
  if (error || !dinner) return <main className="container-content py-10"><Alert variant="danger" title="Couldn't load dinner" description="It may have been removed." /><div className="mt-4"><Button variant="secondary" onClick={() => void refetch()}>Try again</Button></div></main>;

  const list = bookings ?? [];
  const usedSlots = list.filter((b) => activeStatuses.has(b.status ?? "")).reduce((sum, b) => sum + (b.slots ?? 0), 0);
  const totalSlots = dinner.capacity?.totalSlots ?? 0;
  const percent = totalSlots > 0 ? Math.min(100, Math.round((usedSlots / totalSlots) * 100)) : 0;
  const pending = list.filter((b) => b.status === "REQUESTED" || b.status === "PENDING_HOST_APPROVAL");
  const canEdit = list.length === 0;

  return (
    <main className="container-content py-10">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="type-subhead text-text-secondary">Host · Dinner</p>
          <h1 className="type-title-1 text-text mt-2">{dinner.title ?? "Untitled dinner"}</h1>
          <p className="type-subhead text-text-secondary mt-2">{dinner.status ?? "DRAFT"}{dinner.startAt && dinner.timeZone ? ` · ${formatDinnerDateTime(dinner.startAt, dinner.timeZone)}` : ""}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" href="/host">Back to dashboard</Button>
          {dinner.status === "DRAFT" ? <Button href={`/host/dinners/new?draft=${dinner.id}`}>Continue draft</Button> : null}
          {dinner.status === "DRAFT" ? <Button variant="secondary" loading={action.isPending} onClick={() => void runAction("publish")}>Publish dinner</Button> : null}
          {dinner.status === "PUBLISHED" ? <Button variant="secondary" loading={action.isPending} onClick={() => void runAction("close-booking")}>Close booking</Button> : null}
          {dinner.status === "BOOKING_CLOSED" ? <Button variant="secondary" loading={action.isPending} onClick={() => void runAction("reopen-booking")}>Reopen booking</Button> : null}
          {dinner.status !== "CANCELLED" && dinner.status !== "COMPLETED" && dinner.status !== "DRAFT" ? <Button variant="secondary" loading={action.isPending} onClick={() => void runAction("complete")}>Complete dinner</Button> : null}
          {dinner.status !== "CANCELLED" && dinner.status !== "COMPLETED" ? <Button variant="tertiary" onClick={() => setCancelOpen(true)}>Cancel dinner</Button> : null}
        </div>
      </div>

      {notice ? <div className="mt-5"><Alert variant="success" title={notice} /></div> : null}
      {errorMessage ? <div className="mt-5"><Alert variant="danger" title="Couldn't complete action" description={errorMessage} /></div> : null}

      <div className="mt-6 flex flex-wrap gap-2">
        {tabs.map((value) => (
          <button key={value} type="button" onClick={() => setTab(value)} className={`rounded-pill px-4 py-2 type-subhead font-medium ${tab === value ? "bg-surface-raised text-text shadow-[var(--shadow-1)] ring-1 ring-separator" : "bg-bg-subtle text-text"}`}>{value}</button>
        ))}
      </div>

      <div className="mt-6">
        {tab === "Overview" ? (
          <div className="grid gap-5 lg:grid-cols-2">
            <section className="rounded-[var(--r-xl)] border border-separator bg-surface p-6">
              <h2 className="type-title-3 text-text">Seats filled</h2>
              <p className="type-headline text-text mt-3">{usedSlots} of {totalSlots} seats</p>
              <div className="mt-3 h-2 w-full overflow-hidden rounded-pill bg-bg-subtle"><div className="h-full rounded-pill bg-accent" style={{ width: `${percent}%` }} /></div>
              <p className="type-footnote text-text-secondary mt-3">{pending.length} request{pending.length === 1 ? "" : "s"} waiting for you.</p>
            </section>
            <section className="rounded-[var(--r-xl)] border border-separator bg-surface p-6">
              <h2 className="type-title-3 text-text">At a glance</h2>
              <dl className="mt-4 space-y-2 type-subhead">
                <div className="flex justify-between gap-4"><dt className="text-text-secondary">Area</dt><dd>{dinner.publicArea?.locality ?? "Not set"}</dd></div>
                <div className="flex justify-between gap-4"><dt className="text-text-secondary">Price per seat</dt><dd>{dinner.pricePerSlot ? formatMoneyMinor(dinner.pricePerSlot.amount, dinner.pricePerSlot.currency) : "—"}</dd></div>
                <div className="flex justify-between gap-4"><dt className="text-text-secondary">Booking</dt><dd>{dinner.bookingPolicy?.mode === "INSTANT" ? "Instant" : "Request to book"}</dd></div>
                <div className="flex justify-between gap-4"><dt className="text-text-secondary">Closing</dt><dd>{dinner.bookingClosesAt && dinner.timeZone ? formatDinnerDateTime(dinner.bookingClosesAt, dinner.timeZone) : "—"}</dd></div>
              </dl>
            </section>
          </div>
        ) : null}

        {tab === "Reservations" ? (
          <div className="space-y-4">
            <div className="rounded-[var(--r-xl)] border border-separator bg-surface p-6">
              <h2 className="type-title-3 text-text">Requests waiting for you</h2>
              {pending.length === 0 ? <p className="type-body text-text-secondary mt-2">No requests are waiting. Check Bookings for updates.</p> : null}
            </div>
            {list.map((booking) => (
              <ReservationRow
                key={booking.id}
                booking={booking}
                dinner={dinner}
                busy={decision.isPending || noShow.isPending}
                onDecision={async (kind, reason) => {
                  setErrorMessage(null);
                  try {
                    if (!booking.id) return;
                    await decision.mutateAsync({ id: booking.id, action: kind, reason });
                    setNotice(kind === "approve" ? "Booking approved" : "Booking declined");
                  } catch (cause) { showError(cause); }
                }}
                onNoShow={async () => {
                  setErrorMessage(null);
                  try {
                    if (!booking.id) return;
                    await noShow.mutateAsync(booking.id);
                    setNotice("No-show recorded");
                  } catch (cause) { showError(cause); }
                }}
              />
            ))}
          </div>
        ) : null}

        {tab === "Details" ? (
          <section className="max-w-3xl rounded-[var(--r-xl)] border border-separator bg-surface p-6">
            <h2 className="type-title-3 text-text">Dinner details</h2>
            {!canEdit ? <div className="mt-3"><Alert variant="info" title="Details are locked" description="The API does not allow editing these fields after guests have booked." /></div> : null}
            <dl className="mt-5 space-y-3 type-subhead">
              <Row label="Description" value={dinner.description ?? "—"} />
              <Row label="Starts" value={dinner.startAt && dinner.timeZone ? formatDinnerDateTime(dinner.startAt, dinner.timeZone) : "—"} />
              <Row label="Ends" value={dinner.endAt && dinner.timeZone ? formatDinnerDateTime(dinner.endAt, dinner.timeZone) : "—"} />
              <Row label="Booking closes" value={dinner.bookingClosesAt && dinner.timeZone ? formatDinnerDateTime(dinner.bookingClosesAt, dinner.timeZone) : "—"} />
              <Row label="Capacity" value={`${dinner.capacity?.totalSlots ?? "—"} seats (${dinner.capacity?.minSlotsPerBooking ?? "—"}–${dinner.capacity?.maxSlotsPerBooking ?? "—"} per booking)`} />
              <Row label="Price" value={dinner.pricePerSlot ? formatMoneyMinor(dinner.pricePerSlot.amount, dinner.pricePerSlot.currency) : "—"} />
              <Row label="Cancellation" value={dinner.cancellationPolicy ? `${dinner.cancellationPolicy.type.toLowerCase()}, free until ${dinner.cancellationPolicy.freeCancellationHoursBeforeStart}h before start` : "—"} />
            </dl>
          </section>
        ) : null}
      </div>

      <Sheet
        open={cancelOpen}
        onOpenChange={setCancelOpen}
        title="Cancel dinner"
        footer={
          <div className="flex flex-wrap gap-3">
            <Button variant="danger" loading={action.isPending} onClick={() => void runAction("cancel", cancelReason || "Cancelled by host")}>Cancel dinner</Button>
            <Button variant="secondary" onClick={() => setCancelOpen(false)}>Keep dinner</Button>
          </div>
        }
      >
        <p className="type-body text-text">{list.length} booking{list.length === 1 ? "" : "s"} will be cancelled. Guests will see the cancelled status in Bookings.</p>
        <label className="mt-5 block"><span className="type-footnote text-text-secondary">Reason (optional)</span>
          <input value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} className="mt-2 min-h-12 w-full rounded-[var(--r-md)] bg-bg-subtle px-4" />
        </label>
      </Sheet>
    </main>
  );
}

function ReservationRow({ booking, dinner, busy, onDecision, onNoShow }: {
  booking: Booking; dinner: Dinner; busy: boolean;
  onDecision: (action: "approve" | "reject", reason?: string) => Promise<void>;
  onNoShow: () => Promise<void>;
}) {
  const [reason, setReason] = useState("");
  const needsDecision = booking.status === "REQUESTED" || booking.status === "PENDING_HOST_APPROVAL";
  return (
    <div className="rounded-[var(--r-xl)] border border-separator bg-surface p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="type-footnote text-text-secondary">{booking.status ?? "Booking"}{booking.approvalDeadline ? ` · decide by ${formatDinnerDateTime(booking.approvalDeadline, dinner.timeZone ?? "UTC")}` : ""}</p>
          <p className="type-headline text-text mt-1">{booking.slots ?? 0} seat{(booking.slots ?? 0) === 1 ? "" : "s"}</p>
          <p className="type-subhead text-text-secondary mt-1">{(booking.attendees ?? []).map((a) => a.displayName).join(", ") || "Guest"}</p>
          {booking.guestNote ? <p className="type-subhead text-text-secondary mt-1">“{booking.guestNote}”</p> : null}
          {(booking.attendees ?? []).some((a) => a.dietaryNote) ? (
            <p className="type-footnote text-text-secondary mt-2">Dietary notes: {(booking.attendees ?? []).filter((a) => a.dietaryNote).map((a) => `${a.displayName}: ${a.dietaryNote}`).join("; ")}</p>
          ) : null}
        </div>
        {needsDecision ? (
          <div className="w-full sm:w-72">
            <input aria-label="Decision reason" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason (optional)" className="min-h-11 w-full rounded-[var(--r-md)] bg-bg-subtle px-4 type-subhead" />
            <div className="mt-2 flex gap-2">
              <Button size="sm" disabled={busy} onClick={() => void onDecision("approve", reason || undefined)}>Approve</Button>
              <Button size="sm" variant="secondary" disabled={busy} onClick={() => void onDecision("reject", reason || undefined)}>Decline</Button>
            </div>
          </div>
        ) : booking.status === "CONFIRMED" ? (
          <Button size="sm" variant="secondary" disabled={busy} onClick={() => void onNoShow()}>Record no-show</Button>
        ) : null}
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return <div className="flex flex-wrap justify-between gap-3"><dt className="text-text-secondary">{label}</dt><dd className="text-right">{value}</dd></div>;
}
