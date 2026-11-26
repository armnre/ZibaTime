"use client";

import { useId, useState, type InputHTMLAttributes, type ReactNode } from "react";
import { ChevronDown, Search } from "lucide-react";

import { cn } from "@/lib/utils";

export function SearchInput({
  icon,
  className,
  wrapperClassName,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { icon?: ReactNode; wrapperClassName?: string }) {
  return (
    <div
      className={cn(
        "flex h-12 items-center gap-2 rounded-full border border-line bg-white px-4 transition-colors focus-within:border-primary",
        wrapperClassName,
      )}
    >
      <span className="text-primary/70">{icon ?? <Search className="size-4" aria-hidden />}</span>
      <input
        className={cn(
          "h-full w-full bg-transparent text-sm text-ink outline-none placeholder:text-muted/80",
          className,
        )}
        {...props}
      />
    </div>
  );
}

export function SelectBox({
  label,
  options,
  value,
  onChange,
  icon,
  className,
  name,
}: {
  label: string;
  options: { value: string; label: string }[];
  value?: string;
  onChange?: (value: string) => void;
  icon?: ReactNode;
  className?: string;
  name?: string;
}) {
  const id = useId();
  return (
    <div className={cn("relative", className)}>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <span className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-primary/70">
        {icon}
      </span>
      <select
        id={id}
        name={name}
        value={value}
        onChange={(event) => onChange?.(event.target.value)}
        className={cn(
          "h-12 w-full appearance-none rounded-full border border-line bg-white text-sm text-ink outline-none transition-colors focus:border-primary",
          icon ? "pr-11 pl-9" : "px-4",
        )}
      >
        <option value="">{label}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDown
        className="pointer-events-none absolute inset-y-0 left-3 my-auto size-4 text-muted"
        aria-hidden
      />
    </div>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
  id: idProp,
}: {
  checked?: boolean;
  onChange?: (checked: boolean) => void;
  label?: string;
  id?: string;
}) {
  const reactId = useId();
  const id = idProp ?? reactId;
  const [internal, setInternal] = useState(false);
  const isOn = checked ?? internal;

  return (
    <label htmlFor={id} className="inline-flex cursor-pointer items-center gap-2">
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={isOn}
        aria-label={label ?? "تغییر وضعیت"}
        onClick={() => {
          const next = !isOn;
          if (checked === undefined) setInternal(next);
          onChange?.(next);
        }}
        className={cn(
          "relative h-6 w-11 rounded-full transition-colors duration-200",
          isOn ? "bg-primary" : "bg-secondary",
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 size-5 rounded-full bg-white shadow transition-all duration-200",
            isOn ? "right-0.5" : "right-[22px]",
          )}
        />
      </button>
      {label ? <span className="text-sm text-ink">{label}</span> : null}
    </label>
  );
}
