import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { DinnerDetail } from "@/features/dinners/components/dinner-detail";
import { getMockDinner, getMockHost, getMockMenu } from "@/mocks/fixtures/dinner-details";
import type { components } from "@/lib/api/schema";

type Dinner = components["schemas"]["DinnerDetailsResponse"];
type Menu = components["schemas"]["MenuResponseV1"] | null;
type Host = components["schemas"]["HostProfileResponse"] | null;

async function fetchJson<T>(path: string): Promise<T | null> {
  const base = process.env.NEXT_PUBLIC_API_BASE_URL;
  const url = !base || base === "mock" ? `http://localhost${path}` : `${base.replace(/\/$/, "")}${path}`;
  if (!base || base === "mock") return null;
  const res = await fetch(url, { headers: { Accept: "application/json" }, cache: "no-store" });
  if (!res.ok) return null;
  return (await res.json()) as T;
}

async function loadDinner(id: string): Promise<{ dinner: Dinner | null; menu: Menu; host: Host }> {
  const base = process.env.NEXT_PUBLIC_API_BASE_URL;
  if (!base || base === "mock") {
    const dinner = getMockDinner(id);
    if (!dinner) return { dinner: null, menu: null, host: null };
    const menu = dinner.menuId ? getMockMenu(dinner.menuId) : null;
    const host = dinner.hostId ? getMockHost(dinner.hostId) : null;
    return { dinner, menu, host: host as Host };
  }
  const dinner = await fetchJson<Dinner>(`/api/v1/dinners/${id}`);
  if (!dinner) return { dinner: null, menu: null, host: null };
  const [menu, host] = await Promise.all([
    dinner.menuId ? fetchJson<Menu>(`/api/v1/menus/${dinner.menuId}`) : Promise.resolve(null),
    dinner.hostId ? fetchJson<Host>(`/api/v1/hosts/${dinner.hostId}`) : Promise.resolve(null),
  ]);
  return { dinner, menu, host };
}

export async function generateMetadata({ params }: { params: Promise<{ dinnerId: string }> }): Promise<Metadata> {
  const { dinnerId } = await params;
  const { dinner } = await loadDinner(dinnerId);
  if (!dinner) return { title: "Dinner not found" };
  return {
    title: dinner.title ?? "Dinner",
    description: dinner.description ?? `Home-cooked dinner in ${dinner.publicArea?.locality ?? "your area"}.`,
  };
}

export default async function DinnerPage({ params, searchParams }: { params: Promise<{ dinnerId: string }>; searchParams: Promise<{ seats?: string }> }) {
  const { dinnerId } = await params;
  const sp = await searchParams;
  const initialSeats = sp.seats ? Number(sp.seats) : undefined;
  const { dinner, menu, host } = await loadDinner(dinnerId);
  if (!dinner) notFound();
  const eventSchema = {
    "@context": "https://schema.org",
    "@type": "Event",
    name: dinner.title ?? "Dinner",
    description: dinner.description,
    startDate: dinner.startAt,
    endDate: dinner.endAt,
    eventStatus: "https://schema.org/EventScheduled",
    location: {
      "@type": "Place",
      name: dinner.publicArea?.locality ?? "Neighbourhood dinner",
      address: {
        "@type": "PostalAddress",
        addressLocality: dinner.publicArea?.locality,
        addressCountry: "IN",
      },
    },
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(eventSchema).replace(/</g, "\\u003c") }} />
      <DinnerDetail dinner={dinner} menu={menu} host={host} initialSeats={Number.isFinite(initialSeats) ? initialSeats : undefined} />
    </>
  );
}
