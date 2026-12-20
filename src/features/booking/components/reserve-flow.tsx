"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { components } from "@/lib/api/schema";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Alert } from "@/components/ui/alert";
import { formatDinnerDateTime, formatMoneyMinor } from "@/lib/format";
import { useQuote } from "@/features/booking/use-quote";
import { useCreateBooking, createIdempotencyKey } from "@/features/booking/api";
import { parseProblem, type AppError } from "@/lib/api/problem";
import { messageForError } from "@/lib/api/errors";
import { useSession } from "@/components/providers/session-provider";

type Dinner = components["schemas"]["DinnerDetailsResponse"];

type Attendee = { displayName: string; dietaryNote: string; isPrimary: boolean };

function money(amount?: { amount: number; currency: string } | null) {
  if (!amount) return "—";
  return formatMoneyMinor(amount.amount, amount.currency);
}

function lineLabel(code?: string) {
  switch (code) {
    case "SEAT": return "Seats";
    case "PLATFORM_FEE": return "Service fee";
    case "TAX": return "Tax";
    default: return "Item";
  }
}

export function ReserveFlow({ dinner, initialSeats }: { dinner: Dinner; initialSeats?: number }) {
  const router = useRouter();
  const { session } = useSession();
  const min = dinner.capacity?.minSlotsPerBooking ?? 1;
  const max = Math.min(dinner.capacity?.maxSlotsPerBooking ?? 10, Math.max(0, dinner.availableSlots ?? 0) || (dinner.capacity?.maxSlotsPerBooking ?? 10));
  const [seats] = useState(() => Math.min(Math.max(min, initialSeats ?? min), Math.max(min, max)));
  const [note, setNote] = useState("");
  const [attendees, setAttendees] = useState<Attendee[]>(() => {
    const count = Math.min(Math.max(min, initialSeats ?? min), Math.max(min, max));
    return Array.from({ length: count }, (_, i) => ({ displayName: i === 0 ? (session?.user.email?.split("@")[0] ?? "") : "", dietaryNote: "", isPrimary: i === 0 }));
  });
  const [idempotencyKey, setIdempotencyKey] = useState(() => createIdempotencyKey());
  const [serverError, setServerError] = useState<AppError | null>(null);
  const [priceChanged, setPriceChanged] = useState<{ total: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const { quote, loading: quoteLoading, error: quoteError, refresh } = useQuote(dinner.dinnerId, seats, !!dinner.dinnerId);
  const createBooking = useCreateBooking();

  const bill = quote?.bill;
  const canSubmit = !!quote && !quoteLoading && !submitting && !!dinner.dinnerId && attendees.every((a) => a.displayName.trim().length > 0);

  const title = dinner.title ?? "Dinner";
  const when = dinner.startAt && dinner.timeZone ? formatDinnerDateTime(dinner.startAt, dinner.timeZone) : null;

  const onSubmit = async () => {
    if (!dinner.dinnerId || !quote) return;
    setSubmitting(true);
    setServerError(null);
    try {
      const booking = await createBooking.mutateAsync({
        idempotencyKey,
        body: {
          dinnerId: dinner.dinnerId,
          slots: seats,
          quotedPricingVersion: quote.pricingVersion ?? 1,
          guestNote: note.trim() || undefined,
          attendees: attendees.map((a) => ({ displayName: a.displayName.trim(), dietaryNote: a.dietaryNote.trim() || null, isPrimary: a.isPrimary })),
        },
      });
      if (booking?.id) router.push(`/bookings/${booking.id}?created=1`);
    } catch (e) {
      const err = parseProblem(e);
      if (err.code === "PRICE_CHANGED") {
        const latest = await refresh();
        const total = latest?.bill?.total ? money(latest.bill.total) : "updated total";
        setPriceChanged({ total });
        setIdempotencyKey(createIdempotencyKey()); // new attempt after reviewing new price
      } else if (err.code === "SOLD_OUT" || err.code === "BOOKING_CLOSED" || err.code === "DINNER_NOT_AVAILABLE") {
        setServerError(err);
      } else if (err.code === "SLOTS_OUT_OF_RANGE") {
        setServerError(err);
      } else {
        setServerError(err);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const errUi = serverError ? messageForError(serverError, { min, max, total: priceChanged?.total }) : null;
  const errAction = errUi?.action;

  return (
    <main className="container-content py-8 sm:py-10">
      <div className="max-w-5xl mx-auto">
        <p className="type-subhead text-text-secondary">Reserve</p>
        <h1 className="type-title-1 text-text mt-2">Confirm your booking</h1>

        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(320px,0.9fr)]">
          <div className="space-y-6">
            <section className="rounded-[var(--r-xl)] border border-separator bg-surface p-6">
              <h2 className="type-title-3 text-text">Dinner</h2>
              <p className="type-headline text-text mt-3">{title}</p>
              {when ? <p className="type-body text-text-secondary mt-1">{when}</p> : null}
              <p className="type-body text-text-secondary mt-1">{dinner.publicArea?.locality ?? "Neighbourhood shared after confirmation"}</p>
              <p className="type-subhead text-text mt-4">{seats} seat{seats === 1 ? "" : "s"}</p>
            </section>

            <section className="rounded-[var(--r-xl)] border border-separator bg-surface p-6">
              <h2 className="type-title-3 text-text">Guests</h2>
              <p className="type-subhead text-text-secondary mt-2">Add a name for each seat so the host knows who to expect.</p>
              <div className="mt-5 space-y-4">
                {attendees.map((a, i) => (
                  <div key={i} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <label className="block">
                      <span className="type-footnote text-text-secondary">Guest {i + 1} name</span>
                      <input
                        value={a.displayName}
                        onChange={(e) => {
                          const v = e.target.value;
                          setAttendees((prev) => prev.map((p, idx) => idx === i ? { ...p, displayName: v } : p));
                        }}
                        className="mt-2 min-h-12 w-full rounded-[var(--r-md)] bg-bg-subtle px-4 py-3 type-body text-text outline-none"
                        placeholder={i === 0 ? "Your name" : "Guest name"}
                        required
                      />
                    </label>
                    <label className="block">
                      <span className="type-footnote text-text-secondary">Dietary note (optional)</span>
                      <input
                        value={a.dietaryNote}
                        onChange={(e) => {
                          const v = e.target.value;
                          setAttendees((prev) => prev.map((p, idx) => idx === i ? { ...p, dietaryNote: v } : p));
                        }}
                        className="mt-2 min-h-12 w-full rounded-[var(--r-md)] bg-bg-subtle px-4 py-3 type-body text-text outline-none"
                        placeholder="e.g. no nuts"
                      />
                    </label>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-[var(--r-xl)] border border-separator bg-surface p-6">
              <h2 className="type-title-3 text-text">Note to host</h2>
              <p className="type-subhead text-text-secondary mt-2">Optional. Share allergies or anything the host should know.</p>
              <div className="mt-4">
                <Textarea value={note} onChange={(e) => setNote(e.target.value.slice(0, 500))} placeholder="Thanks for hosting!" rows={4} />
                <p className="type-footnote text-text-secondary mt-2">{note.length}/500</p>
              </div>
            </section>
          </div>

          <aside className="lg:sticky lg:top-24 h-fit rounded-[var(--r-xl)] border border-separator bg-surface p-6 shadow-[var(--shadow-2)]">
            <h2 className="type-title-3 text-text">Price breakdown</h2>
            <div className="mt-5 space-y-3" aria-live="polite">
              {quoteLoading && !bill ? (
                <div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-5 rounded bg-bg-subtle animate-pulse" />)}</div>
              ) : bill ? (
                <>
                  {bill.lines?.map((line, i) => (
                    <div key={`${line.code}-${i}`} className="flex items-baseline justify-between gap-4 type-subhead">
                      <span className="text-text-secondary">{line.description || lineLabel(line.code)}</span>
                      <span className="text-text tabular-nums">{money(line.amount)}</span>
                    </div>
                  ))}
                  <div className="border-t border-separator pt-3 flex items-baseline justify-between gap-4">
                    <span className="type-headline text-text">Total</span>
                    <span className="type-headline text-text tabular-nums">{money(bill.total)}</span>
                  </div>
                </>
              ) : (
                <p className="type-subhead text-text-secondary">{quoteError ? "Couldn't load price breakdown." : "Loading price…"}</p>
              )}
            </div>

            <p className="type-footnote text-text-secondary mt-4">Pay at the dinner</p>
            {dinner.cancellationPolicy ? (
              <p className="type-footnote text-text-secondary mt-2">Free cancellation until {dinner.cancellationPolicy.freeCancellationHoursBeforeStart} hours before the dinner.</p>
            ) : null}

            {priceChanged ? (
              <div className="mt-4">
                <Alert variant="warning" title="Price updated" description={`The price changed. New total: ${priceChanged.total}. Review the new total before reserving.`} />
              </div>
            ) : null}
            {errUi ? (
              <div className="mt-4">
                <Alert variant="danger" title="Couldn't reserve" description={errUi.message} />
                {errAction && "href" in errAction && errAction.href ? <div className="mt-3"><Button variant="secondary" size="sm" href={errAction.href}>{errAction.label}</Button></div> : null}
              </div>
            ) : null}

            <div className="mt-6">
              <Button className="w-full" loading={submitting} disabled={!canSubmit} onClick={onSubmit}>
                {dinner.bookingMode === "REQUIRES_APPROVAL" ? "Request to book" : "Reserve"}
              </Button>
            </div>
            <p className="type-footnote text-text-secondary mt-3">By reserving, you agree to the house rules and cancellation policy.</p>
          </aside>
        </div>
      </div>
    </main>
  );
}
