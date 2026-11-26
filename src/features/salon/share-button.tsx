"use client";

import { Share2 } from "lucide-react";

import { toast } from "@/components/ui/toast";

export function ShareButton({ title, slug }: { title: string; slug: string }) {
  const handleShare = async () => {
    const url = `${window.location.origin}/${slug}`;
    const shareData = { title, text: `${title} در زیبا تایم`, url };

    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share(shareData);
        return;
      } catch {
        // user dismissed the share sheet — fall back to copying
      }
    }

    try {
      await navigator.clipboard.writeText(url);
      toast({ tone: "success", title: "لینک صفحه کپی شد", description: url });
    } catch {
      toast({ tone: "error", title: "کپی لینک ممکن نشد", description: url });
    }
  };

  return (
    <button
      type="button"
      onClick={handleShare}
      className="inline-flex h-11 items-center gap-2 rounded-full border border-line bg-white px-5 text-[13px] font-medium text-ink transition-colors hover:border-primary hover:text-primary"
    >
      <Share2 className="size-4" aria-hidden />
      اشتراک‌گذاری
    </button>
  );
}
