"use client";

import Map, { Marker, NavigationControl } from "react-map-gl/maplibre";
import "maplibre-gl/dist/maplibre-gl.css";
import { useMemo, useState } from "react";
import type { components } from "@/lib/api/schema";
import { formatMoneyMinor } from "@/lib/format";

type Dinner = components["schemas"]["DinnerSearchResult"];

export function PriceMap({
  dinners,
  center,
  hoveredId,
  selectedId,
  onHover,
  onSelect,
  onSearchArea,
}: {
  dinners: Dinner[];
  center: { lat: number; lng: number };
  hoveredId?: string | null;
  selectedId?: string | null;
  onHover?: (id: string | null) => void;
  onSelect?: (id: string) => void;
  onSearchArea?: (center: { lat: number; lng: number }) => void;
}) {
  const [moved, setMoved] = useState(false);
  const [viewCenter, setViewCenter] = useState(center);
  const styleUrl = process.env.NEXT_PUBLIC_MAP_STYLE_URL || "https://basemaps.cartocdn.com/gl/positron-gl-style/style.json";

  const markers = useMemo(
    () => dinners.filter((d) => d.publicArea?.approximatePoint?.latitude != null && d.publicArea?.approximatePoint?.longitude != null),
    [dinners],
  );

  return (
    <div className="relative h-full min-h-[420px] w-full overflow-hidden rounded-[var(--r-xl)] bg-bg-subtle">
      <Map
        initialViewState={{ latitude: center.lat, longitude: center.lng, zoom: 11.5 }}
        latitude={undefined}
        longitude={undefined}
        mapStyle={styleUrl}
        onMoveEnd={(e) => {
          setMoved(true);
          setViewCenter({ lat: e.viewState.latitude, lng: e.viewState.longitude });
        }}
        style={{ width: "100%", height: "100%" }}
      >
        <NavigationControl position="top-right" showCompass={false} />
        {markers.map((d) => {
          const id = d.dinnerId ?? "";
          const active = hoveredId === id || selectedId === id;
          const price = d.pricePerSlot;
          return (
            <Marker key={id} latitude={d.publicArea!.approximatePoint.latitude} longitude={d.publicArea!.approximatePoint.longitude} anchor="bottom">
              <button
                type="button"
                onMouseEnter={() => onHover?.(id)}
                onMouseLeave={() => onHover?.(null)}
                onFocus={() => onHover?.(id)}
                onBlur={() => onHover?.(null)}
                onClick={() => onSelect?.(id)}
                className={[
                  "rounded-pill px-3 py-2 type-footnote font-semibold tabular-nums shadow-[var(--shadow-2)] border transition-colors",
                  active ? "bg-text text-bg border-text" : "bg-surface text-text border-separator",
                ].join(" ")}
                aria-label={`${d.title ?? "Dinner"} ${price ? formatMoneyMinor(price.amount, price.currency) : ""}`}
              >
                {price ? formatMoneyMinor(price.amount, price.currency) : "—"}
              </button>
            </Marker>
          );
        })}
      </Map>
      {moved && onSearchArea ? (
        <div className="absolute left-1/2 top-4 -translate-x-1/2 z-10">
          <button
            type="button"
            onClick={() => { onSearchArea(viewCenter); setMoved(false); }}
            className="rounded-pill bg-surface px-4 py-2.5 type-subhead font-medium text-text shadow-[var(--shadow-2)] border border-separator hover:bg-bg-subtle"
          >
            Search this area
          </button>
        </div>
      ) : null}
    </div>
  );
}
