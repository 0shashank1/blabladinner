import { NextResponse } from "next/server";
import { menuStore } from "@/mocks/host-store";

export async function GET(request: Request, { params }: { params: Promise<{ menuId: string }> }) {
  const { menuId } = await params;
  const base = process.env.NEXT_PUBLIC_API_BASE_URL;
  if (base && base !== "mock") {
    const upstream = await fetch(`${base.replace(/\/$/, "")}/api/v1/menus/${menuId}`, { headers: { Accept: "application/json", ...(request.headers.get("authorization") ? { Authorization: request.headers.get("authorization")! } : {}) }, cache: "no-store" });
    return NextResponse.json(await upstream.json().catch(() => null), { status: upstream.status });
  }
  const menu = menuStore.find((m) => m.id === menuId);
  if (!menu) return NextResponse.json({ title: "Menu not found", status: 404 }, { status: 404 });
  return NextResponse.json(menu);
}
