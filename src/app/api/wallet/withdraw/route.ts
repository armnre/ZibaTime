import { NextResponse, type NextRequest } from "next/server";

import { formatZodError, withdrawalSchema } from "@/lib/validation";
import { readJson, withBusiness } from "@/server/business-api";
import { notifyUser } from "@/server/notifications";
import { clientIp, rateLimit } from "@/server/rate-limit";
import { requestWithdrawal } from "@/server/wallet";
import { formatToman } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  return withBusiness(request, async ({ salon, user }) => {
    const limit = rateLimit(`withdraw:${salon.id}:${clientIp(request)}`, 5, 3600);
    if (!limit.ok) return NextResponse.json({ error: "تعداد درخواست برداشت زیاد است" }, { status: 429 });

    const parsed = withdrawalSchema.safeParse(await readJson(request));
    if (!parsed.success) return NextResponse.json(formatZodError(parsed.error), { status: 400 });

    const result = await requestWithdrawal({ salonId: salon.id, userId: user.id, ...parsed.data });
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });

    await notifyUser(user.id, "withdrawal", {
      title: "درخواست برداشت ثبت شد",
      body: `مبلغ ${formatToman(parsed.data.amount)} پس از تأیید مالی به حساب شما واریز می‌شود.`,
      href: "/business/wallet",
    });
    return NextResponse.json({ ok: true, id: result.id }, { status: 201 });
  });
}
