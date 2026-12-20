"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { MapPin, Search, Calendar, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { geocode, type GeocodeResult } from "@/lib/geo";
import { toSearchParams, type SearchFilters, defaultFilters } from "@/features/discovery/search-params";

type Props = {
  initial?: Partial<SearchFilters>;
  compact?: boolean;
};

export function SearchPill({ initial, compact }: Props) {
  const router = useRouter();
  const [where, setWhere] = useState(initial?.where ?? "");
  const [from, setFrom] = useState(initial?.from?.slice(0, 10) ?? "");
  const [seats, setSeats] = useState(initial?.seats ?? 2);
  const [point, setPoint] = useState<{ lat: number; lng: number } | null>(
    initial?.lat != null && initial?.lng != null ? { lat: initial.lat, lng: initial.lng } : null,
  );
  const [suggestions, setSuggestions] = useState<GeocodeResult[]>([]);
  const [open, setOpen] = useState(false);
  const [locating, setLocating] = useState(false);
  const timer = useRef<number | null>(null);

  const scheduleGeocode = (value: string) => {
    if (timer.current) window.clearTimeout(timer.current);
    if (value.trim().length < 2) {
      setSuggestions([]);
      return;
    }
    timer.current = window.setTimeout(async () => {
      const results = await geocode(value);
      setSuggestions(results);
    }, 350);
  };

  const submit = (next?: Partial<SearchFilters>) => {
    const filters: SearchFilters = {
      ...defaultFilters,
      ...initial,
      where: where || undefined,
      lat: point?.lat ?? initial?.lat,
      lng: point?.lng ?? initial?.lng,
      from: from ? new Date(`${from}T00:00:00`).toISOString() : undefined,
      seats,
      ...next,
    };
    const sp = toSearchParams(filters);
    router.push(`/search${sp.toString() ? `?${sp.toString()}` : ""}`);
  };

  const useMyLocation = () => {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setPoint({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setWhere("Current location");
        setSuggestions([]);
        setOpen(false);
        setLocating(false);
      },
      () => setLocating(false),
      { enableHighAccuracy: false, timeout: 8000 },
    );
  };

  return (
    <div className={`w-full ${compact ? "max-w-2xl" : "max-w-3xl"} rounded-[28px] sm:rounded-pill border border-separator bg-surface p-2 shadow-[var(--shadow-2)]`}>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1.2fr_0.9fr_0.8fr_auto] sm:items-center">
        <div className="relative">
          <label className="block rounded-pill px-5 py-3 hover:bg-bg-subtle transition-colors duration-[var(--dur-fast)]">
            <div className="type-footnote font-semibold text-text flex items-center gap-2"><MapPin className="size-3.5 text-text-secondary" strokeWidth={1.5} aria-hidden />Where</div>
            <input
              value={where}
              onChange={(e) => {
                const v = e.target.value;
                setWhere(v);
                setPoint(null);
                setOpen(true);
                scheduleGeocode(v);
              }}
              onFocus={() => {
                setOpen(true);
                if (!point) scheduleGeocode(where);
              }}
              placeholder="Search a neighbourhood"
              className="mt-0.5 w-full bg-transparent type-subhead text-text placeholder:text-text-secondary outline-none"
              aria-label="Where"
            />
          </label>
          {open && (suggestions.length > 0 || where.trim().length === 0 || !point) ? (
            <div className="absolute left-0 top-[calc(100%+8px)] z-30 w-full min-w-[280px] rounded-[20px] border border-separator bg-surface p-2 shadow-[var(--shadow-2)]">
              <button type="button" onClick={useMyLocation} className="flex w-full items-center gap-3 rounded-[12px] px-3 py-3 text-left hover:bg-bg-subtle">
                <span className="inline-flex size-9 items-center justify-center rounded-[10px] bg-bg-subtle"><MapPin className="size-4" strokeWidth={1.5} /></span>
                <span className="type-subhead text-text">{locating ? "Finding your location..." : "Use my location"}</span>
              </button>
              {suggestions.map((s, i) => (
                <button key={`${s.label}-${i}`} type="button" onClick={() => { setWhere(s.label); setPoint({ lat: s.lat, lng: s.lng }); setSuggestions([]); setOpen(false); }} className="flex w-full items-center gap-3 rounded-[12px] px-3 py-3 text-left hover:bg-bg-subtle">
                  <span className="inline-flex size-9 items-center justify-center rounded-[10px] bg-bg-subtle"><MapPin className="size-4" strokeWidth={1.5} /></span>
                  <span className="type-subhead text-text">{s.label}</span>
                </button>
              ))}
            </div>
          ) : null}
        </div>

        <label className="rounded-pill px-5 py-3 hover:bg-bg-subtle transition-colors duration-[var(--dur-fast)] sm:border-l sm:border-separator sm:rounded-none">
          <div className="type-footnote font-semibold text-text flex items-center gap-2"><Calendar className="size-3.5 text-text-secondary" strokeWidth={1.5} aria-hidden />When</div>
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="mt-0.5 w-full bg-transparent type-subhead text-text outline-none [color-scheme:light] dark:[color-scheme:dark]" aria-label="Date" />
        </label>

        <label className="rounded-pill px-5 py-3 hover:bg-bg-subtle transition-colors duration-[var(--dur-fast)] sm:border-l sm:border-separator sm:rounded-none">
          <div className="type-footnote font-semibold text-text flex items-center gap-2"><Users className="size-3.5 text-text-secondary" strokeWidth={1.5} aria-hidden />Seats</div>
          <input type="number" min={1} max={30} value={seats} onChange={(e) => setSeats(Math.min(30, Math.max(1, Number(e.target.value) || 1)))} className="mt-0.5 w-full bg-transparent type-subhead text-text outline-none tabular-nums" aria-label="Seats" />
        </label>

        <div className="p-1">
          <Button className="w-full sm:w-auto" aria-label="Search dinners" onClick={() => submit()} icon={<Search className="size-4" strokeWidth={1.5} />}>
            Search
          </Button>
        </div>
      </div>
    </div>
  );
}
