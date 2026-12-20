"use client";

import { useState } from "react";
import { useSession } from "@/components/providers/session-provider";
import {
  useBookingDecision,
  useCreateMenu,
  useDinnerAction,
  useHostBookings,
  useHostProfile,
  useMenuAction,
  useMyDinners,
  useMyMenus,
  useSaveHostProfile,
  type Booking,
  type Menu,
} from "@/features/host/api";
import { HostGate } from "./host-gate";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { formatDinnerDateTime, formatMoneyMinor } from "@/lib/format";
import { parseProblem } from "@/lib/api/problem";
import { messageForError } from "@/lib/api/errors";
import type { components } from "@/lib/api/schema";

const tabs = ["Dinners", "Bookings", "Menus", "Profile"] as const;
type Tab = (typeof tabs)[number];
const activeBookingStatuses = new Set(["REQUESTED", "PENDING_HOST_APPROVAL", "CONFIRMED"]);

export default function HostDashboardPage() {
  return <HostGate><HostDashboard /></HostGate>;
}

function HostDashboard() {
  const [tab, setTab] = useState<Tab>("Dinners");
  return (
    <main className="container-content py-10">
      <p className="type-subhead text-text-secondary">Host</p>
      <h1 className="type-title-1 text-text mt-2">Dashboard</h1>
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <Shortcut title="Create menu" description="Plan the courses and dishes you’ll serve." href="/host/menus/new" />
        <Shortcut title="Create dinner" description="Set the date, venue, seats, and price." href="/host/dinners/new" />
      </div>
      <div className="mt-8 flex flex-wrap gap-2">
        {tabs.map((value) => (
          <button key={value} type="button" onClick={() => setTab(value)} className={`rounded-pill px-4 py-2 type-subhead font-medium ${tab === value ? "bg-surface-raised text-text shadow-[var(--shadow-1)] ring-1 ring-separator" : "bg-bg-subtle text-text"}`}>{value}</button>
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

function Shortcut({ title, description, href }: { title: string; description: string; href: string }) {
  return (
    <a href={href} className="rounded-[var(--r-xl)] border border-separator bg-surface p-5 transition-colors hover:bg-bg-subtle">
      <p className="type-headline text-text">{title}</p>
      <p className="type-subhead text-text-secondary mt-1">{description}</p>
    </a>
  );
}

function DinnersTab() {
  const { data: dinners, isLoading, error, refetch } = useMyDinners();
  const { data: bookings } = useHostBookings();
  const action = useDinnerAction();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const showError = (cause: unknown) => setErrorMessage(messageForError(parseProblem(cause)).message);
  const upcoming = (dinners ?? []).filter((d) => d.status === "DRAFT" || d.status === "PUBLISHED" || d.status === "BOOKING_CLOSED");

  return (
    <div>
      <h2 className="type-title-3 text-text">Upcoming dinners</h2>
      {errorMessage ? <p className="type-subhead text-danger mt-3">{errorMessage}</p> : null}
      {isLoading ? <div className="mt-6 space-y-4">{Array.from({ length: 2 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-[var(--r-xl)]" />)}</div> : error ? (
        <div className="mt-6"><Alert variant="danger" title="Couldn't load dinners" description="Try again." /><div className="mt-3"><Button variant="secondary" onClick={() => void refetch()}>Try again</Button></div></div>
      ) : upcoming.length === 0 ? (
        <div className="mt-6 rounded-[var(--r-xl)] bg-bg-subtle px-6 py-10"><p className="type-headline text-text">No dinners yet</p><p className="type-body text-text-secondary mt-2">Create a draft from an active menu, then publish it.</p><div className="mt-5"><Button href="/host/dinners/new">Create dinner</Button></div></div>
      ) : (
        <div className="mt-6 space-y-4">
          {upcoming.map((dinner) => {
            const seats = (bookings ?? []).filter((b) => b.dinnerId === dinner.id && activeBookingStatuses.has(b.status ?? "")).reduce((sum, b) => sum + (b.slots ?? 0), 0);
            const total = dinner.capacity?.totalSlots ?? 0;
            return (
              <div key={dinner.id} className="rounded-[var(--r-xl)] border border-separator bg-surface p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="type-footnote text-text-secondary">{dinner.status ?? "DRAFT"}{dinner.id ? ` · ${dinner.id.slice(0, 8)}` : ""}</p>
                    <p className="type-headline text-text mt-1">{dinner.title ?? "Dinner"}</p>
                    <p className="type-subhead text-text-secondary mt-1">{dinner.startAt && dinner.timeZone ? formatDinnerDateTime(dinner.startAt, dinner.timeZone) : "Schedule not set"}{dinner.pricePerSlot ? ` · ${formatMoneyMinor(dinner.pricePerSlot.amount, dinner.pricePerSlot.currency)} per seat` : ""}</p>
                    <p className="type-footnote text-text-secondary mt-2">{seats} of {total} seats filled</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" variant="secondary" href={`/host/dinners/${dinner.id}`}>Manage</Button>
                    {dinner.status === "DRAFT" && dinner.id ? <Button size="sm" variant="secondary" loading={action.isPending} onClick={() => void action.mutateAsync({ id: dinner.id!, action: "publish" }).catch(showError)}>Publish</Button> : null}
                    {dinner.status === "PUBLISHED" && dinner.id ? <Button size="sm" variant="tertiary" loading={action.isPending} onClick={() => void action.mutateAsync({ id: dinner.id!, action: "close-booking" }).catch(showError)}>Close booking</Button> : null}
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
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const pending = (bookings ?? []).filter((b) => b.status === "REQUESTED" || b.status === "PENDING_HOST_APPROVAL");

  return (
    <div>
      <h2 className="type-title-3 text-text">Requests waiting for you</h2>
      {errorMessage ? <p className="type-subhead text-danger mt-3">{errorMessage}</p> : null}
      {notice ? <p className="type-subhead text-success mt-3">{notice}</p> : null}
      {isLoading ? <div className="mt-6 space-y-4">{Array.from({ length: 2 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-[var(--r-xl)]" />)}</div> : error ? (
        <div className="mt-6"><Alert variant="danger" title="Couldn't load bookings" description="Try again." /><div className="mt-3"><Button variant="secondary" onClick={() => void refetch()}>Try again</Button></div></div>
      ) : pending.length === 0 ? (
        <div className="mt-6 rounded-[var(--r-xl)] bg-bg-subtle px-6 py-10"><p className="type-headline text-text">No requests waiting</p><p className="type-body text-text-secondary mt-2">When guests request a seat, you’ll see it here with the approval deadline.</p></div>
      ) : (
        <div className="mt-6 space-y-4">
          {pending.map((booking) => (
            <PendingBooking key={booking.id} booking={booking} busy={decision.isPending} onDecision={async (kind, reason) => {
              setErrorMessage(null); setNotice(null);
              try {
                if (!booking.id) return;
                await decision.mutateAsync({ id: booking.id, action: kind, reason });
                setNotice(kind === "approve" ? "Booking approved" : "Booking declined");
              } catch (cause) { setErrorMessage(messageForError(parseProblem(cause)).message); }
            }} />
          ))}
        </div>
      )}
    </div>
  );
}

function PendingBooking({ booking, busy, onDecision }: { booking: Booking; busy: boolean; onDecision: (kind: "approve" | "reject", reason?: string) => Promise<void> }) {
  const [reason, setReason] = useState("");
  return (
    <div className="rounded-[var(--r-xl)] border border-separator bg-surface p-5">
      <p className="type-footnote text-text-secondary">{booking.status}{booking.approvalDeadline ? ` · decide by ${formatDinnerDateTime(booking.approvalDeadline, "UTC")}` : ""}</p>
      <p className="type-headline text-text mt-1">{booking.slots ?? 0} seat{(booking.slots ?? 0) === 1 ? "" : "s"}</p>
      <p className="type-subhead text-text-secondary mt-1">{booking.dinnerTiming?.startAt && booking.dinnerTiming?.timeZone ? formatDinnerDateTime(booking.dinnerTiming.startAt, booking.dinnerTiming.timeZone) : "Booking"}{booking.guestNote ? ` · “${booking.guestNote}”` : ""}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <input aria-label="Decision reason" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason (optional)" className="min-h-11 flex-1 rounded-[var(--r-md)] bg-bg-subtle px-4 type-subhead" />
        <Button size="sm" disabled={busy} onClick={() => void onDecision("approve", reason || undefined)}>Approve</Button>
        <Button size="sm" variant="secondary" disabled={busy} onClick={() => void onDecision("reject", reason || undefined)}>Decline</Button>
      </div>
    </div>
  );
}

function MenusTab() {
  const { data: menus, isLoading, error, refetch } = useMyMenus();
  const create = useCreateMenu();
  const menuAction = useMenuAction();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <h2 className="type-title-3 text-text">Menus</h2>
        <Button loading={create.isPending} onClick={() => void create.mutateAsync({ title: "New menu", description: "Home-cooked dishes", sections: [{ name: "Mains", courseType: "MAIN", items: [{ name: "Signature dish" }] }] }).catch((cause) => setErrorMessage(messageForError(parseProblem(cause)).message))}>Create menu</Button>
      </div>
      {errorMessage ? <p className="type-subhead text-danger mt-3">{errorMessage}</p> : null}
      {isLoading ? <div className="mt-6 space-y-4">{Array.from({ length: 2 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-[var(--r-xl)]" />)}</div> : error ? (
        <div className="mt-6"><Alert variant="danger" title="Couldn't load menus" description="Try again." /><div className="mt-3"><Button variant="secondary" onClick={() => void refetch()}>Try again</Button></div></div>
      ) : (menus ?? []).length === 0 ? (
        <div className="mt-6 rounded-[var(--r-xl)] bg-bg-subtle px-6 py-10"><p className="type-headline text-text">No menus yet</p><p className="type-body text-text-secondary mt-2">Create a menu, add dishes to every course, then activate it.</p></div>
      ) : (
        <div className="mt-6 space-y-4">
          {(menus ?? []).map((menu) => <MenuRow key={menu.id} menu={menu} busy={menuAction.isPending} onAction={(action) => menu.id && menuAction.mutateAsync({ menuId: menu.id, action }).catch((cause) => setErrorMessage(messageForError(parseProblem(cause)).message))} />)}
        </div>
      )}
    </div>
  );
}

function MenuRow({ menu, busy, onAction }: { menu: Menu; busy: boolean; onAction: (action: "activate" | "archive") => void }) {
  return (
    <div className="rounded-[var(--r-xl)] border border-separator bg-surface p-5 flex flex-wrap items-start justify-between gap-4">
      <div>
        <p className="type-footnote text-text-secondary">{menu.status ?? "DRAFT"}{menu.version ? ` · v${menu.version}` : ""}</p>
        <p className="type-headline text-text mt-1">{menu.title}</p>
        <p className="type-subhead text-text-secondary mt-1">{(menu.sections ?? []).length} courses</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="secondary" href={`/host/menus/${menu.id}`}>Edit</Button>
        {menu.status !== "ACTIVE" ? <Button size="sm" disabled={busy} onClick={() => onAction("activate")}>Activate</Button> : <Button size="sm" variant="tertiary" disabled={busy} onClick={() => onAction("archive")}>Archive</Button>}
      </div>
    </div>
  );
}

function ProfileTab() {
  const { session } = useSession();
  const { data: profile, isLoading } = useHostProfile();
  const save = useSaveHostProfile();
  return (
    <div className="max-w-2xl rounded-[var(--r-xl)] border border-separator bg-surface p-6">
      <h2 className="type-title-3 text-text">Host profile</h2>
      <p className="type-body text-text-secondary mt-2">This is shown to guests. {session?.user.email}</p>
      {isLoading ? <div className="mt-6 space-y-3"><Skeleton className="h-12" /><Skeleton className="h-24" /></div> : (
        <ProfileForm key={profile?.hostId ?? "new"} profile={profile} saving={save.isPending} onSave={(body) => save.mutateAsync(body)} />
      )}
    </div>
  );
}

function ProfileForm({
  profile,
  saving,
  onSave,
}: {
  profile: components["schemas"]["HostProfileResponse"] | null | undefined;
  saving: boolean;
  onSave: (body: components["schemas"]["HostProfileRequest"]) => Promise<unknown>;
}) {
  const [displayName, setDisplayName] = useState(profile?.displayName ?? "");
  const [bio, setBio] = useState(profile?.bio ?? "");
  const [cuisines, setCuisines] = useState((profile?.cuisines ?? []).join(", "));
  const [languages, setLanguages] = useState((profile?.languages ?? []).join(", "));
  const [city, setCity] = useState(profile?.homeBase?.city ?? "");
  const [countryCode, setCountryCode] = useState(profile?.homeBase?.countryCode ?? "IN");
  const [msg, setMsg] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  return (
    <div className="mt-6 space-y-4">
      <label className="block"><span className="type-footnote text-text-secondary">Display name</span><input value={displayName} onChange={(e) => setDisplayName(e.target.value)} className="mt-2 min-h-12 w-full rounded-[var(--r-md)] bg-bg-subtle px-4" /></label>
      <label className="block"><span className="type-footnote text-text-secondary">Bio</span><div className="mt-2"><Textarea value={bio} onChange={(e) => setBio(e.target.value)} /></div></label>
      <label className="block"><span className="type-footnote text-text-secondary">Cuisines (comma separated)</span><input value={cuisines} onChange={(e) => setCuisines(e.target.value)} className="mt-2 min-h-12 w-full rounded-[var(--r-md)] bg-bg-subtle px-4" /></label>
      <label className="block"><span className="type-footnote text-text-secondary">Languages (comma separated)</span><input value={languages} onChange={(e) => setLanguages(e.target.value)} className="mt-2 min-h-12 w-full rounded-[var(--r-md)] bg-bg-subtle px-4" /></label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block"><span className="type-footnote text-text-secondary">City</span><input value={city} onChange={(e) => setCity(e.target.value)} className="mt-2 min-h-12 w-full rounded-[var(--r-md)] bg-bg-subtle px-4" /></label>
        <label className="block"><span className="type-footnote text-text-secondary">Country code</span><input value={countryCode} onChange={(e) => setCountryCode(e.target.value.toUpperCase())} className="mt-2 min-h-12 w-full rounded-[var(--r-md)] bg-bg-subtle px-4" /></label>
      </div>
      {msg ? <p className="type-subhead text-success">{msg}</p> : null}
      {errorMessage ? <p className="type-subhead text-danger">{errorMessage}</p> : null}
      <Button loading={saving} onClick={async () => {
        setErrorMessage(null); setMsg(null);
        try {
          await onSave({ displayName, bio, cuisines: splitList(cuisines), languages: splitList(languages), homeBase: city ? { city, countryCode } : undefined });
          setMsg("Profile saved.");
        } catch (cause) { setErrorMessage(messageForError(parseProblem(cause)).message); }
      }}>Save profile</Button>
    </div>
  );
}

function splitList(value: string) {
  return value.split(",").map((s) => s.trim()).filter(Boolean);
}
