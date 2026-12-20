"use client";

import Map, { Layer, Marker, NavigationControl, Source } from "react-map-gl/maplibre";
import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useMemo, useRef, useState } from "react";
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
  showAreaRadius = false,
}: {
  dinners: Dinner[];
  center: { lat: number; lng: number };
  hoveredId?: string | null;
  selectedId?: string | null;
  onHover?: (id: string | null) => void;
  onSelect?: (id: string) => void;
  onSearchArea?: (center: { lat: number; lng: number }) => void;
  showAreaRadius?: boolean;
}) {
  const safeCenter = useMemo(() => {
    const lat = Number(center.lat);
    const lng = Number(center.lng);
    return Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : { lat: 17.4156, lng: 78.4347 };
  }, [center.lat, center.lng]);
  const [moved, setMoved] = useState(false);
  const [viewCenter, setViewCenter] = useState(safeCenter);
  const markerObservers = useRef(new globalThis.Map<string, MutationObserver>());
  const styleUrl = process.env.NEXT_PUBLIC_MAP_STYLE_URL || "https://basemaps.cartocdn.com/gl/positron-gl-style/style.json";

  useEffect(() => {
    const observers = markerObservers.current;
    return () => {
      for (const observer of observers.values()) observer.disconnect();
      observers.clear();
    };
  }, []);

  const markers = useMemo(
    () =>
      dinners.filter((d) => {
        const lat = d.publicArea?.approximatePoint?.latitude;
        const lng = d.publicArea?.approximatePoint?.longitude;
        return typeof lat === "number" && typeof lng === "number" && Number.isFinite(lat) && Number.isFinite(lng);
      }),
    [dinners],
  );

  const areaGeoJson = useMemo(() => {
    if (!showAreaRadius) return null;
    const d = markers[0];
    const lat = d?.publicArea?.approximatePoint?.latitude;
    const lng = d?.publicArea?.approximatePoint?.longitude;
    const radius = d?.publicArea?.radiusMeters ?? 800;
    if (typeof lat !== "number" || typeof lng !== "number") return null;
    const points = 64;
    const coords: [number, number][] = [];
    for (let i = 0; i <= points; i++) {
      const angle = (i / points) * Math.PI * 2;
      const dx = (radius / 111320) * Math.cos(angle) / Math.cos((lat * Math.PI) / 180);
      const dy = (radius / 110540) * Math.sin(angle);
      coords.push([lng + dx, lat + dy]);
    }
    return { type: "FeatureCollection" as const, features: [{ type: "Feature" as const, properties: {}, geometry: { type: "Polygon" as const, coordinates: [coords] } }] };
  }, [markers, showAreaRadius]);

  return (
    <div className="relative h-full min-h-[420px] w-full overflow-hidden rounded-[var(--r-xl)] bg-bg-subtle">
      <Map
        initialViewState={{ latitude: safeCenter.lat, longitude: safeCenter.lng, zoom: showAreaRadius ? 13.2 : 11.5 }}
        mapStyle={styleUrl}
        onMoveEnd={(e) => {
          setMoved(true);
          setViewCenter({ lat: e.viewState.latitude, lng: e.viewState.longitude });
        }}
        style={{ width: "100%", height: "100%" }}
      >
        <NavigationControl position="top-right" showCompass={false} />
        {areaGeoJson ? (
          <Source id="area-radius" type="geojson" data={areaGeoJson}>
            <Layer id="area-radius-fill" type="fill" paint={{ "fill-color": "#D63A52", "fill-opacity": 0.08 }} />
            <Layer id="area-radius-line" type="line" paint={{ "line-color": "#D63A52", "line-width": 1.5, "line-opacity": 0.35 }} />
          </Source>
        ) : null}
        {markers.map((d) => {
          const id = d.dinnerId ?? "";
          const active = hoveredId === id || selectedId === id;
          const price = d.pricePerSlot;
          return (
            <Marker
              key={id}
              latitude={d.publicArea!.approximatePoint.latitude}
              longitude={d.publicArea!.approximatePoint.longitude}
              anchor="bottom"
              ref={(marker) => {
                const previous = markerObservers.current.get(id);
                previous?.disconnect();
                if (!marker) {
                  markerObservers.current.delete(id);
                  return;
                }
                const element = marker.getElement();
                const clearWrapperSemantics = () => {
                  element.removeAttribute("role");
                  element.removeAttribute("aria-label");
                  element.style.cursor = "default";
                };
                clearWrapperSemantics();
                const observer = new MutationObserver(clearWrapperSemantics);
                observer.observe(element, { attributes: true, attributeFilter: ["role", "aria-label"] });
                markerObservers.current.set(id, observer);
              }}
            >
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
