"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { MapPin, Scissors, Search } from "lucide-react";

export function HeroSearch({
  cities,
  serviceSuggestions,
  defaultQuery = "",
  defaultCity = "",
}: {
  cities: { city: string; count: number }[];
  serviceSuggestions: string[];
  defaultQuery?: string;
  defaultCity?: string;
}) {
  const router = useRouter();
  const [city, setCity] = useState(defaultCity);
  const [query, setQuery] = useState(defaultQuery);
  const [loading, setLoading] = useState(false);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (city) params.set("city", city);
    const suffix = params.toString() ? `?${params.toString()}` : "";
    router.push(`/${suffix}#popular-salons`);
    window.setTimeout(() => setLoading(false), 600);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex w-full max-w-2xl flex-col gap-2 rounded-3xl bg-white/95 p-2 shadow-[0_20px_45px_-28px_rgba(152,77,110,0.75)] backdrop-blur sm:flex-row sm:items-center sm:rounded-full"
      role="search"
    >
      <label className="flex h-12 flex-1 items-center gap-2 rounded-full px-4 text-sm">
        <MapPin className="size-4 shrink-0 text-primary" aria-hidden />
        <span className="sr-only">شهر و منطقه</span>
        <select
          value={city}
          onChange={(event) => setCity(event.target.value)}
          className="h-full w-full cursor-pointer bg-transparent text-sm text-ink outline-none"
        >
          <option value="">شهر و منطقه</option>
          {cities.map((item) => (
            <option key={item.city} value={item.city}>
              {item.city}
            </option>
          ))}
        </select>
      </label>

      <span className="hidden h-7 w-px bg-line sm:block" />

      <label className="flex h-12 flex-1 items-center gap-2 rounded-full px-4 text-sm">
        <Scissors className="size-4 shrink-0 text-primary" aria-hidden />
        <span className="sr-only">چه خدمتی می‌خوای؟</span>
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          list="bt-service-suggestions"
          placeholder="چه خدمتی می‌خوای؟"
          className="h-full w-full bg-transparent text-sm text-ink outline-none placeholder:text-muted"
        />
        <datalist id="bt-service-suggestions">
          {serviceSuggestions.map((suggestion) => (
            <option key={suggestion} value={suggestion} />
          ))}
        </datalist>
      </label>

      <button
        type="submit"
        disabled={loading}
        className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-primary px-8 text-sm font-medium text-white transition-colors hover:bg-primary-hover disabled:opacity-70"
      >
        <Search className="size-4" aria-hidden />
        {loading ? "در حال جست‌وجو..." : "جستجو"}
      </button>
    </form>
  );
}
