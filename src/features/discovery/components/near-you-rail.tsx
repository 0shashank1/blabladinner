"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ListingCard } from "@/components/patterns/listing-card";
import { useDinnerSearch } from "@/features/discovery/api";
import type { SearchFilters } from "@/features/discovery/search-params";

const STORAGE_KEY = "bbd_last_location";

type StoredLocation = { lat: number; lng: number; where?: string };

export function NearYouRail() {
  const [location, setLocation] = useState<StoredLocation | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  useEffect(() => {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw) as StoredLocation;
      if (typeof parsed.lat === "number" && typeof parsed.lng === "number") {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrate saved location after mount
        setLocation(parsed);
      }
    } catch {}
  }, []);

  const filters: SearchFilters = {
    radiusKm: 10,
    dietary: [],
    cuisine: [],
    sort: "distance",
    lat: location?.lat,
    lng: location?.lng,
    where: location?.where,
  };
  const { data, isLoading, error } = useDinnerSearch(filters);

  const useMyLocation = () => {
    if (!navigator.geolocation) {
      setLocationError("Location is not available in this browser.");
      return;
    }
    setLocating(true);
    setLocationError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const next = { lat: pos.coords.latitude, lng: pos.coords.longitude, where: "Current location" };
        setLocation(next);
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        setLocating(false);
      },
      () => {
        setLocationError("We couldn't get your location. Try searching by neighbourhood.");
        setLocating(false);
      },
      { enableHighAccuracy: false, timeout: 8000 },
    );
  };

  return (
    <section className="mt-20 w-full">
      <div className="flex items-end justify-between gap-4 mb-6">
        <div>
          <h2 className="type-title-2 text-text">Dinners near you</h2>
          <p className="type-subhead text-text-secondary mt-1">
            {location ? `Showing dinners near ${location.where ?? "your location"}.` : "Set a location to see nearby dinners."}
          </p>
        </div>
        {!location ? (
          <Button variant="secondary" onClick={useMyLocation} loading={locating}>
            Use my location
          </Button>
        ) : (
          <Link href={`/search?lat=${location.lat}&lng=${location.lng}&where=${encodeURIComponent(location.where ?? "Current location")}`} className="type-subhead text-link">
            See all
          </Link>
        )}
      </div>

      {locationError ? <p className="type-subhead text-danger mb-4">{locationError}</p> : null}

      {!location ? (
        <div className="rounded-[var(--r-xl)] bg-bg-subtle px-6 py-10 text-center">
          <p className="type-headline text-text">No location selected yet</p>
          <p className="type-body text-text-secondary mt-2 max-w-md mx-auto">
            Use search to choose a neighbourhood. We will only use your location if you ask.
          </p>
        </div>
      ) : isLoading ? (
        <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i}>
              <Skeleton className="aspect-[4/3] w-full rounded-[var(--r-lg)]" />
              <Skeleton className="h-5 w-3/4 mt-3" />
              <Skeleton className="h-4 w-1/2 mt-2" />
              <Skeleton className="h-4 w-2/3 mt-2" />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="rounded-[var(--r-xl)] bg-bg-subtle px-6 py-10 text-center">
          <p className="type-headline text-text">Couldn’t load dinners</p>
          <p className="type-body text-text-secondary mt-2">Something went wrong on our side. Try again.</p>
        </div>
      ) : (data?.results?.length ?? 0) === 0 ? (
        <div className="rounded-[var(--r-xl)] bg-bg-subtle px-6 py-10 text-center">
          <p className="type-headline text-text">No dinners nearby yet</p>
          <p className="type-body text-text-secondary mt-2">Try searching a different neighbourhood or widening the radius.</p>
          <div className="mt-5"><Button href="/search" variant="secondary">Explore dinners</Button></div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {(data?.results ?? []).slice(0, 4).map((dinner) => (
            <ListingCard key={dinner.dinnerId} dinner={dinner} href={`/dinners/${dinner.dinnerId}`} />
          ))}
        </div>
      )}
    </section>
  );
}
