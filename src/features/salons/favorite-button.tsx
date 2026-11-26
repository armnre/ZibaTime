"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Heart } from "lucide-react";

import { toast } from "@/components/ui/toast";
import { useSession } from "@/features/auth/session-store";
import { cn } from "@/lib/utils";

export function FavoriteButton({
  salonId,
  salonName,
  className,
}: {
  salonId: number;
  salonName: string;
  className?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const user = useSession((state) => state.user);
  const favorites = useSession((state) => state.favorites);
  const toggleLocal = useSession((state) => state.toggleFavoriteLocal);
  const [pending, setPending] = useState(false);

  const active = favorites.includes(salonId);

  const handleClick = async (event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();

    if (!user) {
      toast({
        tone: "info",
        title: "برای ذخیره سالن وارد شوید",
        description: "با شماره موبایل و کد پیامکی وارد شوید.",
      });
      router.push(`/auth/login?next=${encodeURIComponent(pathname || "/")}`);
      return;
    }

    setPending(true);
    const next = !active;
    toggleLocal(salonId, next);

    try {
      const response = await fetch("/api/favorites", {
        method: next ? "POST" : "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ salonId }),
      });
      if (!response.ok) throw new Error("failed");
      toast({
        tone: next ? "success" : "info",
        title: next
          ? `${salonName} به علاقه‌مندی‌ها اضافه شد`
          : `${salonName} از علاقه‌مندی‌ها حذف شد`,
      });
    } catch {
      toggleLocal(salonId, !next);
      toast({ tone: "error", title: "ثبت علاقه‌مندی ناموفق بود" });
    } finally {
      setPending(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={pending}
      aria-pressed={active}
      aria-label={`${active ? "حذف" : "افزودن"} ${salonName} ${active ? "از" : "به"} علاقه‌مندی‌ها`}
      className={cn(
        "flex size-8 items-center justify-center rounded-full bg-white/90 text-primary shadow-sm backdrop-blur transition-colors hover:bg-white disabled:opacity-60",
        className,
      )}
    >
      <Heart className={cn("size-4", active && "fill-primary")} aria-hidden />
    </button>
  );
}
