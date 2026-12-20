"use client";

import { useState } from "react";
import { useSession } from "@/components/providers/session-provider";
import {
  useAddItem, useAddSection, useBookingDecision, useCreateDinner, useCreateMenu, useDeleteItem, useDeleteSection,
  useDinnerAction, useHostBookings, useHostProfile, useMenuAction, useMyDinners, useMyMenus, useReorderMenu, useSaveHostProfile,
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

const tabs = ["Dinners", "Bookings", "Menus", "Profile"] as const;

export default function HostDashboardPage() {
  return <HostGate><HostDashboard /></HostGate>;
}

function HostDashboard() {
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
  const [open, setOpen] = useState(false);
  const activeMenus = (menus ?? []).filter((m) => m.status === "ACTIVE");

  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <h2 className="type-title-3 text-text">Your dinners</h2>
        <Button onClick={() => setOpen((v) => !v)}>{open ? "Close" : "Create dinner"}</Button>
      </div>
      {open ? <DinnerWizard menus={activeMenus} onCancel={() => setOpen(false)} onCreate={async (body) => { setErr(null); try { await create.mutateAsync(body); setOpen(false); } catch (e) { setErr(messageForError(parseProblem(e)).message); } }} loading={create.isPending} /> : null}
      {err ? <p className="type-subhead text-danger mt-3">{err}</p> : null}
      {isLoading ? <div className="mt-6 space-y-4">{Array.from({length:2}).map((_,i)=><Skeleton key={i} className="h-28 rounded-[var(--r-xl)]" />)}</div> : error ? <div className="mt-6"><Alert variant="danger" title="Couldn't load dinners" description="Try again." /><div className="mt-3"><Button variant="secondary" onClick={()=>refetch()}>Try again</Button></div></div> : (dinners ?? []).length === 0 ? (
        <div className="mt-6 rounded-[var(--r-xl)] bg-bg-subtle px-6 py-10"><p className="type-headline text-text">No dinners yet</p><p className="type-body text-text-secondary mt-2">Create a draft from an active menu, then publish it.</p></div>
      ) : (
        <div className="mt-6 space-y-4">
          {(dinners ?? []).map((d) => {
            const dinner = d as { id?: string; status?: string; title?: string; startAt?: string; timeZone?: string; pricePerSlot?: { amount: number; currency: string }; availableSlots?: number };
            return (
            <div key={dinner.id} className="rounded-[var(--r-xl)] border border-separator bg-surface p-5">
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

function DinnerWizard({ menus, onCreate, onCancel, loading }: { menus: Menu[]; onCreate: (body: import('@/lib/api/schema').components['schemas']['DraftDinnerRequest']) => Promise<void>; onCancel: () => void; loading: boolean }) {
  const [step, setStep] = useState(0);
  const [menuId, setMenuId] = useState(menus[0]?.id ?? "");
  const [title, setTitle] = useState("Home-cooked dinner");
  const [description, setDescription] = useState("A warm meal shared at my table.");
  const [date, setDate] = useState(() => new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10));
  const [time, setTime] = useState("19:00");
  const [duration, setDuration] = useState(180);
  const [tz] = useState(() => Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Kolkata");
  const [totalSlots, setTotalSlots] = useState(6);
  const [minSlots, setMinSlots] = useState(1);
  const [maxSlots, setMaxSlots] = useState(4);
  const [price, setPrice] = useState(1200);
  const [currency] = useState("INR");
  const [mode, setMode] = useState<"INSTANT" | "REQUIRES_APPROVAL">("INSTANT");
  const [cancelPolicy, setCancelPolicy] = useState<"FLEXIBLE" | "MODERATE" | "STRICT">("MODERATE");
  const [freeHours, setFreeHours] = useState(24);

  const startAt = new Date(`${date}T${time}:00`);
  const endAt = new Date(startAt.getTime() + duration * 60000);
  const bookingClosesAt = new Date(startAt.getTime() - 6 * 3600000);
  const body = {
    menuId, title, description,
    schedule: { startAt: startAt.toISOString(), endAt: endAt.toISOString(), timeZone: tz, bookingClosesAt: bookingClosesAt.toISOString() },
    capacity: { totalSlots, minSlotsPerBooking: minSlots, maxSlotsPerBooking: maxSlots },
    pricePerSlot: { amount: Math.round(price * 100), currency },
    bookingPolicy: { mode },
    cancellationPolicy: { type: cancelPolicy, freeCancellationHoursBeforeStart: freeHours },
  };

  const canNext = step === 0 ? !!menuId : step === 1 ? !!title && !!date && !!time : step === 2 ? totalSlots >= 1 && maxSlots >= minSlots : true;

  return (
    <div className="mt-6 rounded-[var(--r-xl)] border border-separator bg-surface p-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="type-footnote text-text-secondary">Step {step + 1} of 5</p>
          <h3 className="type-title-3 text-text mt-1">{["Menu", "Schedule & details", "Capacity & price", "Rules", "Review & create"][step]}</h3>
        </div>
        <Button variant="tertiary" onClick={onCancel}>Cancel</Button>
      </div>
      {menus.length === 0 ? <div className="mt-4"><Alert variant="warning" title="No active menu" description="Create and activate a menu before publishing a dinner." /></div> : null}
      <div className="mt-6 space-y-4">
        {step === 0 ? (
          <label className="block"><span className="type-footnote text-text-secondary">Menu</span>
            <select value={menuId} onChange={(e) => setMenuId(e.target.value)} className="mt-2 min-h-12 w-full rounded-[var(--r-md)] bg-bg-subtle px-4 py-3">{menus.map((m) => <option key={m.id} value={m.id}>{m.title} ({m.status})</option>)}</select>
          </label>
        ) : null}
        {step === 1 ? (<>
          <label className="block"><span className="type-footnote text-text-secondary">Title</span><input value={title} onChange={(e)=>setTitle(e.target.value)} className="mt-2 min-h-12 w-full rounded-[var(--r-md)] bg-bg-subtle px-4 py-3" /></label>
          <label className="block"><span className="type-footnote text-text-secondary">Description</span><div className="mt-2"><Textarea value={description} onChange={(e)=>setDescription(e.target.value)} /></div></label>
          <div className="grid gap-4 sm:grid-cols-3">
            <label className="block"><span className="type-footnote text-text-secondary">Date</span><input type="date" value={date} onChange={(e)=>setDate(e.target.value)} className="mt-2 min-h-12 w-full rounded-[var(--r-md)] bg-bg-subtle px-4 py-3" /></label>
            <label className="block"><span className="type-footnote text-text-secondary">Start time</span><input type="time" value={time} onChange={(e)=>setTime(e.target.value)} className="mt-2 min-h-12 w-full rounded-[var(--r-md)] bg-bg-subtle px-4 py-3" /></label>
            <label className="block"><span className="type-footnote text-text-secondary">Duration (minutes)</span><input type="number" min={30} value={duration} onChange={(e)=>setDuration(Number(e.target.value))} className="mt-2 min-h-12 w-full rounded-[var(--r-md)] bg-bg-subtle px-4 py-3" /></label>
          </div>
          <p className="type-footnote text-text-secondary">Timezone: {tz}. Booking closes 6 hours before start (editable later via API).</p>
        </>) : null}
        {step === 2 ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block"><span className="type-footnote text-text-secondary">Total seats</span><input type="number" min={1} value={totalSlots} onChange={(e)=>setTotalSlots(Number(e.target.value))} className="mt-2 min-h-12 w-full rounded-[var(--r-md)] bg-bg-subtle px-4 py-3" /></label>
            <label className="block"><span className="type-footnote text-text-secondary">Price per seat (INR)</span><input type="number" min={0} value={price} onChange={(e)=>setPrice(Number(e.target.value))} className="mt-2 min-h-12 w-full rounded-[var(--r-md)] bg-bg-subtle px-4 py-3" /></label>
            <label className="block"><span className="type-footnote text-text-secondary">Min seats per booking</span><input type="number" min={1} value={minSlots} onChange={(e)=>setMinSlots(Number(e.target.value))} className="mt-2 min-h-12 w-full rounded-[var(--r-md)] bg-bg-subtle px-4 py-3" /></label>
            <label className="block"><span className="type-footnote text-text-secondary">Max seats per booking</span><input type="number" min={1} value={maxSlots} onChange={(e)=>setMaxSlots(Number(e.target.value))} className="mt-2 min-h-12 w-full rounded-[var(--r-md)] bg-bg-subtle px-4 py-3" /></label>
          </div>
        ) : null}
        {step === 3 ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block"><span className="type-footnote text-text-secondary">Booking mode</span>
              <select value={mode} onChange={(e)=>setMode(e.target.value as "INSTANT"|"REQUIRES_APPROVAL")} className="mt-2 min-h-12 w-full rounded-[var(--r-md)] bg-bg-subtle px-4 py-3"><option value="INSTANT">Instant</option><option value="REQUIRES_APPROVAL">Request to book</option></select>
            </label>
            <label className="block"><span className="type-footnote text-text-secondary">Cancellation policy</span>
              <select value={cancelPolicy} onChange={(e)=>setCancelPolicy(e.target.value as "FLEXIBLE"|"MODERATE"|"STRICT")} className="mt-2 min-h-12 w-full rounded-[var(--r-md)] bg-bg-subtle px-4 py-3"><option value="FLEXIBLE">Flexible</option><option value="MODERATE">Moderate</option><option value="STRICT">Strict</option></select>
            </label>
            <label className="block"><span className="type-footnote text-text-secondary">Free cancellation hours before start</span><input type="number" min={0} value={freeHours} onChange={(e)=>setFreeHours(Number(e.target.value))} className="mt-2 min-h-12 w-full rounded-[var(--r-md)] bg-bg-subtle px-4 py-3" /></label>
          </div>
        ) : null}
        {step === 4 ? (
          <div className="rounded-[var(--r-lg)] bg-bg-subtle p-4 type-subhead text-text space-y-2">
            <p><span className="text-text-secondary">Menu:</span> {menus.find((m)=>m.id===menuId)?.title ?? "None"}</p>
            <p><span className="text-text-secondary">When:</span> {formatDinnerDateTime(startAt.toISOString(), tz)}</p>
            <p><span className="text-text-secondary">Seats:</span> {totalSlots} total ({minSlots}-{maxSlots} per booking)</p>
            <p><span className="text-text-secondary">Price:</span> {formatMoneyMinor(Math.round(price*100), currency)} per seat</p>
            <p><span className="text-text-secondary">Mode:</span> {mode === "INSTANT" ? "Instant" : "Request to book"}</p>
            <p><span className="text-text-secondary">Cancellation:</span> {cancelPolicy}, free until {freeHours}h before start</p>
          </div>
        ) : null}
      </div>
      <div className="mt-6 flex items-center justify-between gap-3">
        <Button variant="secondary" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0}>Back</Button>
        {step < 4 ? <Button onClick={() => setStep((s) => s + 1)} disabled={!canNext}>Next</Button> : <Button loading={loading} disabled={!menuId} onClick={() => void onCreate(body)}>Create draft</Button>}
      </div>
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
                <p className="type-subhead text-text-secondary mt-1">{b.dinnerTiming?.startAt && b.dinnerTiming?.timeZone ? formatDinnerDateTime(b.dinnerTiming.startAt, b.dinnerTiming.timeZone) : "Booking"}{b.guestNote ? ` · “${b.guestNote}”` : ""}</p>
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
  const activate = useMenuAction();
  const addSection = useAddSection();
  const delSection = useDeleteSection();
  const addItem = useAddItem();
  const delItem = useDeleteItem();
  const reorder = useReorderMenu();
  const [err, setErr] = useState<string | null>(null);
  const [newNames, setNewNames] = useState<Record<string, string>>({});
  const [newItem, setNewItem] = useState<Record<string, string>>({});

  const onCreate = async () => {
    setErr(null);
    try { await create.mutateAsync({ title: "New menu", description: "Home-cooked dishes", sections: [{ name: "Mains", courseType: "MAIN", items: [{ name: "Signature dish", description: "Describe your dish" }] }] }); }
    catch (e) { setErr(messageForError(parseProblem(e)).message); }
  };

  const moveSection = async (menu: Menu, sectionId: string, dir: -1 | 1) => {
    const sections = [...(menu.sections ?? [])].sort((a,b)=>(a.displayOrder??0)-(b.displayOrder??0));
    const idx = sections.findIndex((s) => s.id === sectionId); const swap = idx + dir;
    if (idx < 0 || swap < 0 || swap >= sections.length || !menu.id) return;
    [sections[idx], sections[swap]] = [sections[swap], sections[idx]];
    await reorder.mutateAsync({ menuId: menu.id, body: { sections: sections.map((s, i) => ({ sectionId: s.id, displayOrder: i + 1, items: (s.items ?? []).map((it, j) => ({ itemId: it.id, displayOrder: j + 1 })) })) } });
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
        <div className="mt-6 space-y-6">
          {(menus ?? []).map((m) => (
            <div key={m.id} className="rounded-[var(--r-xl)] border border-separator bg-surface p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="type-footnote text-text-secondary">{m.status ?? "DRAFT"}{m.version ? ` · v${m.version}` : ""}</p>
                  <p className="type-headline text-text mt-1">{m.title}</p>
                  <p className="type-subhead text-text-secondary mt-1">{(m.sections ?? []).length} sections</p>
                </div>
                <div className="flex gap-2">
                  {m.status !== "ACTIVE" && m.id ? <Button size="sm" variant="secondary" onClick={async () => { try { await activate.mutateAsync({ menuId: m.id!, action: "activate" }); } catch (e) { setErr(messageForError(parseProblem(e)).message); } }}>Activate</Button> : null}
                  {m.status === "ACTIVE" && m.id ? <Button size="sm" variant="tertiary" onClick={() => activate.mutate({ menuId: m.id!, action: "archive" })}>Archive</Button> : null}
                </div>
              </div>

              <div className="mt-5 space-y-4">
                {(m.sections ?? []).map((s, idx) => (
                  <div key={s.id ?? idx} className="rounded-[var(--r-lg)] bg-bg-subtle p-4">
                    <div className="flex items-center justify-between gap-3">
                      <p className="type-subhead font-medium text-text">{s.name} <span className="text-text-secondary font-normal">({s.courseType})</span></p>
                      <div className="flex gap-2">
                        <Button size="sm" variant="tertiary" onClick={() => void moveSection(m, s.id! , -1)} disabled={idx===0}>Up</Button>
                        <Button size="sm" variant="tertiary" onClick={() => void moveSection(m, s.id! , 1)} disabled={idx===(m.sections?.length ?? 1)-1}>Down</Button>
                        {m.id && s.id ? <Button size="sm" variant="tertiary" onClick={() => delSection.mutate({ menuId: m.id!, sectionId: s.id! })}>Remove</Button> : null}
                      </div>
                    </div>
                    <ul className="mt-3 space-y-2">
                      {(s.items ?? []).map((it) => (
                        <li key={it.id} className="flex items-center justify-between gap-3 type-subhead">
                          <span className="text-text">{it.name}{it.description ? <span className="text-text-secondary"> — {it.description}</span> : null}</span>
                          {m.id && s.id && it.id ? <button className="type-footnote text-danger" onClick={() => delItem.mutate({ menuId: m.id!, sectionId: s.id!, itemId: it.id! })}>Remove</button> : null}
                        </li>
                      ))}
                    </ul>
                    {m.id && s.id ? (
                      <div className="mt-3 flex gap-2">
                        <input value={newItem[s.id] ?? ""} onChange={(e)=>setNewItem((p)=>({ ...p, [s.id!]: e.target.value }))} placeholder="Add dish name" className="min-h-10 flex-1 rounded-[10px] bg-surface px-3 type-subhead" />
                        <Button size="sm" variant="secondary" onClick={async () => { const name = (newItem[s.id!] ?? "").trim(); if (!name) return; await addItem.mutateAsync({ menuId: m.id!, sectionId: s.id!, body: { name, dietaryTags: [], allergens: [] } }); setNewItem((p)=>({ ...p, [s.id!]: "" })); }}>Add dish</Button>
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>

              {m.id ? (
                <div className="mt-4 flex gap-2">
                  <input value={newNames[m.id] ?? ""} onChange={(e)=>setNewNames((p)=>({ ...p, [m.id!]: e.target.value }))} placeholder="New section name" className="min-h-10 flex-1 rounded-[10px] bg-bg-subtle px-3 type-subhead" />
                  <Button size="sm" variant="secondary" onClick={async () => { const name = (newNames[m.id!] ?? "").trim(); if (!name) return; await addSection.mutateAsync({ menuId: m.id!, body: { name, courseType: "MAIN", items: [] } }); setNewNames((p)=>({ ...p, [m.id!]: "" })); }}>Add section</Button>
                </div>
              ) : null}
              <p className="type-footnote text-text-secondary mt-4">Activate when every section has at least one dish. Published dinners keep their menu version.</p>
            </div>
          ))}
        </div>
      )}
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
        <ProfileForm key={profile?.hostId ?? "new"} profile={profile} saving={save.isPending} onSave={async (body) => { await save.mutateAsync(body); }} />
      )}
    </div>
  );
}

function ProfileForm({ profile, saving, onSave }: { profile: { displayName?: string; bio?: string; cuisines?: string[]; languages?: string[]; homeBase?: { city?: string; countryCode?: string } } | null | undefined; saving: boolean; onSave: (body: { displayName?: string; bio?: string; cuisines?: string[]; languages?: string[]; homeBase?: { city: string; countryCode: string } }) => Promise<void> }) {
  const [displayName, setDisplayName] = useState(profile?.displayName ?? "");
  const [bio, setBio] = useState(profile?.bio ?? "");
  const [cuisines, setCuisines] = useState((profile?.cuisines ?? []).join(", "));
  const [languages, setLanguages] = useState((profile?.languages ?? []).join(", "));
  const [city, setCity] = useState(profile?.homeBase?.city ?? "");
  const [countryCode, setCountryCode] = useState(profile?.homeBase?.countryCode ?? "IN");
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <div className="mt-6 space-y-4">
      <label className="block"><span className="type-footnote text-text-secondary">Display name</span><input value={displayName} onChange={(e)=>setDisplayName(e.target.value)} className="mt-2 min-h-12 w-full rounded-[var(--r-md)] bg-bg-subtle px-4 py-3" /></label>
      <label className="block"><span className="type-footnote text-text-secondary">Bio</span><div className="mt-2"><Textarea value={bio} onChange={(e)=>setBio(e.target.value)} /></div></label>
      <label className="block"><span className="type-footnote text-text-secondary">Cuisines (comma separated)</span><input value={cuisines} onChange={(e)=>setCuisines(e.target.value)} className="mt-2 min-h-12 w-full rounded-[var(--r-md)] bg-bg-subtle px-4 py-3" /></label>
      <label className="block"><span className="type-footnote text-text-secondary">Languages (comma separated)</span><input value={languages} onChange={(e)=>setLanguages(e.target.value)} className="mt-2 min-h-12 w-full rounded-[var(--r-md)] bg-bg-subtle px-4 py-3" /></label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block"><span className="type-footnote text-text-secondary">City</span><input value={city} onChange={(e)=>setCity(e.target.value)} className="mt-2 min-h-12 w-full rounded-[var(--r-md)] bg-bg-subtle px-4 py-3" /></label>
        <label className="block"><span className="type-footnote text-text-secondary">Country code</span><input value={countryCode} onChange={(e)=>setCountryCode(e.target.value.toUpperCase())} className="mt-2 min-h-12 w-full rounded-[var(--r-md)] bg-bg-subtle px-4 py-3" /></label>
      </div>
      {msg ? <p className="type-subhead text-success">{msg}</p> : null}
      <Button loading={saving} onClick={async ()=>{ await onSave({ displayName, bio, cuisines: cuisines.split(",").map(s=>s.trim()).filter(Boolean), languages: languages.split(",").map(s=>s.trim()).filter(Boolean), homeBase: city ? { city, countryCode } : undefined }); setMsg("Profile saved."); }}>Save profile</Button>
    </div>
  );
}
