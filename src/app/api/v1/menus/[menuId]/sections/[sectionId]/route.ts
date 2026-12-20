import { NextResponse } from "next/server";
import { getMenu, upsertMenu } from "@/mocks/host-store";

export async function PUT(request: Request, { params }: { params: Promise<{ menuId: string; sectionId: string }> }) {
  const { menuId, sectionId } = await params; const body = await request.json().catch(() => ({}));
  const base = process.env.NEXT_PUBLIC_API_BASE_URL;
  if (base && base !== "mock") {
    const upstream = await fetch(`${base.replace(/\/$/, "")}/api/v1/menus/${menuId}/sections/${sectionId}`, { method: "PUT", headers: { "Content-Type": "application/json", Accept: "application/json", ...(request.headers.get("authorization") ? { Authorization: request.headers.get("authorization")! } : {}) }, body: JSON.stringify(body), cache: "no-store" });
    return NextResponse.json(await upstream.json().catch(() => null), { status: upstream.status });
  }
  const menu = getMenu(menuId); if (!menu) return NextResponse.json({ title: "Menu not found", status: 404 }, { status: 404 });
  menu.sections = (menu.sections ?? []).map((s) => s.id === sectionId ? { ...s, ...body } : s); upsertMenu(menu); return NextResponse.json(menu);
}
export async function DELETE(request: Request, { params }: { params: Promise<{ menuId: string; sectionId: string }> }) {
  const { menuId, sectionId } = await params;
  const base = process.env.NEXT_PUBLIC_API_BASE_URL;
  if (base && base !== "mock") {
    const upstream = await fetch(`${base.replace(/\/$/, "")}/api/v1/menus/${menuId}/sections/${sectionId}`, { method: "DELETE", headers: { Accept: "application/json", ...(request.headers.get("authorization") ? { Authorization: request.headers.get("authorization")! } : {}) }, cache: "no-store" });
    return NextResponse.json(await upstream.json().catch(() => null), { status: upstream.status });
  }
  const menu = getMenu(menuId); if (!menu) return NextResponse.json({ title: "Menu not found", status: 404 }, { status: 404 });
  menu.sections = (menu.sections ?? []).filter((s) => s.id !== sectionId); upsertMenu(menu); return NextResponse.json(menu);
}
