"use client";

import { useState, type FormEvent } from "react";

import { toast } from "@/components/ui/toast";

export function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    try {
      const response = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const json = (await response.json()) as {
        ok?: boolean;
        error?: string;
        message?: string;
        alreadySubscribed?: boolean;
      };

      if (!response.ok || !json.ok) {
        toast({ tone: "error", title: json.error ?? "عضویت ثبت نشد" });
        return;
      }

      setEmail("");
      toast({
        tone: json.alreadySubscribed ? "info" : "success",
        title: json.message ?? "عضویت شما ثبت شد",
        description: "خبرهای زیبا تایم برای شما ارسال خواهد شد.",
      });
    } catch {
      toast({ tone: "error", title: "ارتباط با سرور برقرار نشد" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex items-center gap-2">
      <input
        type="email"
        required
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        placeholder="ایمیل شما"
        aria-label="ایمیل برای عضویت در خبرنامه"
        className="h-10 w-full rounded-full border border-white/15 bg-white/5 px-4 text-xs text-white outline-none transition-colors placeholder:text-white/40 focus:border-secondary"
      />
      <button
        type="submit"
        disabled={loading}
        className="h-10 shrink-0 rounded-full bg-primary px-5 text-xs font-medium text-white transition-colors hover:bg-primary-hover disabled:opacity-60"
      >
        {loading ? "..." : "عضویت"}
      </button>
    </form>
  );
}
