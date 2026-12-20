"use client";

import { useState } from "react";
import Map, { Marker, NavigationControl } from "react-map-gl/maplibre";
import "maplibre-gl/dist/maplibre-gl.css";
import type { components } from "@/lib/api/schema";

type GeoPoint = components["schemas"]["GeoPoint"];

export function VenuePicker({ point, radiusMeters, onChange }: { point: GeoPoint; radiusMeters: number; onChange: (point: GeoPoint) => void }) {
  const [view, setView] = useState(point);
  const styleUrl = process.env.NEXT_PUBLIC_MAP_STYLE_URL || "https://basemaps.cartocdn.com/gl/positron-gl-style/style.json";
  return (
    <div className="relative h-72 w-full overflow-hidden rounded-[var(--r-xl)] border border-separator bg-bg-subtle sm:h-96">
      <Map
        initialViewState={{ latitude: point.latitude, longitude: point.longitude, zoom: 14 }}
        mapStyle={styleUrl}
        onMoveEnd={(e) => setView({ latitude: e.viewState.latitude, longitude: e.viewState.longitude })}
        style={{ width: "100%", height: "100%" }}
      >
        <NavigationControl position="top-right" showCompass={false} />
        <Marker
          latitude={point.latitude}
          longitude={point.longitude}
          draggable
          anchor="bottom"
          onDragEnd={(e) => onChange({ latitude: e.lngLat.lat, longitude: e.lngLat.lng })}
        >
          <button type="button" className="rounded-pill bg-text px-3 py-2 type-footnote font-semibold text-bg shadow-[var(--shadow-2)]" aria-label="Drag to set the dinner location">
            Venue
          </button>
        </Marker>
      </Map>
      <div className="pointer-events-none absolute bottom-3 left-3 rounded-[var(--r-md)] bg-surface/95 px-3 py-2 type-footnote text-text-secondary shadow-[var(--shadow-1)]">
        Guests see this neighbourhood, not the exact address, until a booking is confirmed. Area shown: about {Math.round(radiusMeters)} m.
      </div>
      <p className="sr-only">Map centred at latitude {view.latitude.toFixed(4)}, longitude {view.longitude.toFixed(4)}.</p>
    </div>
  );
}
