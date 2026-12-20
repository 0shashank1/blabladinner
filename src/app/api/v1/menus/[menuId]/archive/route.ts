import { NextResponse } from "next/server";
import { getMenu, upsertMenu } from "@/mocks/host-store";
export async function POST(request: Request, { params }: { params: Promise<{ menuId: string }> }) {
  const { menuId } = await params; const base = process.env.NEXT_PUBLIC_API_BASE_URL;
  if (base && base !== "mock") {
    const upstream = await fetch(`${base.replace(/\/$/, "")}/api/v1/menus/${menuId}/archive`, { method: "POST", headers: { Accept: "application/json", ...(request.headers.get("authorization") ? { Authorization: request.headers.get("authorization")! } : {}) }, cache: "no-store" });
    return NextResponse.json(await upstream.json().catch(() => null), { status: upstream.status });
  }
  const menu = getMenu(menuId); if (!menu) return NextResponse.json({ title: "Menu not found", status: 404 }, { status: 404 });
  menu.status = "ARCHIVED"; upsertMenu(menu); return NextResponse.json(menu);
}
