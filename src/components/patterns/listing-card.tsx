import Link from "next/link";
import { Star } from "lucide-react";
import type { components } from "@/lib/api/schema";
import { formatDinnerDate, formatDistanceKm, formatMoneyMinor } from "@/lib/format";

type Dinner = components["schemas"]["DinnerSearchResult"];

export function ListingCard({ dinner, href }: { dinner: Dinner; href: string }) {
  const price = dinner.pricePerSlot;
  const rating = dinner.dinnerRating?.average;
  const soldOut = (dinner.availableSlots ?? 0) <= 0;
  const fewSeats = !soldOut && (dinner.availableSlots ?? 0) <= 2;
  const area = dinner.publicArea?.locality;
  const distance = dinner.distanceMeters != null ? formatDistanceKm(dinner.distanceMeters / 1000) : null;

  return (
    <Link href={href} className="group block rounded-[var(--r-lg)] focus-visible:outline-offset-4">
      <div className="relative aspect-[4/3] overflow-hidden rounded-[var(--r-lg)] bg-bg-subtle">
        <div className="absolute inset-0 flex items-end p-4 bg-[linear-gradient(180deg,transparent_35%,rgba(0,0,0,0.22)_100%)]">
          <div className="text-white/92 type-subhead font-medium">{dinner.cuisineTags?.[0] ?? "Home-cooked dinner"}</div>
        </div>
        {soldOut ? <Badge>Sold out</Badge> : null}
        {fewSeats ? <Badge>Few seats left</Badge> : null}
      </div>
      <div className="pt-3">
        <div className="flex items-start justify-between gap-3">
          <h3 className="type-headline text-text text-balance">{dinner.title}</h3>
          {rating ? (
            <div className="flex items-center gap-1 type-subhead text-text shrink-0 pt-0.5">
              <Star className="size-3.5 fill-current" strokeWidth={1.5} aria-hidden />
              <span className="tabular-nums">{rating.toFixed(1)}</span>
            </div>
          ) : null}
        </div>
        <p className="type-subhead text-text-secondary mt-1">{[area, distance].filter(Boolean).join(" · ")}</p>
        <p className="type-subhead text-text-secondary mt-1">
          {dinner.startAt && dinner.timeZone ? formatDinnerDate(dinner.startAt, dinner.timeZone) : "Date to be announced"}
        </p>
        {price ? (
          <p className="type-subhead text-text mt-2">
            <span className="font-semibold tabular-nums">{formatMoneyMinor(price.amount, price.currency)}</span>
            <span className="text-text-secondary"> per seat</span>
          </p>
        ) : null}
      </div>
    </Link>
  );
}

function Badge({ children }: { children: React.ReactNode }) {
  return <span className="absolute left-3 top-3 rounded-pill bg-[color-mix(in_srgb,var(--surface)_90%,transparent)] px-3 py-1.5 type-footnote font-medium text-text shadow-[var(--shadow-1)]">{children}</span>;
}
