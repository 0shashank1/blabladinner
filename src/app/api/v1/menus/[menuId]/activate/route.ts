import { NextResponse } from "next/server";
import { menuStore } from "@/mocks/host-store";

export async function POST(request: Request, { params }: { params: Promise<{ menuId: string }> }) {
  const { menuId } = await params;
  const base = process.env.NEXT_PUBLIC_API_BASE_URL;
  if (base && base !== "mock") {
    const upstream = await fetch(`${base.replace(/\/$/, "")}/api/v1/menus/${menuId}/activate`, { method: "POST", headers: { Accept: "application/json", ...(request.headers.get("authorization") ? { Authorization: request.headers.get("authorization")! } : {}) }, cache: "no-store" });
    return NextResponse.json(await upstream.json().catch(() => null), { status: upstream.status });
  }
  const menu = menuStore.find((m) => m.id === menuId);
  if (!menu) return NextResponse.json({ title: "Menu not found", status: 404 }, { status: 404 });
  const hasItems = (menu.sections ?? []).every((s) => (s.items?.length ?? 0) > 0) && (menu.sections?.length ?? 0) > 0;
  if (!hasItems) return NextResponse.json({ title: "Add at least one dish to every course first.", status: 409, code: "MENU_NOT_ACTIVATABLE" }, { status: 409 });
  menu.status = "ACTIVE";
  return NextResponse.json(menu);
}
