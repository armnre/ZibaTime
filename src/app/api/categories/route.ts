import { NextResponse } from "next/server";

import { getCategories, getServiceCountsByCategory } from "@/server/queries";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const [categories, counts] = await Promise.all([
      getCategories(),
      getServiceCountsByCategory(),
    ]);

    return NextResponse.json({
      data: categories.map((category) => ({
        ...category,
        serviceCount: counts[category.id] ?? 0,
      })),
    });
  } catch (error) {
    console.error("GET /api/categories failed", error);
    return NextResponse.json({ error: "خطا در دریافت دسته‌بندی‌ها" }, { status: 500 });
  }
}
