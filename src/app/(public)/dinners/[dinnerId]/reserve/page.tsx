import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getMockDinner } from "@/mocks/fixtures/dinner-details";
import type { components } from "@/lib/api/schema";
import { ReserveFlow } from "@/features/booking/components/reserve-flow";

type Dinner = components["schemas"]["DinnerDetailsResponse"];

async function loadDinner(id: string): Promise<Dinner | null> {
  const base = process.env.NEXT_PUBLIC_API_BASE_URL;
  if (!base || base === "mock") return getMockDinner(id);
  const res = await fetch(`${base.replace(/\/$/, "")}/api/v1/dinners/${id}`, { headers: { Accept: "application/json" }, cache: "no-store" });
  if (!res.ok) return null;
  return (await res.json()) as Dinner;
}

export const metadata: Metadata = { title: "Reserve" };

export default async function ReservePage({ params, searchParams }: { params: Promise<{ dinnerId: string }>; searchParams: Promise<{ seats?: string }> }) {
  const { dinnerId } = await params;
  const sp = await searchParams;
  const dinner = await loadDinner(dinnerId);
  if (!dinner) notFound();
  const seats = sp.seats ? Number(sp.seats) : undefined;
  return <ReserveFlow dinner={dinner} initialSeats={Number.isFinite(seats) ? (seats as number) : undefined} />;
}
