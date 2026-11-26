"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Pencil, Plus, Power } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { cn, toFa, WEEK_DAYS_FA } from "@/lib/utils";

type Hour = { day: string; open: string | null; close: string | null; closed: boolean };

export type StaffRow = {
  id: number;
  name: string;
  specialty: string;
  bio: string | null;
  avatarUrl: string | null;
  experienceYears: number;
  rating: number;
  workingHours: Hour[];
  isActive: boolean;
};

const AVATARS = ["/images/staff/staff-1.jpg", "/images/staff/staff-2.jpg", "/images/staff/staff-3.jpg", "/images/staff/staff-4.jpg", "/images/staff/staff-5.jpg", "/images/staff/staff-6.jpg"];

const defaultHours = (): Hour[] =>
  WEEK_DAYS_FA.map((day) => ({ day, open: day === "جمعه" ? null : "10:00", close: day === "جمعه" ? null : "20:00", closed: day === "جمعه" }));

const EMPTY = { id: undefined as number | undefined, name: "", specialty: "", bio: "", avatarUrl: AVATARS[0], experienceYears: "3", workingHours: defaultHours() };

export function StaffManager({ initial }: { initial: StaffRow[] }) {
  const router = useRouter();
  const [form, setForm] = useState(EMPTY);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const edit = (member: StaffRow) => {
    setForm({
      id: member.id,
      name: member.name,
      specialty: member.specialty,
      bio: member.bio ?? "",
      avatarUrl: member.avatarUrl ?? AVATARS[0],
      experienceYears: String(member.experienceYears),
      workingHours: member.workingHours?.length ? member.workingHours : defaultHours(),
    });
    setOpen(true);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setLoading(true);
    try {
      const response = await fetch("/api/business/staff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, experienceYears: Number(form.experienceYears) }),
      });
      const json = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !json.ok) {
        toast({ tone: "error", title: json.error ?? "ذخیره متخصص ناموفق بود" });
        return;
      }
      toast({ tone: "success", title: form.id ? "متخصص ویرایش شد" : "متخصص جدید اضافه شد" });
      setOpen(false);
      setForm(EMPTY);
      router.refresh();
    } finally {
      setLoading(false);
    }
  };

  const toggle = async (member: StaffRow) => {
    const response = await fetch("/api/business/staff", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: member.id, isActive: !member.isActive }),
    });
    if (response.ok) router.refresh();
  };

  const setHour = (index: number, patch: Partial<Hour>) => {
    const hours = form.workingHours.map((hour, i) => (i === index ? { ...hour, ...patch } : hour));
    setForm({ ...form, workingHours: hours });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-[12px] text-muted">{toFa(initial.length)} متخصص</p>
        <Button size="sm" onClick={() => { setForm(EMPTY); setOpen(true); }} icon={<Plus className="size-4" aria-hidden />}>متخصص جدید</Button>
      </div>

      {open ? (
        <form onSubmit={submit} className="space-y-3 rounded-2xl border border-secondary bg-cream p-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="text-[12px]"><span className="mb-1 block text-muted">نام</span><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="h-10 w-full rounded-xl border border-line bg-white px-3 outline-none focus:border-primary" /></label>
            <label className="text-[12px]"><span className="mb-1 block text-muted">تخصص</span><input required value={form.specialty} onChange={(e) => setForm({ ...form, specialty: e.target.value })} className="h-10 w-full rounded-xl border border-line bg-white px-3 outline-none focus:border-primary" /></label>
            <label className="text-[12px]"><span className="mb-1 block text-muted">سال تجربه</span><input type="number" min={0} max={60} value={form.experienceYears} onChange={(e) => setForm({ ...form, experienceYears: e.target.value })} dir="ltr" className="h-10 w-full rounded-xl border border-line bg-white px-3 text-left outline-none focus:border-primary" /></label>
          </div>
          <label className="block text-[12px]"><span className="mb-1 block text-muted">معرفی کوتاه</span><input value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} className="h-10 w-full rounded-xl border border-line bg-white px-3 outline-none focus:border-primary" /></label>

          <div className="text-[12px]">
            <span className="mb-1 block text-muted">تصویر پروفایل (مطابق قانون محتوای تصویری)</span>
            <div className="flex flex-wrap gap-2">
              {AVATARS.map((avatar) => (
                <button key={avatar} type="button" onClick={() => setForm({ ...form, avatarUrl: avatar })} className={cn("relative size-12 overflow-hidden rounded-full border-2", form.avatarUrl === avatar ? "border-primary" : "border-transparent")} aria-label="انتخاب تصویر">
                  <Image src={avatar} alt="" fill sizes="48px" className="object-cover" />
                </button>
              ))}
            </div>
          </div>

          <div className="text-[12px]">
            <span className="mb-1 block text-muted">ساعات کاری متخصص</span>
            <ul className="grid gap-1.5 sm:grid-cols-2">
              {form.workingHours.map((hour, index) => (
                <li key={hour.day} className="flex items-center gap-2 rounded-xl bg-white px-3 py-1.5">
                  <span className="w-14">{hour.day}</span>
                  <input type="checkbox" checked={!hour.closed} onChange={(e) => setHour(index, { closed: !e.target.checked, open: e.target.checked ? hour.open ?? "10:00" : null, close: e.target.checked ? hour.close ?? "20:00" : null })} aria-label={`فعال بودن ${hour.day}`} />
                  <input type="time" disabled={hour.closed} value={hour.open ?? ""} onChange={(e) => setHour(index, { open: e.target.value })} className="h-8 rounded-lg border border-line px-2 disabled:opacity-40" dir="ltr" />
                  <span>تا</span>
                  <input type="time" disabled={hour.closed} value={hour.close ?? ""} onChange={(e) => setHour(index, { close: e.target.value })} className="h-8 rounded-lg border border-line px-2 disabled:opacity-40" dir="ltr" />
                </li>
              ))}
            </ul>
          </div>

          <div className="flex items-center gap-2">
            <Button type="submit" size="sm" loading={loading}>{form.id ? "ذخیره تغییرات" : "افزودن متخصص"}</Button>
            <Button type="button" size="sm" variant="soft" onClick={() => setOpen(false)}>انصراف</Button>
          </div>
        </form>
      ) : null}

      <ul className="grid gap-3 sm:grid-cols-2">
        {initial.map((member) => (
          <li key={member.id} className={cn("flex items-center gap-3 rounded-2xl border border-line p-3", !member.isActive && "opacity-60")}>
            <span className="relative size-14 shrink-0 overflow-hidden rounded-full border-2 border-secondary">
              <Image src={member.avatarUrl ?? AVATARS[0]} alt={member.name} fill sizes="56px" className="object-cover" />
            </span>
            <div className="flex-1">
              <p className="text-[13px] font-medium text-ink">{member.name}</p>
              <p className="text-[11px] text-muted">{member.specialty} · {toFa(member.experienceYears)} سال · امتیاز {toFa(member.rating.toFixed(1))}</p>
              <Badge tone={member.isActive ? "success" : "neutral"} className="mt-1">{member.isActive ? "فعال" : "غیرفعال"}</Badge>
            </div>
            <div className="flex flex-col gap-1">
              <button type="button" onClick={() => edit(member)} className="flex size-8 items-center justify-center rounded-full border border-line text-muted hover:border-primary hover:text-primary" aria-label="ویرایش"><Pencil className="size-3.5" /></button>
              <button type="button" onClick={() => void toggle(member)} className="flex size-8 items-center justify-center rounded-full border border-line text-muted hover:border-primary hover:text-primary" aria-label="تغییر وضعیت"><Power className="size-3.5" /></button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
