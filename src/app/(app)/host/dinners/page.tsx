"use client";

import { useState } from "react";
import { useHostBookings, useMyDinners } from "@/features/host/api";
import { HostGate } from "../host-gate";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDinnerDateTime, formatMoneyMinor } from "@/lib/format";

const activeBookingStatuses = new Set(["REQUESTED", "PENDING_HOST_APPROVAL", "CONFIRMED"]);
const statuses = ["All", "DRAFT", "PUBLISHED", "BOOKING_CLOSED", "COMPLETED", "CANCELLED"] as const;

export default function HostDinnersPage() {
  return <HostGate><DinnersList /></HostGate>;
}

function DinnersList() {
  const { data: dinners, isLoading, error, refetch } = useMyDinners();
  const { data: bookings } = useHostBookings();
  const [status, setStatus] = useState<(typeof statuses)[number]>("All");

  const visible = (dinners ?? []).filter((dinner) => status === "All" || dinner.status === status);

  return (
    <main className="container-content py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="type-subhead text-text-secondary">Host · Dinners</p>
          <h1 className="type-title-1 text-text mt-2">Your dinners</h1>
        </div>
        <Button href="/host/dinners/new">Create dinner</Button>
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        {statuses.map((value) => (
          <button key={value} type="button" onClick={() => setStatus(value)} className={`rounded-pill px-4 py-2 type-subhead font-medium ${status === value ? "bg-surface-raised text-text shadow-[var(--shadow-1)] ring-1 ring-separator" : "bg-bg-subtle text-text"}`}>
            {value === "All" ? "All" : value.toLowerCase().replace("_", " ")}
          </button>
        ))}
      </div>

      <div className="mt-6">
        {isLoading ? <div className="space-y-4">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-[var(--r-xl)]" />)}</div> : error ? (
          <Alert variant="danger" title="Couldn't load dinners" description="Try again." />
        ) : visible.length === 0 ? (
          <div className="rounded-[var(--r-xl)] bg-bg-subtle px-6 py-10">
            <p className="type-headline text-text">No dinners to show</p>
            <p className="type-body text-text-secondary mt-2">Create a dinner from an active menu, then publish it for guests.</p>
            <div className="mt-5"><Button href="/host/dinners/new">Create dinner</Button></div>
          </div>
        ) : (
          <div className="space-y-4">
            {visible.map((dinner) => {
              const used = (bookings ?? []).filter((b) => b.dinnerId === dinner.id && activeBookingStatuses.has(b.status ?? "")).reduce((sum, b) => sum + (b.slots ?? 0), 0);
              const total = dinner.capacity?.totalSlots ?? 0;
              return (
                <div key={dinner.id} className="rounded-[var(--r-xl)] border border-separator bg-surface p-5">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <p className="type-footnote text-text-secondary">{dinner.status ?? "DRAFT"}</p>
                      <p className="type-headline text-text mt-1">{dinner.title ?? "Untitled dinner"}</p>
                      <p className="type-subhead text-text-secondary mt-1">
                        {dinner.startAt && dinner.timeZone ? formatDinnerDateTime(dinner.startAt, dinner.timeZone) : "Schedule not set"}
                        {dinner.pricePerSlot ? ` · ${formatMoneyMinor(dinner.pricePerSlot.amount, dinner.pricePerSlot.currency)} per seat` : ""}
                      </p>
                      <p className="type-footnote text-text-secondary mt-2">{used} of {total} seats filled</p>
                    </div>
                    <Button size="sm" variant="secondary" href={`/host/dinners/${dinner.id}`}>Manage</Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
      {error ? <div className="mt-4"><Button variant="secondary" onClick={() => void refetch()}>Try again</Button></div> : null}
    </main>
  );
}
