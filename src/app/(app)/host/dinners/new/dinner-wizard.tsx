"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { formatInTimeZone, fromZonedTime } from "date-fns-tz";
import {
  useCreateMenu,
  useDraftDinner,
  useDinner,
  useDinnerQuote,
  useMyMenus,
  usePublishDinner,
  useUpdateDinnerCapacityPrice,
  useUpdateDinnerPolicies,
  useUpdateDinnerSchedule,
  useUpdateDinnerVenue,
  type Dinner,
} from "@/features/host/api";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { Alert } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { VenuePicker } from "./venue-picker";
import { parseProblem } from "@/lib/api/problem";
import { messageForError } from "@/lib/api/errors";
import { formatDinnerDateTime, formatMoneyMinor } from "@/lib/format";
import type { components } from "@/lib/api/schema";

type DinnerExtras = Dinner & {
  cuisineTags?: string[];
  dietaryTags?: string[];
  houseRules?: string[];
  address?: components["schemas"]["Address"];
  geoPoint?: components["schemas"]["GeoPoint"];
  accessNotes?: string;
};
type GeoPoint = components["schemas"]["GeoPoint"];

const steps = ["Menu", "Details", "Venue", "Schedule", "Seats and price", "Rules", "Review and publish"] as const;
const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Kolkata";
const dietaryOptions = ["vegetarian", "vegan", "gluten-free", "halal", "dairy-free", "nut-free"];
const cancelTypes: NonNullable<components["schemas"]["CancellationPolicy"]["type"]>[] = ["FLEXIBLE", "MODERATE", "STRICT"];
const bookingModes: NonNullable<components["schemas"]["BookingPolicy"]["mode"]>[] = ["INSTANT", "REQUIRES_APPROVAL"];

export function DinnerWizard() {
  const search = useSearchParams();
  const router = useRouter();
  const draftId = search.get("draft") ?? undefined;
  const { data: dinner, isLoading } = useDinner(draftId);
  const [step, setStep] = useState(0);
  const [publishedId, setPublishedId] = useState<string | null>(null);

  if (publishedId) {
    return (
      <main className="container-content py-10">
        <div className="max-w-2xl rounded-[var(--r-xl)] border border-separator bg-surface p-8">
          <p className="type-subhead text-text-secondary">Host · Dinners</p>
          <h1 className="type-title-1 text-text mt-2">Dinner published</h1>
          <p className="type-body text-text-secondary mt-3">Guests can find it now. Check Bookings for reservation requests.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button href={`/dinners/${publishedId}`}>View public page</Button>
            <Button variant="secondary" href="/host">Back to dashboard</Button>
          </div>
        </div>
      </main>
    );
  }

  if (draftId && isLoading) {
    return <main className="container-content py-10"><Skeleton className="h-6 w-40" /><Skeleton className="h-12 w-80 mt-3" /><Skeleton className="h-96 w-full mt-8 rounded-[var(--r-xl)]" /></main>;
  }

  return (
    <WizardContent
      key={draftId ?? "new"}
      draftId={draftId}
      initial={dinner as DinnerExtras | undefined}
      step={step}
      onStepChange={setStep}
      onDraftCreated={(id) => router.replace(`/host/dinners/new?draft=${id}`, { scroll: false })}
      onPublished={setPublishedId}
    />
  );
}

function WizardContent({
  draftId,
  initial,
  step,
  onStepChange,
  onDraftCreated,
  onPublished,
}: {
  draftId?: string;
  initial?: DinnerExtras;
  step: number;
  onStepChange: (step: number) => void;
  onDraftCreated: (id: string) => void;
  onPublished: (id: string) => void;
}) {
  const { data: menus, isLoading: menusLoading } = useMyMenus();
  const createMenu = useCreateMenu();
  const draft = useDraftDinner();
  const updateVenue = useUpdateDinnerVenue();
  const updateSchedule = useUpdateDinnerSchedule();
  const updateCapacity = useUpdateDinnerCapacityPrice();
  const updatePolicies = useUpdateDinnerPolicies();
  const publish = usePublishDinner();
  const quote = useDinnerQuote(draftId, step === 4);

  const activeMenus = (menus ?? []).filter((m) => m.status === "ACTIVE");
  const [menuId, setMenuId] = useState(initial?.menuId ?? activeMenus[0]?.id ?? "");
  const [title, setTitle] = useState(initial?.title ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [cuisines, setCuisines] = useState((initial?.cuisineTags ?? []).join(", "));
  const [dietary, setDietary] = useState<string[]>(initial?.dietaryTags ?? []);
  const [houseRules, setHouseRules] = useState((initial?.houseRules ?? []).join("\n"));
  const [line1, setLine1] = useState(initial?.address?.line1 ?? "");
  const [line2, setLine2] = useState(initial?.address?.line2 ?? "");
  const [locality, setLocality] = useState(initial?.address?.locality ?? "");
  const [city, setCity] = useState(initial?.address?.city ?? "");
  const [region, setRegion] = useState(initial?.address?.region ?? "");
  const [postalCode, setPostalCode] = useState(initial?.address?.postalCode ?? "");
  const [countryCode, setCountryCode] = useState(initial?.address?.countryCode ?? "IN");
  const [point, setPoint] = useState<GeoPoint>(initial?.geoPoint ?? { latitude: 17.4156, longitude: 78.4347 });
  const [radius, setRadius] = useState(initial?.publicArea?.radiusMeters ?? 800);
  const [accessNotes, setAccessNotes] = useState(initial?.accessNotes ?? "");
  const [startAt, setStartAt] = useState(initial?.startAt ? formatInTimeZone(new Date(initial.startAt), timeZone, "yyyy-MM-dd'T'HH:mm") : "");
  const [endAt, setEndAt] = useState(initial?.endAt ? formatInTimeZone(new Date(initial.endAt), timeZone, "yyyy-MM-dd'T'HH:mm") : "");
  const [bookingClosesAt, setBookingClosesAt] = useState(initial?.bookingClosesAt ? formatInTimeZone(new Date(initial.bookingClosesAt), timeZone, "yyyy-MM-dd'T'HH:mm") : "");
  const [totalSlots, setTotalSlots] = useState(initial?.capacity?.totalSlots ?? 6);
  const [minSlots, setMinSlots] = useState(initial?.capacity?.minSlotsPerBooking ?? 1);
  const [maxSlots, setMaxSlots] = useState(initial?.capacity?.maxSlotsPerBooking ?? 4);
  const [price, setPrice] = useState(initial?.pricePerSlot ? initial.pricePerSlot.amount / 100 : 1200);
  const [currency, setCurrency] = useState(initial?.pricePerSlot?.currency ?? "INR");
  const [mode, setMode] = useState<NonNullable<components["schemas"]["BookingPolicy"]["mode"]>>(initial?.bookingPolicy?.mode ?? "INSTANT");
  const [approvalHours, setApprovalHours] = useState(initial?.bookingPolicy?.approvalTimeoutHours ?? 24);
  const [cancelType, setCancelType] = useState<NonNullable<components["schemas"]["CancellationPolicy"]["type"]>>(initial?.cancellationPolicy?.type ?? "MODERATE");
  const [freeHours, setFreeHours] = useState(initial?.cancellationPolicy?.freeCancellationHoursBeforeStart ?? 24);
  const [error, setError] = useState<{ message: string; fields?: Record<string, string[]> } | null>(null);
  const [busy, setBusy] = useState(false);
  const [autosaving, setAutosaving] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);

  const selectedMenu = (menus ?? []).find((m) => m.id === menuId);
  const policyBody = useMemo<components["schemas"]["SetDinnerPoliciesRequest"]>(() => ({
    bookingPolicy: { mode, ...(mode === "REQUIRES_APPROVAL" ? { approvalTimeoutHours: approvalHours } : {}) },
    cancellationPolicy: { type: cancelType, freeCancellationHoursBeforeStart: freeHours },
    cuisineTags: cuisines.split(",").map((s) => s.trim()).filter(Boolean),
    dietaryTags: dietary,
    houseRules: houseRules.split("\n").map((s) => s.trim()).filter(Boolean),
  }), [mode, approvalHours, cancelType, freeHours, cuisines, dietary, houseRules]);

  const showError = useCallback((cause: unknown) => {
    const parsed = parseProblem(cause);
    const ui = messageForError(parsed, { min: minSlots, max: maxSlots });
    setError({ message: ui.message, fields: parsed.fieldErrors });
  }, [minSlots, maxSlots]);

  const scheduleBody = useCallback((silent = false): components["schemas"]["DinnerScheduleRequest"] | null => {
    if (!startAt || !endAt || !bookingClosesAt) {
      if (!silent) setError({ message: "Add a start, end, and booking-close time." });
      return null;
    }
    return {
      startAt: fromZonedTime(startAt, timeZone).toISOString(),
      endAt: fromZonedTime(endAt, timeZone).toISOString(),
      timeZone,
      bookingClosesAt: fromZonedTime(bookingClosesAt, timeZone).toISOString(),
    };
  }, [startAt, endAt, bookingClosesAt]);

  const save = useCallback(async ({ silent = false }: { silent?: boolean } = {}) => {
    if (!silent) setError(null);
    const setWorking = silent ? setAutosaving : setBusy;
    const fail = (message: string) => {
      if (!silent) setError({ message });
      return false;
    };
    if (step === 0) {
      if (!menuId) return fail("Choose an active menu first.");
      return true;
    }
    if (step === 1) {
      if (!title.trim()) return fail("Give your dinner a title.");
      setWorking(true);
      try {
        if (!draftId) {
          const now = Date.now();
          const start = new Date(now + 7 * 86400000);
          const end = new Date(start.getTime() + 3 * 3600000);
          const close = new Date(start.getTime() - 6 * 3600000);
          const body: components["schemas"]["DraftDinnerRequest"] = {
            menuId,
            title: title.trim(),
            description: description.trim() || undefined,
            schedule: { startAt: start.toISOString(), endAt: end.toISOString(), timeZone, bookingClosesAt: close.toISOString() },
            capacity: { totalSlots, minSlotsPerBooking: minSlots, maxSlotsPerBooking: maxSlots },
            pricePerSlot: { amount: Math.round(price * 100), currency },
            bookingPolicy: { mode },
            cancellationPolicy: { type: cancelType, freeCancellationHoursBeforeStart: freeHours },
          };
          const created = await draft.mutateAsync(body);
          await updatePolicies.mutateAsync({ id: created.id!, body: policyBody });
          onDraftCreated(created.id!);
        } else {
          await updatePolicies.mutateAsync({ id: draftId, body: policyBody });
        }
        return true;
      } catch (cause) { showError(cause); return false; } finally { setWorking(false); }
    }
    if (!draftId) return fail("This draft is still being created. Try again in a moment.");
    setWorking(true);
    try {
      if (step === 2) {
        if (!line1.trim() || !locality.trim() || !city.trim() || !postalCode.trim()) return fail("Complete the address before continuing.");
        await updateVenue.mutateAsync({
          id: draftId,
          body: {
            address: { line1: line1.trim(), line2: line2.trim() || null, locality: locality.trim(), city: city.trim(), region: region.trim() || city.trim(), postalCode: postalCode.trim(), countryCode: countryCode.trim().toUpperCase() },
            geoPoint: point,
            publicArea: { locality: locality.trim(), approximatePoint: point, radiusMeters: radius },
            accessNotes: accessNotes.trim() || undefined,
          },
        });
      } else if (step === 3) {
        const schedule = scheduleBody(silent);
        if (!schedule) return false;
        await updateSchedule.mutateAsync({ id: draftId, body: schedule });
      } else if (step === 4) {
        if (minSlots < 1 || maxSlots < minSlots || totalSlots < maxSlots) return fail("Seats must fit: total seats, then at least the minimum, then the maximum per booking.");
        await updateCapacity.mutateAsync({ id: draftId, body: { totalSlots, minSlotsPerBooking: minSlots, maxSlotsPerBooking: maxSlots, pricePerSlot: { amount: Math.round(price * 100), currency } } });
      } else if (step === 5) {
        await updatePolicies.mutateAsync({ id: draftId, body: policyBody });
      } else if (step === 6) {
        const published = await publish.mutateAsync(draftId);
        onPublished(published.id!);
        return true;
      }
      return true;
    } catch (cause) { showError(cause); return false; } finally { setWorking(false); }
  }, [
    step, menuId, title, description, draftId, totalSlots, minSlots, maxSlots, price, currency,
    mode, cancelType, freeHours, policyBody, showError, scheduleBody, draft, updatePolicies,
    onDraftCreated, line1, line2, locality, city, region, postalCode, countryCode, point, radius,
    accessNotes, updateVenue, updateSchedule, updateCapacity, publish, onPublished,
  ]);

  const saveRef = useRef<(options?: { silent?: boolean }) => Promise<boolean>>(async () => false);
  useEffect(() => {
    saveRef.current = save;
  }, [save]);

  const draftSignature = JSON.stringify(
    step === 1
      ? [description, cuisines, dietary, houseRules]
      : step === 2
        ? [line1, line2, locality, city, region, postalCode, countryCode, point, radius, accessNotes]
        : step === 3
          ? [startAt, endAt, bookingClosesAt]
          : step === 4
            ? [totalSlots, minSlots, maxSlots, price, currency]
            : step === 5
              ? [mode, approvalHours, cancelType, freeHours, cuisines, dietary, houseRules]
              : [step],
  );
  const lastSignatureRef = useRef<string | null>(null);

  useEffect(() => {
    if (!draftId || step === 0 || step === 6) return;
    if (lastSignatureRef.current === null) {
      lastSignatureRef.current = draftSignature;
      return;
    }
    if (lastSignatureRef.current === draftSignature) return;
    lastSignatureRef.current = draftSignature;
    setSavedAt(null);
    const timer = setTimeout(() => {
      void saveRef.current({ silent: true }).then((ok) => {
        if (ok) setSavedAt("Draft saved");
      });
    }, 800);
    return () => clearTimeout(timer);
  }, [draftId, step, draftSignature]);

  const next = async () => {
    if (!(await save())) return;
    setSavedAt("Draft saved");
    onStepChange(Math.min(steps.length - 1, step + 1));
  };

  return (
    <main className="container-content py-10">
      <div className="flex items-start gap-8">
        <ol className="hidden w-56 shrink-0 space-y-1 lg:block">
          {steps.map((label, i) => (
            <li key={label}>
              <button
                type="button"
                onClick={() => { if (i <= step) onStepChange(i); }}
                disabled={i > step}
                className={`flex w-full items-center gap-3 rounded-[var(--r-md)] px-3 py-2.5 text-left type-subhead ${i === step ? "bg-surface-raised text-text ring-1 ring-separator" : i < step ? "text-text" : "text-text-tertiary"}`}
              >
                <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-full border border-current text-footnote">{i < step ? "✓" : i + 1}</span>
                {label}
              </button>
            </li>
          ))}
        </ol>

        <div className="min-w-0 flex-1">
          <p className="type-subhead text-text-secondary">Host · New dinner</p>
          <h1 className="type-title-1 text-text mt-2">{steps[step]}</h1>
          <p className="type-footnote text-text-secondary mt-2" aria-live="polite">
            {autosaving ? "Saving draft…" : savedAt ?? "Changes save automatically"}
          </p>

          <div className="mt-4 flex gap-1.5 lg:hidden" aria-label={`Step ${step + 1} of ${steps.length}`}>
            {steps.map((label, i) => <span key={label} className={`h-1.5 flex-1 rounded-pill ${i <= step ? "bg-text" : "bg-separator"}`} />)}
          </div>

          {menusLoading ? <div className="mt-8 space-y-4"><Skeleton className="h-12" /><Skeleton className="h-48" /></div> : (
            <div className="mt-8 rounded-[var(--r-xl)] border border-separator bg-surface p-6">
              {error ? (
                <div className="mb-5">
                  <Alert variant="danger" title="Couldn't save this step" description={error.message} />
                  {error.fields ? (
                    <ul className="mt-2 list-disc pl-5 type-footnote text-danger">{Object.entries(error.fields).map(([field, messages]) => <li key={field}>{field}: {messages.join(", ")}</li>)}</ul>
                  ) : null}
                </div>
              ) : null}

              {step === 0 ? <MenuStep menuId={menuId} setMenuId={setMenuId} menus={activeMenus} selected={selectedMenu} /> : null}
              {step === 1 ? (
                <DetailsStep
                  title={title} setTitle={setTitle} description={description} setDescription={setDescription}
                  cuisines={cuisines} setCuisines={setCuisines} dietary={dietary} setDietary={setDietary}
                  houseRules={houseRules} setHouseRules={setHouseRules} locked={!!draftId}
                />
              ) : null}
              {step === 2 ? (
                <VenueStep
                  line1={line1} setLine1={setLine1} line2={line2} setLine2={setLine2}
                  locality={locality} setLocality={setLocality} city={city} setCity={setCity}
                  region={region} setRegion={setRegion} postalCode={postalCode} setPostalCode={setPostalCode}
                  countryCode={countryCode} setCountryCode={setCountryCode} accessNotes={accessNotes} setAccessNotes={setAccessNotes}
                  point={point} setPoint={setPoint} radius={radius} setRadius={setRadius}
                />
              ) : null}
              {step === 3 ? (
                <ScheduleStep startAt={startAt} setStartAt={setStartAt} endAt={endAt} setEndAt={setEndAt} bookingClosesAt={bookingClosesAt} setBookingClosesAt={setBookingClosesAt} />
              ) : null}
              {step === 4 ? (
                <PriceStep
                  totalSlots={totalSlots} setTotalSlots={setTotalSlots} minSlots={minSlots} setMinSlots={setMinSlots}
                  maxSlots={maxSlots} setMaxSlots={setMaxSlots} price={price} setPrice={setPrice}
                  currency={currency} setCurrency={setCurrency} quote={quote.data} quoteLoading={quote.isLoading}
                />
              ) : null}
              {step === 5 ? (
                <RulesStep mode={mode} setMode={setMode} approvalHours={approvalHours} setApprovalHours={setApprovalHours} cancelType={cancelType} setCancelType={setCancelType} freeHours={freeHours} setFreeHours={setFreeHours} />
              ) : null}
              {step === 6 ? (
                <ReviewStep
                  title={title} menuTitle={selectedMenu?.title ?? "Menu"} startAt={initial?.startAt ?? ""}
                  capacity={totalSlots} price={formatMoneyMinor(Math.round(price * 100), currency)}
                  mode={mode} cancelType={cancelType} locality={locality}
                />
              ) : null}

              <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-separator pt-5">
                <Button variant="secondary" disabled={step === 0 || busy} onClick={() => onStepChange(step - 1)}>Back</Button>
                {activeMenus.length === 0 && step === 0 ? (
                  <Button loading={createMenu.isPending} onClick={() => void createMenu.mutateAsync({ title: "My first menu", description: "Dishes I love to cook", sections: [{ name: "Mains", courseType: "MAIN", items: [{ name: "Signature dish" }] }] })}>Create a menu</Button>
                ) : (
                  <Button loading={busy} onClick={() => void next()}>{step === steps.length - 1 ? "Publish dinner" : "Save and continue"}</Button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}

function MenuStep({ menuId, setMenuId, menus, selected }: { menuId: string; setMenuId: (id: string) => void; menus: NonNullable<ReturnType<typeof useMyMenus>["data"]>; selected?: NonNullable<ReturnType<typeof useMyMenus>["data"]>[number] }) {
  return (
    <div>
      {menus.length === 0 ? <Alert variant="warning" title="No active menu yet" description="Create a menu, add dishes, and activate it before creating a dinner." /> : null}
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {menus.map((menu) => (
          <button key={menu.id} type="button" onClick={() => menu.id && setMenuId(menu.id)} className={`rounded-[var(--r-lg)] border p-4 text-left ${menuId === menu.id ? "border-text bg-bg-subtle" : "border-separator"}`}>
            <p className="type-headline text-text">{menu.title}</p>
            <p className="type-footnote text-text-secondary mt-1">{(menu.sections ?? []).length} courses · {menu.status}</p>
          </button>
        ))}
      </div>
      {selected ? (
        <div className="mt-5 rounded-[var(--r-lg)] bg-bg-subtle p-4">
          <p className="type-subhead font-medium text-text">Menu preview</p>
          <ul className="mt-2 space-y-1 type-subhead text-text-secondary">
            {(selected.sections ?? []).map((section) => <li key={section.id}>{section.name}: {(section.items ?? []).map((item) => item.name).join(", ") || "No dishes"}</li>)}
          </ul>
          <p className="type-footnote text-text-secondary mt-3">Published dinners keep this menu version.</p>
        </div>
      ) : null}
    </div>
  );
}

function DetailsStep({
  title, setTitle, description, setDescription, cuisines, setCuisines, dietary, setDietary, houseRules, setHouseRules, locked,
}: {
  title: string; setTitle: (v: string) => void; description: string; setDescription: (v: string) => void;
  cuisines: string; setCuisines: (v: string) => void; dietary: string[]; setDietary: (v: string[]) => void;
  houseRules: string; setHouseRules: (v: string) => void; locked: boolean;
}) {
  return (
    <div className="space-y-5">
      <label className="block"><span className="type-footnote text-text-secondary">Title</span>
        <input value={title} disabled={locked} onChange={(e) => setTitle(e.target.value)} className="mt-2 min-h-12 w-full rounded-[var(--r-md)] bg-bg-subtle px-4" />
      </label>
      {locked ? <p className="type-footnote text-text-secondary">The title is fixed once the draft exists. The API has no title-edit operation.</p> : null}
      <label className="block"><span className="type-footnote text-text-secondary">Description</span><div className="mt-2"><Textarea value={description} onChange={(e) => setDescription(e.target.value)} /></div></label>
      <label className="block"><span className="type-footnote text-text-secondary">Cuisine and dietary tags</span>
        <input value={cuisines} onChange={(e) => setCuisines(e.target.value)} placeholder="Indian, Home-style" className="mt-2 min-h-12 w-full rounded-[var(--r-md)] bg-bg-subtle px-4" />
      </label>
      <div className="flex flex-wrap gap-2">{dietaryOptions.map((tag) => <Chip key={tag} selected={dietary.includes(tag)} onClick={() => setDietary(dietary.includes(tag) ? dietary.filter((v) => v !== tag) : [...dietary, tag])}>{tag}</Chip>)}</div>
      <label className="block"><span className="type-footnote text-text-secondary">House rules (one per line)</span><div className="mt-2"><Textarea value={houseRules} onChange={(e) => setHouseRules(e.target.value)} placeholder="Please remove shoes at the door" /></div></label>
    </div>
  );
}

function VenueStep(props: {
  line1: string; setLine1: (v: string) => void; line2: string; setLine2: (v: string) => void;
  locality: string; setLocality: (v: string) => void; city: string; setCity: (v: string) => void;
  region: string; setRegion: (v: string) => void; postalCode: string; setPostalCode: (v: string) => void;
  countryCode: string; setCountryCode: (v: string) => void; accessNotes: string; setAccessNotes: (v: string) => void;
  point: GeoPoint; setPoint: (v: GeoPoint) => void; radius: number; setRadius: (v: number) => void;
}) {
  return (
    <div className="space-y-5">
      <VenuePicker point={props.point} radiusMeters={props.radius} onChange={props.setPoint} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Address line 1" value={props.line1} onChange={props.setLine1} />
        <Input label="Address line 2" value={props.line2} onChange={props.setLine2} />
        <Input label="Locality" value={props.locality} onChange={props.setLocality} />
        <Input label="City" value={props.city} onChange={props.setCity} />
        <Input label="Region" value={props.region} onChange={props.setRegion} />
        <Input label="Postal code" value={props.postalCode} onChange={props.setPostalCode} />
        <Input label="Country code" value={props.countryCode} onChange={(v) => props.setCountryCode(v.toUpperCase())} />
        <Input label="Approximate area (metres)" value={String(props.radius)} onChange={(v) => props.setRadius(Number(v) || 800)} type="number" />
      </div>
      <label className="block"><span className="type-footnote text-text-secondary">Access notes for confirmed guests</span><div className="mt-2"><Textarea value={props.accessNotes} onChange={(e) => props.setAccessNotes(e.target.value)} /></div></label>
      <p className="type-footnote text-text-secondary">Pin: {props.point.latitude.toFixed(5)}, {props.point.longitude.toFixed(5)}. Drag the pin in the map to adjust it.</p>
    </div>
  );
}

function ScheduleStep({ startAt, setStartAt, endAt, setEndAt, bookingClosesAt, setBookingClosesAt }: { startAt: string; setStartAt: (v: string) => void; endAt: string; setEndAt: (v: string) => void; bookingClosesAt: string; setBookingClosesAt: (v: string) => void }) {
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      <Input label="Starts" value={startAt} onChange={setStartAt} type="datetime-local" />
      <Input label="Ends" value={endAt} onChange={setEndAt} type="datetime-local" />
      <Input label="Booking closes" value={bookingClosesAt} onChange={setBookingClosesAt} type="datetime-local" />
      <p className="type-footnote text-text-secondary sm:col-span-3">Times use {timeZone}. Your draft will store them as UTC.</p>
    </div>
  );
}

function PriceStep({
  totalSlots, setTotalSlots, minSlots, setMinSlots, maxSlots, setMaxSlots, price, setPrice, currency, setCurrency, quote, quoteLoading,
}: {
  totalSlots: number; setTotalSlots: (v: number) => void; minSlots: number; setMinSlots: (v: number) => void;
  maxSlots: number; setMaxSlots: (v: number) => void; price: number; setPrice: (v: number) => void;
  currency: string; setCurrency: (v: string) => void; quote?: components["schemas"]["QuoteResponse"]; quoteLoading: boolean;
}) {
  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Total seats" value={String(totalSlots)} onChange={(v) => setTotalSlots(Number(v) || 0)} type="number" />
        <Input label="Price per seat" value={String(price)} onChange={(v) => setPrice(Number(v) || 0)} type="number" />
        <Input label="Minimum seats per booking" value={String(minSlots)} onChange={(v) => setMinSlots(Number(v) || 0)} type="number" />
        <Input label="Maximum seats per booking" value={String(maxSlots)} onChange={(v) => setMaxSlots(Number(v) || 0)} type="number" />
        <Input label="Currency" value={currency} onChange={setCurrency} />
      </div>
      <div className="rounded-[var(--r-lg)] bg-bg-subtle p-4">
        <p className="type-subhead font-medium text-text">What one guest pays</p>
        {quoteLoading ? <p className="type-footnote text-text-secondary mt-2">Loading breakdown…</p> : quote?.bill?.total ? (
          <>
            <div className="mt-3 space-y-1">
              {(quote.bill?.lines ?? []).map((line, i) => (
                <div key={`${line.code}-${i}`} className="flex justify-between gap-4 type-footnote"><span className="text-text-secondary">{line.description ?? line.code}</span><span>{line.amount ? formatMoneyMinor(line.amount.amount, line.amount.currency) : "—"}</span></div>
              ))}
            </div>
            <p className="type-subhead mt-2">Total {formatMoneyMinor(quote.bill.total.amount, quote.bill.total.currency)}</p>
            <p className="type-footnote text-text-secondary mt-1">Preview from the quote API. Pay at the dinner.</p>
          </>
        ) : (
          <p className="type-footnote text-text-secondary mt-2">{formatMoneyMinor(Math.round(price * 100), currency)} per seat. The full breakdown appears after the draft has a price.</p>
        )}
      </div>
    </div>
  );
}

function RulesStep({
  mode, setMode, approvalHours, setApprovalHours, cancelType, setCancelType, freeHours, setFreeHours,
}: {
  mode: NonNullable<components["schemas"]["BookingPolicy"]["mode"]>; setMode: (v: NonNullable<components["schemas"]["BookingPolicy"]["mode"]>) => void;
  approvalHours: number; setApprovalHours: (v: number) => void;
  cancelType: NonNullable<components["schemas"]["CancellationPolicy"]["type"]>; setCancelType: (v: NonNullable<components["schemas"]["CancellationPolicy"]["type"]>) => void;
  freeHours: number; setFreeHours: (v: number) => void;
}) {
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <label className="block"><span className="type-footnote text-text-secondary">Booking mode</span>
        <select value={mode} onChange={(e) => setMode(e.target.value as NonNullable<components["schemas"]["BookingPolicy"]["mode"]>)} className="mt-2 min-h-12 w-full rounded-[var(--r-md)] bg-bg-subtle px-4">
          {bookingModes.map((value) => <option key={value} value={value}>{value === "INSTANT" ? "Instant booking" : "Request to book"}</option>)}
        </select>
      </label>
      {mode === "REQUIRES_APPROVAL" ? <Input label="Approval deadline (hours)" value={String(approvalHours)} onChange={(v) => setApprovalHours(Number(v) || 24)} type="number" /> : null}
      <label className="block"><span className="type-footnote text-text-secondary">Cancellation policy</span>
        <select value={cancelType} onChange={(e) => setCancelType(e.target.value as NonNullable<components["schemas"]["CancellationPolicy"]["type"]>)} className="mt-2 min-h-12 w-full rounded-[var(--r-md)] bg-bg-subtle px-4">
          {cancelTypes.map((value) => <option key={value} value={value}>{value.toLowerCase()}</option>)}
        </select>
      </label>
      <Input label="Free cancellation hours before start" value={String(freeHours)} onChange={(v) => setFreeHours(Number(v) || 0)} type="number" />
    </div>
  );
}

function ReviewStep({ title, menuTitle, startAt, capacity, price, mode, cancelType, locality }: { title: string; menuTitle: string; startAt: string; capacity: number; price: string; mode: string; cancelType: string; locality: string }) {
  return (
    <div className="space-y-2 rounded-[var(--r-lg)] bg-bg-subtle p-5 type-subhead text-text">
      <p><span className="text-text-secondary">Title:</span> {title}</p>
      <p><span className="text-text-secondary">Menu:</span> {menuTitle}</p>
      <p><span className="text-text-secondary">When:</span> {startAt ? formatDinnerDateTime(startAt, timeZone) : "Saved with the draft"}</p>
      <p><span className="text-text-secondary">Area:</span> {locality || "Not set"}</p>
      <p><span className="text-text-secondary">Seats:</span> {capacity}</p>
      <p><span className="text-text-secondary">Price:</span> {price} per seat</p>
      <p><span className="text-text-secondary">Booking:</span> {mode === "INSTANT" ? "Instant" : "Request to book"}</p>
      <p><span className="text-text-secondary">Cancellation:</span> {cancelType.toLowerCase()}</p>
      <p className="type-footnote text-text-secondary pt-2">Publishing makes the dinner visible to guests. You can close or cancel it later from the manage page.</p>
    </div>
  );
}

function Input({ label, value, onChange, type = "text" }: { label: string; value: string; onChange: (v: string) => void; type?: string }) {
  return (
    <label className="block"><span className="type-footnote text-text-secondary">{label}</span>
      <input type={type} value={value} onChange={(e) => onChange(e.target.value)} className="mt-2 min-h-12 w-full rounded-[var(--r-md)] bg-bg-subtle px-4" />
    </label>
  );
}
