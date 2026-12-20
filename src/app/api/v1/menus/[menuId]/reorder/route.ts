import { NextResponse } from "next/server";
import { getMenu, upsertMenu } from "@/mocks/host-store";

export async function POST(request: Request, { params }: { params: Promise<{ menuId: string }> }) {
  const { menuId } = await params; const body = await request.json().catch(() => ({}));
  const base = process.env.NEXT_PUBLIC_API_BASE_URL;
  if (base && base !== "mock") {
    const upstream = await fetch(`${base.replace(/\/$/, "")}/api/v1/menus/${menuId}/reorder`, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json", ...(request.headers.get("authorization") ? { Authorization: request.headers.get("authorization")! } : {}) }, body: JSON.stringify(body), cache: "no-store" });
    return NextResponse.json(await upstream.json().catch(() => null), { status: upstream.status });
  }
  const menu = getMenu(menuId); if (!menu) return NextResponse.json({ title: "Menu not found", status: 404 }, { status: 404 });
  const order = Array.isArray(body.sections) ? body.sections : [];
  if (order.length) {
    menu.sections = order.map((s: { sectionId?: string; items?: Array<{ itemId?: string }> }, i: number) => {
      const existing = (menu.sections ?? []).find((x) => x.id === s.sectionId);
      if (!existing) return null;
      const itemsOrder = Array.isArray(s.items) ? s.items : [];
      const items = itemsOrder.length ? itemsOrder.map((it, idx) => {
        const ex = (existing.items ?? []).find((x) => x.id === it.itemId); return ex ? { ...ex, displayOrder: idx + 1 } : null;
      }).filter(Boolean) : existing.items;
      return { ...existing, displayOrder: i + 1, items: items as typeof existing.items };
    }).filter(Boolean) as typeof menu.sections;
  }
  upsertMenu(menu); return NextResponse.json(menu);
}
