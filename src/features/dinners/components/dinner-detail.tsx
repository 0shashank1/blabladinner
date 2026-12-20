import Link from "next/link";
import { MapPin, ShieldCheck } from "lucide-react";
import type { components } from "@/lib/api/schema";
import { formatDinnerDateTime, formatMoneyMinor } from "@/lib/format";
import { BookingCard } from "@/features/booking/components/booking-card";
import { PriceMap } from "@/components/patterns/price-map";
import { RatingSummary } from "@/components/patterns/rating-summary";
import { ReviewList } from "@/features/reviews/components/review-list";

type Dinner = components["schemas"]["DinnerDetailsResponse"];
type Menu = components["schemas"]["MenuResponseV1"] | null;
type Host = components["schemas"]["HostProfileResponse"] | null;

export function DinnerDetail({ dinner, menu, host, initialSeats }: { dinner: Dinner; menu: Menu; host: Host; initialSeats?: number }) {
  const price = dinner.pricePerSlot;
  const area = dinner.publicArea?.locality;
  const when = dinner.startAt && dinner.timeZone ? formatDinnerDateTime(dinner.startAt, dinner.timeZone) : null;
  const mapCenter = dinner.publicArea?.approximatePoint
    ? { lat: dinner.publicArea.approximatePoint.latitude, lng: dinner.publicArea.approximatePoint.longitude }
    : null;

  return (
    <main className="container-content py-8 sm:py-10">
      <div className="max-w-3xl">
        <p className="type-subhead text-text-secondary">{area ?? "Neighbourhood shared after confirmation"}</p>
        <h1 className="type-title-1 text-text mt-2 text-balance">{dinner.title}</h1>
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 type-subhead text-text-secondary">
          {dinner.rating?.average || dinner.dinnerRating?.average ? (
            <RatingSummary summary={dinner.rating ?? dinner.dinnerRating} label="Dinner rating" />
          ) : null}
          {when ? <span>{when}</span> : null}
          {price ? <span><span className="text-text font-medium tabular-nums">{formatMoneyMinor(price.amount, price.currency)}</span> per seat</span> : null}
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1.4fr)_minmax(320px,0.8fr)]">
        <div className="min-w-0">
          <div className="aspect-[16/9] overflow-hidden rounded-[var(--r-xl)] bg-bg-subtle flex items-end p-6">
            <div>
              <p className="type-footnote text-text-secondary">Home-cooked dinner</p>
              <p className="type-title-2 text-text mt-1">{dinner.cuisineTags?.[0] ?? "A shared table"}</p>
            </div>
          </div>

          <section className="mt-8 py-8 border-t border-separator">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="type-title-3 text-text">Hosted by {host?.displayName ?? dinner.host?.displayName ?? "a local host"}</h2>
                <p className="type-subhead text-text-secondary mt-1">{host?.languages?.length ? `Speaks ${host.languages.join(", ")}` : "Local host"}</p>
              </div>
              {host?.verificationStatus === "VERIFIED" ? (
                <span className="inline-flex items-center gap-2 type-subhead text-text-secondary"><ShieldCheck className="size-4" strokeWidth={1.5} />Verified</span>
              ) : null}
            </div>
            {dinner.description ? <p className="type-body text-text-secondary mt-5 max-w-2xl">{dinner.description}</p> : null}
          </section>

          <section className="py-8 border-t border-separator">
            <h2 className="type-title-3 text-text">The menu</h2>
            {menu?.sections?.length ? (
              <div className="mt-6 space-y-8">
                {menu.sections.map((section) => (
                  <div key={section.id ?? section.name}>
                    <h3 className="type-headline text-text">{section.name}</h3>
                    {section.description ? <p className="type-subhead text-text-secondary mt-1">{section.description}</p> : null}
                    <ul className="mt-4 space-y-4">
                      {(section.items ?? []).map((item) => (
                        <li key={item.id ?? item.name} className="pb-4 border-b border-separator last:border-b-0 last:pb-0">
                          <div className="flex items-start justify-between gap-4">
                            <div>
                              <p className="type-body text-text">{item.name}</p>
                              {item.description ? <p className="type-subhead text-text-secondary mt-1">{item.description}</p> : null}
                            </div>
                          </div>
                          <div className="mt-2 flex flex-wrap gap-2">
                            {(item.dietaryTags ?? []).map((tag) => <span key={tag} className="rounded-pill bg-bg-subtle px-3 py-1 type-footnote text-text-secondary">{tag.replaceAll("_", " ")}</span>)}
                            {(item.allergens ?? []).map((tag) => <span key={tag} className="rounded-pill bg-bg-subtle px-3 py-1 type-footnote text-text-secondary">contains {tag}</span>)}
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            ) : (
              <p className="type-body text-text-secondary mt-4">Menu details will appear here.</p>
            )}
            <p className="type-footnote text-text-secondary mt-6">Dinners that are already published keep the menu they were published with.</p>
          </section>

          <section className="py-8 border-t border-separator">
            <h2 className="type-title-3 text-text">Where</h2>
            <p className="type-body text-text-secondary mt-2 flex items-center gap-2"><MapPin className="size-4" strokeWidth={1.5} />{area ?? "Approximate area shown after booking opens"}</p>
            <p className="type-subhead text-text-secondary mt-2">Exact address shared after confirmation.</p>
            {mapCenter ? (
              <div className="mt-5 h-[320px]">
                <PriceMap dinners={[dinner]} center={mapCenter} selectedId={dinner.dinnerId} showAreaRadius />
              </div>
            ) : null}
          </section>

          <section className="py-8 border-t border-separator">
            <h2 className="type-title-3 text-text">House rules</h2>
            <ul className="mt-4 space-y-2 type-body text-text-secondary">
              <li>Pay at the dinner.</li>
              <li>Be on time so everyone can eat together.</li>
              <li>{dinner.bookingMode === "REQUIRES_APPROVAL" ? "The host confirms your request before the booking is final." : "Your seat is reserved right away."}</li>
            </ul>
          </section>

          <section className="py-8 border-t border-separator">
            <h2 className="type-title-3 text-text">About the host</h2>
            <div className="mt-4 rounded-[var(--r-xl)] border border-separator p-5">
              <div className="flex items-center gap-4">
                <div className="size-14 rounded-full bg-bg-subtle flex items-center justify-center type-headline text-text">{(host?.displayName ?? dinner.host?.displayName ?? "H").slice(0,1)}</div>
                <div>
                  <p className="type-headline text-text">{host?.displayName ?? dinner.host?.displayName}</p>
                  <p className="type-subhead text-text-secondary">{host?.cuisines?.length ? host.cuisines.join(", ") : "Home cook"}</p>
                </div>
              </div>
              {host?.bio ? <p className="type-body text-text-secondary mt-4">{host.bio}</p> : null}
              {host?.rating || dinner.host?.rating ? (
                <div className="mt-4"><RatingSummary summary={host?.rating ?? dinner.host?.rating} label="Host rating" /></div>
              ) : null}
              {host?.hostId ? <Link href={`/hosts/${host.hostId}`} className="inline-block mt-4 type-subhead text-link">View host profile</Link> : null}
            </div>
          </section>

          {dinner.dinnerId ? <ReviewList subjectType="DINNER" subjectId={dinner.dinnerId} title="Guest reviews" limit={4} /> : null}
        </div>

        <div className="lg:sticky lg:top-24 h-fit">
          <BookingCard dinner={dinner} initialSeats={initialSeats} />
        </div>
      </div>
    </main>
  );
}
