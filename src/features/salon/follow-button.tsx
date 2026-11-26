"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { BellRing, UserPlus } from "lucide-react";

import { toast } from "@/components/ui/toast";
import { useSession } from "@/features/auth/session-store";
import { cn } from "@/lib/utils";

export function FollowButton({ salonId, salonName }: { salonId: number; salonName: string }) {
  const user = useSession((state) => state.user);
  const router = useRouter();
  const pathname = usePathname();
  const [following, setFollowing] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!user) return;
    void fetch("/api/follows", { cache: "no-store" })
      .then((response) => response.json())
      .then((json: { salonIds?: number[] }) => setFollowing((json.salonIds ?? []).includes(salonId)))
      .catch(() => undefined);
  }, [salonId, user]);

  const toggle = async () => {
    if (!user) {
      toast({ tone: "info", title: "برای دنبال‌کردن سالن وارد شوید" });
      router.push(`/auth/login?next=${encodeURIComponent(pathname || "/")}`);
      return;
    }
    setLoading(true);
    const next = !following;
    setFollowing(next);
    try {
      const response = await fetch("/api/follows", {
        method: next ? "POST" : "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ salonId }),
      });
      if (!response.ok) throw new Error("failed");
      toast({
        tone: next ? "success" : "info",
        title: next ? `${salonName} را دنبال می‌کنید` : `دنبال‌کردن ${salonName} لغو شد`,
        description: next ? "استوری‌ها و تخفیف‌های جدید این سالن را زودتر می‌بینید." : undefined,
      });
    } catch {
      setFollowing(!next);
      toast({ tone: "error", title: "ثبت درخواست ناموفق بود" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      type="button"
      onClick={() => void toggle()}
      disabled={loading}
      aria-pressed={following}
      className={cn(
        "inline-flex h-11 items-center gap-2 rounded-full border px-5 text-[13px] font-medium transition-colors disabled:opacity-60",
        following ? "border-primary bg-secondary-soft text-primary" : "border-line bg-white text-ink hover:border-primary hover:text-primary",
      )}
    >
      {following ? <BellRing className="size-4" aria-hidden /> : <UserPlus className="size-4" aria-hidden />}
      {following ? "دنبال می‌کنید" : "دنبال کردن"}
    </button>
  );
}
