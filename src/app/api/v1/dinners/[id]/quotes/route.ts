import { NextResponse } from "next/server";
import type { components } from "@/lib/api/schema";
import { makeMockQuote } from "@/mocks/fixtures/dinner-details";
import { getDinner } from "@/mocks/host-store";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await request.json().catch(() => ({} as Record<string, unknown>));
  const base = process.env.NEXT_PUBLIC_API_BASE_URL;
  if (base && base !== "mock") {
    const upstream = await fetch(`${base.replace(/\/$/, "")}/api/v1/dinners/${id}/quotes`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
    });
    const data = await upstream.json().catch(() => null);
    return NextResponse.json(data, { status: upstream.status });
  }
  const slots = typeof body.slots === "number" ? body.slots : 1;
  const dinner = getDinner(id);
  if (!dinner) {
    const quote = makeMockQuote(id, slots);
    if (!quote) return NextResponse.json({ title: "Dinner not found", status: 404 }, { status: 404 });
    return NextResponse.json(quote);
  }
  if (!dinner.pricePerSlot) return NextResponse.json({ title: "Price is not set", status: 400 }, { status: 400 });

  const unit = dinner.pricePerSlot.amount;
  const currency = dinner.pricePerSlot.currency;
  const subtotal = unit * slots;
  const platformFee = Math.round(subtotal * 0.1);
  const tax = Math.round(subtotal * 0.05);
  const total = subtotal + platformFee + tax;
  const now = Date.now();
  const quote: components["schemas"]["QuoteResponse"] = {
    quoteId: `quote-${id}-${slots}`,
    dinnerId: id,
    slots,
    availability: {
      availableSlots: dinner.availableSlots ?? 0,
      bookable: (dinner.availableSlots ?? 0) >= slots,
      reason: (dinner.availableSlots ?? 0) >= slots ? null : "SOLD_OUT",
    },
    pricingVersion: dinner.pricingVersion ?? 1,
    bill: {
      currency,
      lines: [
        { code: "SEAT", description: `${slots} seat${slots === 1 ? "" : "s"} x ${currency} ${(unit / 100).toLocaleString("en-IN")}`, quantity: slots, unitAmount: { amount: unit, currency }, rate: null, amount: { amount: subtotal, currency } },
        { code: "PLATFORM_FEE", description: "Service fee", quantity: 1, unitAmount: { amount: platformFee, currency }, rate: null, amount: { amount: platformFee, currency } },
        { code: "TAX", description: "Taxes", quantity: 1, unitAmount: { amount: tax, currency }, rate: null, amount: { amount: tax, currency } },
        { code: "TOTAL", description: "Total", quantity: 1, unitAmount: { amount: total, currency }, rate: null, amount: { amount: total, currency } },
      ],
      subtotal: { amount: subtotal, currency },
      platformFee: { amount: platformFee, currency },
      tax: { amount: tax, currency },
      total: { amount: total, currency },
      paymentMode: "PAY_ON_ARRIVAL",
    },
    cancellationPolicy: dinner.cancellationPolicy,
    issuedAt: new Date(now).toISOString(),
    validUntil: new Date(now + 15 * 60_000).toISOString(),
  };
  return NextResponse.json(quote);
}
