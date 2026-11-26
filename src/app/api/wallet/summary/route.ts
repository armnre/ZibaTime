import { NextResponse, type NextRequest } from "next/server";

import { withBusiness } from "@/server/business-api";
import { getWalletSummary, listWalletTransactions, listWithdrawals } from "@/server/wallet";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  return withBusiness(request, async ({ salon }) => {
    const [summary, transactions, withdrawals] = await Promise.all([
      getWalletSummary(salon.id),
      listWalletTransactions(salon.id),
      listWithdrawals(salon.id),
    ]);
    return NextResponse.json({ summary, transactions, withdrawals });
  });
}
