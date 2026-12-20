import { NextResponse } from "next/server";
import { menuStore } from "@/mocks/host-store";

export async function GET(request: Request) {
  const base = process.env.NEXT_PUBLIC_API_BASE_URL;
  const url = new URL(request.url);
  if (base && base !== "mock") {
    const upstream = await fetch(`${base.replace(/\/$/, "")}/api/v1/menus${url.search}`, { headers: { Accept: "application/json", ...(request.headers.get("authorization") ? { Authorization: request.headers.get("authorization")! } : {}) }, cache: "no-store" });
    return NextResponse.json(await upstream.json().catch(() => null), { status: upstream.status });
  }
  return NextResponse.json({ items: menuStore, page: { limit: 20, nextCursor: null } });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const base = process.env.NEXT_PUBLIC_API_BASE_URL;
  if (base && base !== "mock") {
    const upstream = await fetch(`${base.replace(/\/$/, "")}/api/v1/menus`, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json", ...(request.headers.get("authorization") ? { Authorization: request.headers.get("authorization")! } : {}) }, body: JSON.stringify(body), cache: "no-store" });
    return NextResponse.json(await upstream.json().catch(() => null), { status: upstream.status });
  }
  const sections = Array.isArray(body.sections) ? body.sections : [];
  const menu = {
    id: crypto.randomUUID(),
    hostId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    status: "DRAFT",
    version: 1,
    ...body,
    sections: sections.map((s: Record<string, unknown>, si: number) => {
      const items = Array.isArray(s.items) ? (s.items as Record<string, unknown>[]) : [];
      return { id: crypto.randomUUID(), displayOrder: si + 1, ...s, items: items.map((it, ii) => ({ id: crypto.randomUUID(), displayOrder: ii + 1, dietaryTags: [], allergens: [], ...it })) };
    }),
  };
  menuStore.unshift(menu);
  return NextResponse.json(menu);
}
