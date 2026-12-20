import { NextResponse } from "next/server";
import { getMockMenu } from "@/mocks/fixtures/dinner-details";

export async function GET(_request: Request, { params }: { params: Promise<{ menuId: string }> }) {
  const { menuId } = await params;
  const base = process.env.NEXT_PUBLIC_API_BASE_URL;
  if (base && base !== "mock") {
    const upstream = await fetch(`${base.replace(/\/$/, "")}/api/v1/menus/${menuId}`, { headers: { Accept: "application/json" }, cache: "no-store" });
    const data = await upstream.json().catch(() => null);
    return NextResponse.json(data, { status: upstream.status });
  }
  const menu = getMockMenu(menuId);
  if (!menu) return NextResponse.json({ title: "Menu not found", status: 404 }, { status: 404 });
  return NextResponse.json(menu);
}
