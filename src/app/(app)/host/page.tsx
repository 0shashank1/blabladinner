"use client";

import { useState } from "react";
import { useSession } from "@/components/providers/session-provider";
import { useActivateMenu, useBookingDecision, useCreateDinner, useCreateMenu, useDinnerAction, useHostBookings, useMyDinners, useMyMenus } from "@/features/host/api";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDinnerDateTime, formatMoneyMinor } from "@/lib/format";
import { parseProblem } from "@/lib/api/problem";
import { messageForError } from "@/lib/api/errors";
const tabs = ["Dinners", "Bookings", "Menus", "Profile"] as const;

export default function HostDashboardPage() {
  const [tab, setTab] = useState<(typeof tabs)[number]>("Dinners");
  return (
    <main className="container-content py-10">
      <p className="type-subhead text-text-secondary">Host</p>
      <h1 className="type-title-1 text-text mt-2">Dashboard</h1>
      <div className="mt-6 flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button key={t} type="button" onClick={() => setTab(t)} className={`rounded-pill px-4 py-2 type-subhead font-medium ${tab === t ? "bg-text text-bg" : "bg-bg-subtle text-text"}`}>{t}</button>
        ))}
      </div>
      <div className="mt-8">
        {tab === "Dinners" ? <DinnersTab /> : null}
        {tab === "Bookings" ? <BookingsTab /> : null}
        {tab === "Menus" ? <MenusTab /> : null}
        {tab === "Profile" ? <ProfileTab /> : null}
      </div>
    </main>
  );
}

function DinnersTab() {
  const { data: dinners, isLoading, error, refetch } = useMyDinners();
  const { data: menus } = useMyMenus();
  const create = useCreateDinner();
  const action = useDinnerAction();
  const [err, setErr] = useState<string | null>(null);
  const activeMenu = (menus ?? []).find((m) => m.status === "ACTIVE");

  const createDraft = async () => {
    setErr(null);
    if (!activeMenu?.id) { setErr("Create and activate a menu first."); return; }
    const start = new Date(Date.now() + 7 * 86400000); const end = new Date(start.getTime() + 3 * 3600000); const close = new Date(start.getTime() - 6 * 3600000);
    try {
      await create.mutateAsync({
        menuId: activeMenu.id,
        title: "New hosted dinner",
        description: "A warm home-cooked dinner.",
        schedule: { startAt: start.toISOString(), endAt: end.toISOString(), timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Kolkata", bookingClosesAt: close.toISOString() },
        capacity: { totalSlots: 6, minSlotsPerBooking: 1, maxSlotsPerBooking: 4 },
        pricePerSlot: { amount: 120000, currency: "INR" },
        bookingPolicy: { mode: "INSTANT" },
        cancellationPolicy: { type: "MODERATE", freeCancellationHoursBeforeStart: 24 },
      });
    } catch (e) { setErr(messageForError(parseProblem(e)).message); }
  };

  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <h2 className="type-title-3 text-text">Your dinners</h2>
        <Button onClick={createDraft} loading={create.isPending}>Create dinner draft</Button>
      </div>
      {err ? <p className="type-subhead text-danger mt-3">{err}</p> : null}
      {isLoading ? <div className="mt-6 space-y-4">{Array.from({length:2}).map((_,i)=><Skeleton key={i} className="h-28 rounded-[var(--r-xl)]" />)}</div> : error ? <div className="mt-6"><Alert variant="danger" title="Couldn't load dinners" description="Try again." /><div className="mt-3"><Button variant="secondary" onClick={()=>refetch()}>Try again</Button></div></div> : (dinners ?? []).length === 0 ? (
        <div className="mt-6 rounded-[var(--r-xl)] bg-bg-subtle px-6 py-10"><p className="type-headline text-text">No dinners yet</p><p className="type-body text-text-secondary mt-2">Create a draft from an active menu, then publish it.</p></div>
      ) : (
        <div className="mt-6 space-y-4">
          {(dinners ?? []).map((d) => {
            const dinner = d as { id?: string; status?: string; title?: string; startAt?: string; timeZone?: string; pricePerSlot?: { amount: number; currency: string } };
            return (
            <div key={d.id} className="rounded-[var(--r-xl)] border border-separator bg-surface p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="type-footnote text-text-secondary">{dinner.status ?? "DRAFT"}</p>
                  <p className="type-headline text-text mt-1">{dinner.title ?? "Dinner"}</p>
                  <p className="type-subhead text-text-secondary mt-1">{dinner.startAt && dinner.timeZone ? formatDinnerDateTime(dinner.startAt, dinner.timeZone) : "Schedule not set"}{dinner.pricePerSlot ? ` · ${formatMoneyMinor(dinner.pricePerSlot.amount, dinner.pricePerSlot.currency)} per seat` : ""}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {dinner.status === "DRAFT" && dinner.id ? <Button size="sm" variant="secondary" onClick={() => action.mutate({ id: dinner.id!, action: "publish" })}>Publish</Button> : null}
                  {dinner.status === "PUBLISHED" && dinner.id ? <Button size="sm" variant="secondary" onClick={() => action.mutate({ id: dinner.id!, action: "close-booking" })}>Close booking</Button> : null}
                  {dinner.status !== "CANCELLED" && dinner.status !== "COMPLETED" && dinner.id ? <Button size="sm" variant="tertiary" onClick={() => action.mutate({ id: dinner.id!, action: "cancel" })}>Cancel</Button> : null}
                </div>
              </div>
            </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function BookingsTab() {
  const { data: bookings, isLoading, error, refetch } = useHostBookings();
  const decision = useBookingDecision();
  return (
    <div>
      <h2 className="type-title-3 text-text">Reservation requests</h2>
      {isLoading ? <div className="mt-6 space-y-4">{Array.from({length:2}).map((_,i)=><Skeleton key={i} className="h-24 rounded-[var(--r-xl)]" />)}</div> : error ? <div className="mt-6"><Alert variant="danger" title="Couldn't load bookings" description="Try again." /><div className="mt-3"><Button variant="secondary" onClick={()=>refetch()}>Try again</Button></div></div> : (bookings ?? []).length === 0 ? (
        <div className="mt-6 rounded-[var(--r-xl)] bg-bg-subtle px-6 py-10"><p className="type-headline text-text">No reservation requests</p><p className="type-body text-text-secondary mt-2">When guests book, requests will appear here.</p></div>
      ) : (
        <div className="mt-6 space-y-4">
          {(bookings ?? []).map((b) => (
            <div key={b.id} className="rounded-[var(--r-xl)] border border-separator bg-surface p-5 flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="type-footnote text-text-secondary">{b.status}</p>
                <p className="type-headline text-text mt-1">{b.slots} seat{(b.slots ?? 0) === 1 ? "" : "s"}</p>
                <p className="type-subhead text-text-secondary mt-1">{b.dinnerTiming?.startAt && b.dinnerTiming?.timeZone ? formatDinnerDateTime(b.dinnerTiming.startAt, b.dinnerTiming.timeZone) : "Booking"}</p>
              </div>
              {b.status === "PENDING_HOST_APPROVAL" || b.status === "REQUESTED" ? (
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => b.id && decision.mutate({ id: b.id, action: "approve" })}>Approve</Button>
                  <Button size="sm" variant="secondary" onClick={() => b.id && decision.mutate({ id: b.id, action: "reject" })}>Decline</Button>
                </div>
              ) : null}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function MenusTab() {
  const { data: menus, isLoading, error, refetch } = useMyMenus();
  const create = useCreateMenu();
  const activate = useActivateMenu();
  const [err, setErr] = useState<string | null>(null);
  const onCreate = async () => {
    setErr(null);
    try {
      await create.mutateAsync({ title: "New menu", description: "Home-cooked dishes", sections: [{ name: "Mains", courseType: "MAIN", items: [{ name: "Signature dish", description: "Describe your dish" }] }] });
    } catch (e) { setErr(messageForError(parseProblem(e)).message); }
  };
  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <h2 className="type-title-3 text-text">Menus</h2>
        <Button onClick={onCreate} loading={create.isPending}>Create menu</Button>
      </div>
      {err ? <p className="type-subhead text-danger mt-3">{err}</p> : null}
      {isLoading ? <div className="mt-6 space-y-4">{Array.from({length:2}).map((_,i)=><Skeleton key={i} className="h-24 rounded-[var(--r-xl)]" />)}</div> : error ? <div className="mt-6"><Alert variant="danger" title="Couldn't load menus" description="Try again." /><div className="mt-3"><Button variant="secondary" onClick={()=>refetch()}>Try again</Button></div></div> : (menus ?? []).length === 0 ? (
        <div className="mt-6 rounded-[var(--r-xl)] bg-bg-subtle px-6 py-10"><p className="type-headline text-text">No menus yet</p><p className="type-body text-text-secondary mt-2">Create a menu, add dishes to every course, then activate it.</p></div>
      ) : (
        <div className="mt-6 space-y-4">
          {(menus ?? []).map((m) => (
            <div key={m.id} className="rounded-[var(--r-xl)] border border-separator bg-surface p-5 flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="type-footnote text-text-secondary">{m.status ?? "DRAFT"}</p>
                <p className="type-headline text-text mt-1">{m.title}</p>
                <p className="type-subhead text-text-secondary mt-1">{(m.sections ?? []).length} sections</p>
              </div>
              {m.status !== "ACTIVE" && m.id ? <Button size="sm" variant="secondary" onClick={async () => { try { await activate.mutateAsync(m.id!); } catch (e) { setErr(messageForError(parseProblem(e)).message); } }}>Activate</Button> : null}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ProfileTab() {
  const { session } = useSession();
  return (
    <div className="max-w-2xl rounded-[var(--r-xl)] border border-separator bg-surface p-6">
      <h2 className="type-title-3 text-text">Host profile</h2>
      <p className="type-body text-text-secondary mt-2">You’re signed in as {session?.user.email}. Full host profile editing can be wired to the host profile API endpoint.</p>
      <p className="type-footnote text-text-secondary mt-4">Public profile, verification badge, and richer onboarding are planned; core host role and dashboard flows are available now.</p>
    </div>
  );
}
