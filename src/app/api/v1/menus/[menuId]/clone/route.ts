import { NextResponse } from "next/server";
import type { components } from "@/lib/api/schema";
import { cloneMenu } from "@/mocks/host-store";

export async function POST(request: Request, { params }: { params: Promise<{ menuId: string }> }) {
  const { menuId } = await params;
  const body = (await request.json().catch(() => ({}))) as Partial<components["schemas"]["CloneMenuRequest"]>;
  const base = process.env.NEXT_PUBLIC_API_BASE_URL;
  const idem = request.headers.get("Idempotency-Key") ?? crypto.randomUUID();
  if (base && base !== "mock") {
    const upstream = await fetch(`${base.replace(/\/$/, "")}/api/v1/menus/${menuId}/clone`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "Idempotency-Key": idem,
        ...(request.headers.get("authorization") ? { Authorization: request.headers.get("authorization")! } : {}),
      },
      body: JSON.stringify(body),
      cache: "no-store",
    });
    return NextResponse.json(await upstream.json().catch(() => null), { status: upstream.status });
  }
  if (typeof body.title !== "string" || !body.title.trim()) {
    return NextResponse.json({ title: "title is required", status: 400 }, { status: 400 });
  }
  const menu = cloneMenu(menuId, body.title);
  if (!menu) return NextResponse.json({ title: "Menu not found", status: 404 }, { status: 404 });
  return NextResponse.json(menu);
}
