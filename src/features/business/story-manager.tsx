"use client";

import { useMemo, useState, type FormEvent } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ImagePlus, Trash2, Upload } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { cn, relativeTimeFa, remainingTimeFa, STORY_CATEGORY_LABELS } from "@/lib/utils";

export type StoryRow = {
  id: number;
  mediaUrl: string;
  caption: string | null;
  category: string;
  viewCount: number;
  createdAt: string;
  expiresAt: string;
};

const LIBRARY = [
  "/images/stories/promo.jpg",
  "/images/stories/mahoor-story.jpg",
  "/images/stories/avin-story.jpg",
  "/images/stories/rose-story.jpg",
  "/images/stories/nilo-story.jpg",
  "/images/stories/derma-story.jpg",
  "/images/stories/spa-story.jpg",
];

export function StoryManager({ initial, galleryImages }: { initial: StoryRow[]; galleryImages: string[] }) {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [mediaUrl, setMediaUrl] = useState(LIBRARY[0]);
  const [caption, setCaption] = useState("");
  const [category, setCategory] = useState<"discount" | "new_service" | "portfolio" | "announcement">("discount");
  const [lifetime, setLifetime] = useState("24");
  const [ctaLabel, setCtaLabel] = useState("رزرو نوبت");
  const [loading, setLoading] = useState(false);

  const previewUrl = useMemo(() => (file ? URL.createObjectURL(file) : mediaUrl), [file, mediaUrl]);
  const now = Date.now();
  const active = initial.filter((story) => new Date(story.expiresAt).getTime() > now);
  const expired = initial.filter((story) => new Date(story.expiresAt).getTime() <= now);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setLoading(true);
    try {
      let response: Response;
      if (file) {
        const form = new FormData();
        form.set("file", file);
        form.set("caption", caption);
        form.set("category", category);
        form.set("lifetimeHours", lifetime);
        form.set("ctaLabel", ctaLabel);
        response = await fetch("/api/business/stories", { method: "POST", body: form });
      } else {
        response = await fetch("/api/business/stories", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ mediaUrl, caption, category, lifetimeHours: Number(lifetime), ctaLabel }),
        });
      }
      const json = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !json.ok) {
        toast({ tone: "error", title: json.error ?? "انتشار استوری ناموفق بود" });
        return;
      }
      toast({ tone: "success", title: "استوری منتشر شد", description: `تا ${lifetime} ساعت آینده نمایش داده می‌شود.` });
      setCaption("");
      setFile(null);
      router.refresh();
    } finally {
      setLoading(false);
    }
  };

  const expire = async (id: number) => {
    const response = await fetch(`/api/business/stories?id=${id}`, { method: "DELETE" });
    if (response.ok) {
      toast({ tone: "info", title: "استوری حذف شد" });
      router.refresh();
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={submit} className="grid gap-4 rounded-2xl border border-secondary bg-cream p-4 md:grid-cols-[200px_1fr]">
        <div>
          <div className="relative aspect-[9/16] w-full overflow-hidden rounded-2xl bg-white">
            {previewUrl ? <Image src={previewUrl} alt="پیش‌نمایش استوری" fill sizes="200px" className="object-cover" unoptimized={Boolean(file)} /> : null}
            <span className="absolute inset-x-2 top-2 h-1 rounded-full bg-white/70" />
            {caption ? <p className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-3 text-[11px] text-white">{caption}</p> : null}
          </div>
          <p className="mt-1 text-center text-[10px] text-muted">پیش‌نمایش</p>
        </div>

        <div className="space-y-3 text-[12px]">
          <div>
            <span className="mb-1 block text-muted">آپلود تصویر (حداکثر ۶ مگابایت — به WebP تبدیل می‌شود)</span>
            <label className="flex h-11 cursor-pointer items-center gap-2 rounded-xl border border-dashed border-primary/50 bg-white px-3 text-primary">
              <Upload className="size-4" aria-hidden />
              {file ? file.name : "انتخاب فایل از دستگاه"}
              <input type="file" accept="image/*" className="sr-only" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
            </label>
          </div>

          <div>
            <span className="mb-1 block text-muted">یا انتخاب از گالری سالن / کتابخانه (تصاویر تأییدشده)</span>
            <div className="flex flex-wrap gap-2">
              {[...new Set([...galleryImages, ...LIBRARY])].map((image) => (
                <button key={image} type="button" onClick={() => { setMediaUrl(image); setFile(null); }} className={cn("relative size-14 overflow-hidden rounded-xl border-2", !file && mediaUrl === image ? "border-primary" : "border-transparent")} aria-label="انتخاب تصویر">
                  <Image src={image} alt="" fill sizes="56px" className="object-cover" />
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label>
              <span className="mb-1 block text-muted">دسته</span>
              <select value={category} onChange={(e) => setCategory(e.target.value as typeof category)} className="h-10 w-full rounded-xl border border-line bg-white px-3 outline-none focus:border-primary">
                {Object.entries(STORY_CATEGORY_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>{label}</option>
                ))}
              </select>
            </label>
            <label>
              <span className="mb-1 block text-muted">مدت نمایش</span>
              <select value={lifetime} onChange={(e) => setLifetime(e.target.value)} className="h-10 w-full rounded-xl border border-line bg-white px-3 outline-none focus:border-primary">
                <option value="6">۶ ساعت</option>
                <option value="12">۱۲ ساعت</option>
                <option value="24">۲۴ ساعت (پیش‌فرض)</option>
                <option value="48">۴۸ ساعت</option>
                <option value="72">۷۲ ساعت</option>
              </select>
            </label>
          </div>
          <label className="block">
            <span className="mb-1 block text-muted">کپشن</span>
            <input value={caption} onChange={(e) => setCaption(e.target.value.slice(0, 240))} placeholder="مثلاً: ۲۰٪ تخفیف کراتین فقط این هفته" className="h-10 w-full rounded-xl border border-line bg-white px-3 outline-none focus:border-primary" />
          </label>
          <label className="block">
            <span className="mb-1 block text-muted">متن دکمه</span>
            <input value={ctaLabel} onChange={(e) => setCtaLabel(e.target.value.slice(0, 60))} className="h-10 w-full rounded-xl border border-line bg-white px-3 outline-none focus:border-primary" />
          </label>
          <Button type="submit" loading={loading} icon={<ImagePlus className="size-4" aria-hidden />}>انتشار استوری</Button>
        </div>
      </form>

      <section>
        <h3 className="mb-2 text-[13px] font-bold text-ink">استوری‌های فعال ({active.length})</h3>
        {active.length === 0 ? <p className="rounded-2xl bg-cream p-4 text-center text-[12px] text-muted">استوری فعالی ندارید.</p> : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {active.map((story) => (
              <li key={story.id} className="overflow-hidden rounded-2xl border border-line">
                <div className="relative aspect-[9/12]">
                  <Image src={story.mediaUrl} alt={story.caption ?? ""} fill sizes="200px" className="object-cover" />
                  <Badge tone="primary" className="absolute right-2 top-2">{STORY_CATEGORY_LABELS[story.category]}</Badge>
                </div>
                <div className="p-2 text-[11px]">
                  <p className="line-clamp-2 text-ink">{story.caption ?? "بدون کپشن"}</p>
                  <p className="mt-1 text-muted">{remainingTimeFa(new Date(story.expiresAt))}</p>
                  <button type="button" onClick={() => void expire(story.id)} className="mt-1 inline-flex items-center gap-1 text-danger hover:underline"><Trash2 className="size-3" aria-hidden />حذف</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {expired.length > 0 ? (
        <section>
          <h3 className="mb-2 text-[13px] font-bold text-muted">منقضی‌شده ({expired.length})</h3>
          <ul className="flex flex-wrap gap-2">
            {expired.slice(0, 12).map((story) => (
              <li key={story.id} className="relative size-16 overflow-hidden rounded-xl opacity-50" title={relativeTimeFa(new Date(story.createdAt))}>
                <Image src={story.mediaUrl} alt="" fill sizes="64px" className="object-cover" />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
