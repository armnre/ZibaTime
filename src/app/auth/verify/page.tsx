import type { Metadata } from "next";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "تأیید کد ورود",
  robots: { index: false, follow: false },
};

/** The OTP verification step lives inside the login flow; keep the URL working. */
export default async function VerifyPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; phone?: string }>;
}) {
  const params = await searchParams;
  const query = new URLSearchParams();
  if (params.next) query.set("next", params.next);
  if (params.phone) query.set("phone", params.phone);
  redirect(`/auth/login${query.toString() ? `?${query.toString()}` : ""}`);
}
