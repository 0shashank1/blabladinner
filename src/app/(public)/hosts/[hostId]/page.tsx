import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ShieldCheck } from "lucide-react";
import { RatingSummary } from "@/components/patterns/rating-summary";
import { ReviewList } from "@/features/reviews/components/review-list";
import { getMockHost } from "@/mocks/fixtures/dinner-details";
import type { components } from "@/lib/api/schema";

type Host = components["schemas"]["HostProfileResponse"];

export const metadata: Metadata = { title: "Host profile" };

async function loadHost(hostId: string): Promise<Host | null> {
  const base = process.env.NEXT_PUBLIC_API_BASE_URL;
  if (!base || base === "mock") return getMockHost(hostId) as Host | null;
  const res = await fetch(`${base.replace(/\/$/, "")}/api/v1/hosts/${hostId}`, {
    headers: { Accept: "application/json" },
    cache: "no-store",
  });
  if (!res.ok) return null;
  return (await res.json()) as Host;
}

export default async function HostProfilePage({ params }: { params: Promise<{ hostId: string }> }) {
  const { hostId } = await params;
  const host = await loadHost(hostId);
  if (!host) notFound();

  return (
    <main className="container-content py-10">
      <div className="max-w-3xl">
        <div className="flex flex-wrap items-center gap-4">
          <div className="size-16 rounded-full bg-bg-subtle flex items-center justify-center type-title-2 text-text">
            {(host.displayName ?? "H").slice(0, 1)}
          </div>
          <div>
            <p className="type-subhead text-text-secondary">Host profile</p>
            <h1 className="type-title-1 text-text mt-1">{host.displayName ?? "Local host"}</h1>
            <p className="type-subhead text-text-secondary mt-1">{host.cuisines?.length ? host.cuisines.join(", ") : "Home cook"}</p>
          </div>
          {host.verificationStatus === "VERIFIED" ? (
            <span className="inline-flex items-center gap-2 type-subhead text-text-secondary"><ShieldCheck className="size-4" strokeWidth={1.5} />Verified</span>
          ) : null}
        </div>

        {host.bio ? <p className="type-body text-text-secondary mt-6">{host.bio}</p> : null}
        {host.languages?.length ? <p className="type-subhead text-text-secondary mt-4">Speaks {host.languages.join(", ")}</p> : null}
        {host.rating ? <div className="mt-6"><RatingSummary summary={host.rating} label="Host rating" detailed /></div> : null}
      </div>

      <div className="max-w-3xl">
        <ReviewList subjectType="HOST" subjectId={hostId} title="Guest reviews for this host" limit={5} />
      </div>
    </main>
  );
}
