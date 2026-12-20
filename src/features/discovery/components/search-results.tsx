"use client";

import { useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { SlidersHorizontal, Map as MapIcon, List } from "lucide-react";
import { SearchPill } from "@/components/patterns/search-pill";
import { ListingCard } from "@/components/patterns/listing-card";
import { PriceMap } from "@/components/patterns/price-map";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { Sheet } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { useDinnerSearch } from "@/features/discovery/api";
import { parseSearchParams, toSearchParams, hasLocation, defaultFilters, type SearchFilters } from "@/features/discovery/search-params";

const CUISINES = ["Hyderabadi", "South Indian", "Home comfort"];
const DIETARY = ["vegetarian", "vegan", "halal", "gluten_free"];

export function SearchResults() {
  const sp = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const filters = useMemo(() => parseSearchParams(new URLSearchParams(sp.toString())), [sp]);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [mobileView, setMobileView] = useState<"list" | "map">("list");
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [draft, setDraft] = useState<SearchFilters>(filters);
  const { data, isLoading, error, refetch } = useDinnerSearch(filters);

  const update = (patch: Partial<SearchFilters>) => {
    const next = { ...filters, ...patch };
    const qs = toSearchParams(next).toString();
    router.replace(`${pathname}${qs ? `?${qs}` : ""}`);
  };

  const openFilters = () => { setDraft(filters); setFiltersOpen(true); };

  const toggleList = (key: "cuisine" | "dietary", value: string) => {
    const current = filters[key];
    const next = current.includes(value) ? current.filter((v) => v !== value) : [...current, value];
    update({ [key]: next } as Partial<SearchFilters>);
  };

  const results = data?.results ?? [];
  const count = results.length;
  const center = hasLocation(filters) ? { lat: filters.lat, lng: filters.lng } : { lat: 17.4156, lng: 78.4347 };

  return (
    <main className="pb-10">
      <div className="border-b border-separator bg-bg sticky top-16 z-30">
        <div className="mx-auto w-full max-w-[1760px] px-4 sm:px-6 lg:px-8 py-4 space-y-4">
          <div className="flex justify-center"><SearchPill initial={filters} compact /></div>
          <div className="flex items-center gap-3 overflow-x-auto pb-1">
            <div className="flex items-center gap-2 min-w-0">
              {CUISINES.map((c) => (
                <Chip key={c} selected={filters.cuisine.includes(c)} onClick={() => toggleList("cuisine", c)}>{c}</Chip>
              ))}
              {DIETARY.map((d) => (
                <Chip key={d} selected={filters.dietary.includes(d)} onClick={() => toggleList("dietary", d)}>{labelDietary(d)}</Chip>
              ))}
            </div>
            <div className="ml-auto shrink-0">
              <Button variant="secondary" size="sm" icon={<SlidersHorizontal className="size-4" strokeWidth={1.5} />} onClick={openFilters}>Filters</Button>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto w-full max-w-[1760px] px-4 sm:px-6 lg:px-8 py-6">
        {!hasLocation(filters) ? (
          <EmptyState
            title="Choose a location to start"
            body="Search a neighbourhood to see dinners near it. We only use your location if you ask."
          />
        ) : (
          <div className="lg:grid lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] lg:gap-8">
            <section className={mobileView === "map" ? "hidden lg:block" : "block"}>
              <div className="flex items-end justify-between gap-4 mb-6">
                <div>
                  <p aria-live="polite" className="type-subhead text-text-secondary">
                    {isLoading ? "Finding dinners…" : `${count} ${count === 1 ? "dinner" : "dinners"} within ${filters.radiusKm} km`}
                  </p>
                </div>
                <label className="type-subhead text-text-secondary flex items-center gap-2">
                  <span>Sort</span>
                  <select value={filters.sort} onChange={(e) => update({ sort: e.target.value as SearchFilters["sort"] })} className="rounded-[10px] bg-bg-subtle px-3 py-2 text-text outline-none">
                    <option value="distance">Distance</option>
                    <option value="startAt">Date</option>
                  </select>
                </label>
              </div>

              {error ? (
                <EmptyState title="Couldn’t load dinners" body="Something went wrong on our side. Try again." action={<Button variant="secondary" onClick={() => refetch()}>Try again</Button>} />
              ) : isLoading ? (
                <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 xl:grid-cols-3">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <div key={i}>
                      <Skeleton className="aspect-[4/3] w-full rounded-[var(--r-lg)]" />
                      <Skeleton className="h-5 w-3/4 mt-3" />
                      <Skeleton className="h-4 w-1/2 mt-2" />
                      <Skeleton className="h-4 w-2/3 mt-2" />
                    </div>
                  ))}
                </div>
              ) : results.length === 0 ? (
                <EmptyState
                  title={`No dinners within ${filters.radiusKm} km for those dates.`}
                  body="Try widening the radius or clearing filters."
                  action={<div className="flex flex-wrap gap-3 justify-center"><Button variant="secondary" onClick={() => update({ radiusKm: Math.min(50, filters.radiusKm + 10) })}>Widen the radius</Button><Button variant="tertiary" onClick={() => router.replace("/search" + (hasLocation(filters) ? `?lat=${filters.lat}&lng=${filters.lng}&where=${encodeURIComponent(filters.where ?? "")}` : ""))}>Clear filters</Button></div>}
                />
              ) : (
                <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 xl:grid-cols-3">
                  {results.map((dinner) => (
                    <div key={dinner.dinnerId} onMouseEnter={() => setHoveredId(dinner.dinnerId ?? null)} onMouseLeave={() => setHoveredId(null)}>
                      <ListingCard dinner={dinner} href={`/dinners/${dinner.dinnerId}`} />
                    </div>
                  ))}
                </div>
              )}
            </section>

            <aside className={mobileView === "map" ? "block" : "hidden lg:block"}>
              <div className="lg:sticky lg:top-[184px] h-[60vh] lg:h-[calc(100vh-220px)] min-h-[420px]">
                <PriceMap
                  dinners={results}
                  center={center}
                  hoveredId={hoveredId}
                  onHover={setHoveredId}
                  onSelect={(id) => router.push(`/dinners/${id}`)}
                  onSearchArea={(c) => update({ lat: c.lat, lng: c.lng, where: "Map area" })}
                />
              </div>
            </aside>
          </div>
        )}
      </div>

      <div className="fixed inset-x-0 bottom-24 z-30 flex justify-center lg:hidden pointer-events-none">
        <button type="button" onClick={() => setMobileView((v) => (v === "map" ? "list" : "map"))} className="pointer-events-auto inline-flex items-center gap-2 rounded-pill bg-text text-bg px-5 py-3 type-subhead font-semibold shadow-[var(--shadow-2)]">
          {mobileView === "map" ? <><List className="size-4" strokeWidth={1.5} />List</> : <><MapIcon className="size-4" strokeWidth={1.5} />Map</>}
        </button>
      </div>

      <Sheet open={filtersOpen} onOpenChange={setFiltersOpen} title="Filters" footer={
        <div className="flex items-center justify-between gap-4">
          <Button variant="tertiary" onClick={() => { setDraft({ ...defaultFilters, lat: filters.lat, lng: filters.lng, where: filters.where }); }}>Clear all</Button>
          <Button onClick={() => { update(draft); setFiltersOpen(false); }}>Show dinners</Button>
        </div>
      }>
        <div className="space-y-6">
          <RangeField label="Radius" valueLabel={`${draft.radiusKm} km`} min={1} max={50} value={draft.radiusKm} onChange={(v) => setDraft((d) => ({ ...d, radiusKm: v }))} />
          <div>
            <label className="type-subhead font-medium text-text block mb-2">Seats</label>
            <input type="number" min={1} max={30} value={draft.seats ?? ""} placeholder="Any" onChange={(e) => setDraft((d) => ({ ...d, seats: e.target.value ? Number(e.target.value) : undefined }))} className="min-h-12 w-full rounded-[var(--r-md)] bg-bg-subtle px-4 py-3" />
          </div>
          <RangeField label="Max price per seat" valueLabel={draft.maxPrice != null ? `₹${(draft.maxPrice / 100).toLocaleString("en-IN")}` : "Any"} min={0} max={100000} step={5000} value={draft.maxPrice ?? 100000} onChange={(v) => setDraft((d) => ({ ...d, maxPrice: v >= 100000 ? undefined : v }))} />
          <div>
            <div className="type-subhead font-medium text-text mb-3">Dietary</div>
            <div className="flex flex-wrap gap-2">{DIETARY.map((d) => <Chip key={d} selected={draft.dietary.includes(d)} onClick={() => setDraft((x) => ({ ...x, dietary: x.dietary.includes(d) ? x.dietary.filter((v) => v !== d) : [...x.dietary, d] }))}>{labelDietary(d)}</Chip>)}</div>
          </div>
          <div>
            <div className="type-subhead font-medium text-text mb-3">Cuisine</div>
            <div className="flex flex-wrap gap-2">{CUISINES.map((c) => <Chip key={c} selected={draft.cuisine.includes(c)} onClick={() => setDraft((x) => ({ ...x, cuisine: x.cuisine.includes(c) ? x.cuisine.filter((v) => v !== c) : [...x.cuisine, c] }))}>{c}</Chip>)}</div>
          </div>
        </div>
      </Sheet>
    </main>
  );
}

function labelDietary(v: string) {
  return v === "gluten_free" ? "Gluten-free" : v.charAt(0).toUpperCase() + v.slice(1);
}

function RangeField({ label, valueLabel, min, max, step = 1, value, onChange }: { label: string; valueLabel: string; min: number; max: number; step?: number; value: number; onChange: (v: number) => void }) {
  return (
    <div>
      <div className="flex items-center justify-between gap-4 mb-2">
        <label className="type-subhead font-medium text-text">{label}</label>
        <span className="type-subhead text-text-secondary tabular-nums">{valueLabel}</span>
      </div>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="w-full accent-[var(--accent)]" />
    </div>
  );
}

function EmptyState({ title, body, action }: { title: string; body: string; action?: React.ReactNode }) {
  return (
    <div className="rounded-[var(--r-xl)] bg-bg-subtle px-6 py-12 text-center">
      <p className="type-headline text-text">{title}</p>
      <p className="type-body text-text-secondary mt-2 max-w-md mx-auto">{body}</p>
      {action ? <div className="mt-6 flex justify-center">{action}</div> : null}
    </div>
  );
}
