"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { components } from "@/lib/api/schema";
import { Button } from "@/components/ui/button";
import { Stepper } from "@/components/ui/stepper";
import { formatMoneyMinor } from "@/lib/format";
import { useSession } from "@/components/providers/session-provider";

type Dinner = components["schemas"]["DinnerDetailsResponse"];
type Quote = components["schemas"]["QuoteResponse"];

function money(amount?: { amount: number; currency: string } | null) {
  if (!amount) return "—";
  return formatMoneyMinor(amount.amount, amount.currency);
}

function labelForLine(code?: string) {
  switch (code) {
    case "SEAT": return "Seats";
    case "PLATFORM_FEE": return "Service fee";
    case "TAX": return "Tax";
    case "TOTAL": return "Total";
    default: return "Item";
  }
}

export function BookingCard({ dinner, initialSeats }: { dinner: Dinner; initialSeats?: number }) {
  const router = useRouter();
  const { session } = useSession();
  const min = dinner.capacity?.minSlotsPerBooking ?? 1;
  const available = Math.max(0, dinner.availableSlots ?? 0);
  const max = Math.min(dinner.capacity?.maxSlotsPerBooking ?? 10, available || (dinner.capacity?.maxSlotsPerBooking ?? 10));
  const [seats, setSeats] = useState(() => {
    const base = initialSeats ?? min;
    return Math.min(Math.max(min, base), Math.max(min, max));
  });
  const [quote, setQuote] = useState<Quote | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [refreshKey, setRefreshKey] = useState(0);

  const soldOut = available <= 0;
  const closed = dinner.bookingClosesAt ? new Date(dinner.bookingClosesAt).getTime() < now : false;
  const ownDinner = !!(session?.user.id && dinner.hostId && session.user.id === dinner.hostId);

  useEffect(() => {
    if (soldOut || closed) return;
    const controller = new AbortController();
    const t = window.setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/v1/dinners/${dinner.dinnerId}/quotes`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ slots: seats }),
          signal: controller.signal,
        });
        const data = await res.json().catch(() => null);
        if (!res.ok) throw data;
        setQuote(data as Quote);
      } catch (e: unknown) {
        if (e instanceof DOMException && e.name === "AbortError") return;
        setError("Couldn't load price breakdown.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 300);
    return () => { controller.abort(); window.clearTimeout(t); };
  }, [seats, dinner.dinnerId, soldOut, closed, refreshKey]);

  useEffect(() => {
    if (!quote?.validUntil) return;
    const ms = new Date(quote.validUntil).getTime() - Date.now();
    if (ms <= 0) return;
    const id = window.setTimeout(() => setRefreshKey((k) => k + 1), ms);
    return () => window.clearTimeout(id);
  }, [quote?.validUntil]);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  const cta = useMemo(() => {
    if (soldOut) return { label: "Sold out", disabled: true, reason: "This dinner just filled up." };
    if (closed) return { label: "Booking closed", disabled: true, reason: "Booking for this dinner has closed." };
    if (ownDinner) return { label: "Reserve", disabled: true, reason: "You can't book your own dinner." };
    if (!session) return { label: "Log in to reserve", disabled: false, reason: null, href: `/login?next=${encodeURIComponent(`/dinners/${dinner.dinnerId}?seats=${seats}`)}` };
    return { label: dinner.bookingMode === "REQUIRES_APPROVAL" ? "Request to book" : "Reserve", disabled: false, reason: null };
  }, [soldOut, closed, ownDinner, session, dinner.bookingMode, dinner.dinnerId, seats]);

  const bill = quote?.bill;
  const price = dinner.pricePerSlot;

  return (
    <aside className="rounded-[var(--r-xl)] border border-separator bg-surface p-6 shadow-[var(--shadow-2)]">
      <div className="flex items-end justify-between gap-4">
        <div>
          {price ? <div className="type-title-3 text-text"><span className="tabular-nums">{formatMoneyMinor(price.amount, price.currency)}</span> <span className="type-body text-text-secondary">per seat</span></div> : null}
        </div>
      </div>

      <div className="mt-6 flex items-center justify-between gap-4">
        <div>
          <div className="type-subhead font-medium text-text">Seats</div>
          <div className="type-footnote text-text-secondary mt-1">{Math.max(0, dinner.availableSlots ?? 0)} seats left</div>
        </div>
        <Stepper value={seats} min={min} max={Math.max(min, max)} onChange={setSeats} label="seats" />
      </div>

      <div className="mt-6 space-y-3" aria-live="polite">
        {loading && !bill ? (
          <>
            <div className="h-5 rounded bg-bg-subtle animate-pulse" />
            <div className="h-5 rounded bg-bg-subtle animate-pulse" />
            <div className="h-5 rounded bg-bg-subtle animate-pulse" />
          </>
        ) : bill ? (
          <>
            {bill.lines?.map((line, i) => (
              <div key={`${line.code}-${i}`} className="flex items-baseline justify-between gap-4 type-subhead">
                <span className="text-text-secondary">{line.description || labelForLine(line.code)}</span>
                <span className="text-text tabular-nums">{money(line.amount)}</span>
              </div>
            ))}
            <div className="border-t border-separator pt-3 flex items-baseline justify-between gap-4">
              <span className="type-headline text-text">Total</span>
              <span className="type-headline text-text tabular-nums">{money(bill.total)}</span>
            </div>
          </>
        ) : (
          <p className="type-subhead text-text-secondary">{error ?? "Price breakdown will appear here."}</p>
        )}
      </div>

      <p className="type-footnote text-text-secondary mt-4">Pay at the dinner</p>
      {quote?.validUntil ? <p className="type-footnote text-text-secondary mt-1">Price held for {Math.max(1, Math.ceil((new Date(quote.validUntil).getTime() - now) / 60000))} min</p> : null}
      {cta.reason ? <p className="type-footnote text-text-secondary mt-3">{cta.reason}</p> : null}
      {seats === min && min > 1 ? <p className="type-footnote text-text-secondary mt-2">Minimum {min} seats per booking.</p> : null}
      {seats === max && max < (dinner.capacity?.maxSlotsPerBooking ?? max) ? <p className="type-footnote text-text-secondary mt-2">Only {available} seats left.</p> : null}
      {error && bill ? <p className="type-footnote text-danger mt-3">{error}</p> : null}

      <div className="mt-5">
        <Button className="w-full" disabled={cta.disabled} href={cta.href} onClick={!cta.href && !cta.disabled ? () => router.push(`/dinners/${dinner.dinnerId}/reserve?seats=${seats}`) : undefined}>
          {cta.label}
        </Button>
      </div>
      {dinner.cancellationPolicy ? (
        <p className="type-footnote text-text-secondary mt-4">
          Free cancellation until {dinner.cancellationPolicy.freeCancellationHoursBeforeStart} hours before the dinner.
        </p>
      ) : null}
    </aside>
  );
}
