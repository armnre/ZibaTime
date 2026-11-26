import { NextResponse } from "next/server";

import { ForbiddenError, requireBusinessContext } from "@/server/business";

/** Shared guard for /api/business/* handlers. */
export async function withBusiness<T>(
  request: Request,
  handler: (context: Awaited<ReturnType<typeof requireBusinessContext>>) => Promise<T>,
) {
  try {
    const salonParam = new URL(request.url).searchParams.get("salonId");
    const context = await requireBusinessContext(salonParam ? Number(salonParam) : null);
    return await handler(context);
  } catch (error) {
    if (error instanceof ForbiddenError) {
      return NextResponse.json({ error: error.message }, { status: 403 });
    }
    console.error("business api failed", error);
    return NextResponse.json({ error: "خطای داخلی سرور" }, { status: 500 });
  }
}

export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return {};
  }
}
