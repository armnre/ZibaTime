import { and, desc, eq, sql } from "drizzle-orm";

import { db } from "@/db";
import { walletTransactions, withdrawalRequests } from "@/db/schema";
import { platformFeePercent as clampedFee, splitEarningWithRate } from "@/lib/coupon-math";

/** Platform commission on every completed appointment (percent). */
export function platformFeePercent(): number {
  return clampedFee(process.env.PLATFORM_FEE_PERCENT, 10);
}

export function splitEarning(gross: number) {
  return splitEarningWithRate(gross, platformFeePercent());
}

/** Balance is always the live sum of settled/pending transactions — never cached. */
export async function getWalletSummary(salonId: number) {
  const [row] = await db
    .select({
      available: sql<number>`coalesce(sum(case when ${walletTransactions.status} <> 'rejected' then ${walletTransactions.amount} else 0 end),0)::int`,
      pendingWithdrawals: sql<number>`coalesce(sum(case when ${walletTransactions.type} = 'withdrawal_request' and ${walletTransactions.status} = 'pending' then -${walletTransactions.amount} else 0 end),0)::int`,
      totalEarned: sql<number>`coalesce(sum(case when ${walletTransactions.type} = 'earning' then ${walletTransactions.amount} else 0 end),0)::int`,
      totalFees: sql<number>`coalesce(sum(${walletTransactions.platformFee}),0)::int`,
      paidOut: sql<number>`coalesce(sum(case when ${walletTransactions.type} in ('payout','withdrawal_request') and ${walletTransactions.status} = 'settled' then -${walletTransactions.amount} else 0 end),0)::int`,
    })
    .from(walletTransactions)
    .where(eq(walletTransactions.salonId, salonId));

  return {
    available: row?.available ?? 0,
    pendingWithdrawals: row?.pendingWithdrawals ?? 0,
    totalEarned: row?.totalEarned ?? 0,
    totalFees: row?.totalFees ?? 0,
    paidOut: row?.paidOut ?? 0,
    feePercent: platformFeePercent(),
  };
}

export async function listWalletTransactions(salonId: number, limit = 50) {
  return db
    .select()
    .from(walletTransactions)
    .where(eq(walletTransactions.salonId, salonId))
    .orderBy(desc(walletTransactions.createdAt))
    .limit(limit);
}

export async function listWithdrawals(salonId: number) {
  return db
    .select()
    .from(withdrawalRequests)
    .where(eq(withdrawalRequests.salonId, salonId))
    .orderBy(desc(withdrawalRequests.createdAt));
}

export type WithdrawResult = { ok: true; id: number } | { ok: false; error: string };

export async function requestWithdrawal(input: {
  salonId: number;
  userId: number;
  amount: number;
  iban: string;
  accountHolder: string;
}): Promise<WithdrawResult> {
  const summary = await getWalletSummary(input.salonId);
  if (input.amount < 100_000) return { ok: false, error: "حداقل مبلغ برداشت ۱۰۰,۰۰۰ تومان است" };
  if (input.amount > summary.available) {
    return { ok: false, error: "مبلغ درخواستی بیشتر از موجودی قابل برداشت است" };
  }

  return db.transaction(async (tx) => {
    // serialize wallet mutations per salon
    await tx.execute(sql`select pg_advisory_xact_lock(${900_000 + input.salonId})`);

    const [transaction] = await tx
      .insert(walletTransactions)
      .values({
        salonId: input.salonId,
        type: "withdrawal_request",
        amount: -input.amount,
        status: "pending",
        description: `درخواست برداشت به شبا ${input.iban.slice(-6)}`,
      })
      .returning();

    const [request] = await tx
      .insert(withdrawalRequests)
      .values({
        salonId: input.salonId,
        requestedBy: input.userId,
        walletTransactionId: transaction.id,
        amount: input.amount,
        iban: input.iban,
        accountHolder: input.accountHolder,
      })
      .returning();

    return { ok: true, id: request.id } satisfies WithdrawResult;
  });
}

/** Idempotent: an appointment produces at most one earning transaction. */
export async function recordEarning(input: {
  salonId: number;
  appointmentId: number;
  gross: number;
  description: string;
}) {
  const [existing] = await db
    .select({ id: walletTransactions.id })
    .from(walletTransactions)
    .where(
      and(
        eq(walletTransactions.appointmentId, input.appointmentId),
        eq(walletTransactions.type, "earning"),
      ),
    )
    .limit(1);
  if (existing) return existing.id;

  const { gross, fee, net } = splitEarning(input.gross);
  const [created] = await db
    .insert(walletTransactions)
    .values({
      salonId: input.salonId,
      appointmentId: input.appointmentId,
      type: "earning",
      amount: net,
      grossAmount: gross,
      platformFee: fee,
      status: "settled",
      description: input.description,
    })
    .returning({ id: walletTransactions.id });
  return created.id;
}
