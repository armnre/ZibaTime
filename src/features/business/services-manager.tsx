"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Plus, Power } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { cn, formatDuration, formatToman } from "@/lib/utils";

export type ServiceRow = {
  id: number;
  name: string;
  description: string | null;
  categoryId: number | null;
  price: number;
  durationMinutes: number;
  isActive: boolean;
};

const EMPTY = { id: undefined as number | undefined, name: "", description: "", categoryId: "", price: "", durationMinutes: "60" };

export function ServicesManager({
  initial,
  categories,
}: {
  initial: ServiceRow[];
  categories: { id: number; name: string }[];
}) {
  const router = useRouter();
  const [form, setForm] = useState(EMPTY);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const edit = (service: ServiceRow) => {
    setForm({
      id: service.id,
      name: service.name,
      description: service.description ?? "",
      categoryId: service.categoryId ? String(service.categoryId) : "",
      price: String(service.price),
      durationMinutes: String(service.durationMinutes),
    });
    setOpen(true);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setLoading(true);
    try {
      const response = await fetch("/api/business/services", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: form.id,
          name: form.name,
          description: form.description,
          categoryId: form.categoryId ? Number(form.categoryId) : null,
          price: Number(form.price),
          durationMinutes: Number(form.durationMinutes),
        }),
      });
      const json = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !json.ok) {
        toast({ tone: "error", title: json.error ?? "ذخیره خدمت ناموفق بود" });
        return;
      }
      toast({ tone: "success", title: form.id ? "خدمت ویرایش شد" : "خدمت جدید اضافه شد" });
      setForm(EMPTY);
      setOpen(false);
      router.refresh();
    } finally {
      setLoading(false);
    }
  };

  const toggle = async (service: ServiceRow) => {
    const response = await fetch("/api/business/services", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: service.id, isActive: !service.isActive }),
    });
    if (response.ok) {
      toast({ tone: "info", title: service.isActive ? "خدمت غیرفعال شد" : "خدمت فعال شد" });
      router.refresh();
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-[12px] text-muted">{initial.length} خدمت ثبت شده</p>
        <Button size="sm" onClick={() => { setForm(EMPTY); setOpen(true); }} icon={<Plus className="size-4" aria-hidden />}>
          خدمت جدید
        </Button>
      </div>

      {open ? (
        <form onSubmit={submit} className="grid gap-3 rounded-2xl border border-secondary bg-cream p-4 sm:grid-cols-2">
          <label className="text-[12px]">
            <span className="mb-1 block text-muted">نام خدمت</span>
            <input required minLength={2} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="h-10 w-full rounded-xl border border-line bg-white px-3 outline-none focus:border-primary" />
          </label>
          <label className="text-[12px]">
            <span className="mb-1 block text-muted">دسته‌بندی</span>
            <select value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })} className="h-10 w-full rounded-xl border border-line bg-white px-3 outline-none focus:border-primary">
              <option value="">بدون دسته</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>{category.name}</option>
              ))}
            </select>
          </label>
          <label className="text-[12px]">
            <span className="mb-1 block text-muted">قیمت (تومان)</span>
            <input required type="number" min={10000} step={1000} value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} dir="ltr" className="h-10 w-full rounded-xl border border-line bg-white px-3 text-left outline-none focus:border-primary" />
          </label>
          <label className="text-[12px]">
            <span className="mb-1 block text-muted">مدت زمان (دقیقه)</span>
            <input required type="number" min={15} max={600} step={15} value={form.durationMinutes} onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })} dir="ltr" className="h-10 w-full rounded-xl border border-line bg-white px-3 text-left outline-none focus:border-primary" />
          </label>
          <label className="text-[12px] sm:col-span-2">
            <span className="mb-1 block text-muted">توضیحات</span>
            <textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full rounded-xl border border-line bg-white p-3 outline-none focus:border-primary" />
          </label>
          <div className="flex items-center gap-2 sm:col-span-2">
            <Button type="submit" size="sm" loading={loading}>{form.id ? "ذخیره تغییرات" : "افزودن خدمت"}</Button>
            <Button type="button" size="sm" variant="soft" onClick={() => setOpen(false)}>انصراف</Button>
          </div>
        </form>
      ) : null}

      <ul className="divide-y divide-line/70 overflow-hidden rounded-2xl border border-line">
        {initial.map((service) => (
          <li key={service.id} className={cn("flex flex-wrap items-center justify-between gap-3 p-4", !service.isActive && "opacity-60")}>
            <div>
              <p className="text-[13px] font-medium text-ink">{service.name}</p>
              <p className="text-[11px] text-muted">
                {categories.find((c) => c.id === service.categoryId)?.name ?? "بدون دسته"} · {formatDuration(service.durationMinutes)} · <span className="text-primary">{formatToman(service.price)}</span>
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Badge tone={service.isActive ? "success" : "neutral"}>{service.isActive ? "فعال" : "غیرفعال"}</Badge>
              <button type="button" onClick={() => edit(service)} className="flex size-8 items-center justify-center rounded-full border border-line text-muted hover:border-primary hover:text-primary" aria-label="ویرایش"><Pencil className="size-3.5" /></button>
              <button type="button" onClick={() => void toggle(service)} className="flex size-8 items-center justify-center rounded-full border border-line text-muted hover:border-primary hover:text-primary" aria-label={service.isActive ? "غیرفعال‌سازی" : "فعال‌سازی"}><Power className="size-3.5" /></button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
