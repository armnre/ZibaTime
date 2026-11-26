"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { cn, JALALI_MONTHS, JALALI_WEEKDAYS, toFa, toJalali } from "@/lib/utils";

function startOfJalaliMonth(reference: Date) {
  const { jd } = toJalali(reference);
  const start = new Date(reference);
  start.setHours(12, 0, 0, 0);
  start.setDate(start.getDate() - (jd - 1));
  return start;
}

function buildMonth(reference: Date) {
  const start = startOfJalaliMonth(reference);
  const { jy, jm } = toJalali(start);
  const days: Date[] = [];
  const cursor = new Date(start);
  while (toJalali(cursor).jm === jm) {
    days.push(new Date(cursor));
    cursor.setDate(cursor.getDate() + 1);
  }
  // Persian week starts on Saturday
  const leadingBlanks = (start.getDay() + 1) % 7;
  return { jy, jm, days, leadingBlanks, start };
}

export function JalaliCalendar({
  value,
  onChange,
  className,
  disabledBeforeToday = true,
}: {
  value?: Date | null;
  onChange?: (date: Date) => void;
  className?: string;
  disabledBeforeToday?: boolean;
}) {
  const [reference, setReference] = useState(() => value ?? new Date());
  const [internal, setInternal] = useState<Date | null>(value ?? null);
  const selected = value ?? internal;
  const month = useMemo(() => buildMonth(reference), [reference]);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const shiftMonth = (direction: 1 | -1) => {
    const next = new Date(month.start);
    if (direction === 1) {
      next.setDate(next.getDate() + month.days.length + 1);
    } else {
      next.setDate(next.getDate() - 1);
    }
    setReference(next);
  };

  return (
    <div className={cn("w-full rounded-2xl border border-line bg-white p-4", className)}>
      <div className="mb-3 flex items-center justify-between">
        <button
          type="button"
          onClick={() => shiftMonth(-1)}
          className="flex size-8 items-center justify-center rounded-full text-muted transition-colors hover:bg-secondary-soft hover:text-primary"
          aria-label="ماه قبل"
        >
          <ChevronRight className="size-4" />
        </button>
        <p className="text-sm font-medium text-ink">
          {JALALI_MONTHS[month.jm - 1]} {toFa(month.jy)}
        </p>
        <button
          type="button"
          onClick={() => shiftMonth(1)}
          className="flex size-8 items-center justify-center rounded-full text-muted transition-colors hover:bg-secondary-soft hover:text-primary"
          aria-label="ماه بعد"
        >
          <ChevronLeft className="size-4" />
        </button>
      </div>

      <div className="mb-1 grid grid-cols-7 gap-1 text-center text-[11px] text-muted">
        {JALALI_WEEKDAYS.map((day) => (
          <span key={day}>{day}</span>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {Array.from({ length: month.leadingBlanks }).map((_, index) => (
          <span key={`blank-${index}`} />
        ))}
        {month.days.map((day) => {
          const jd = toJalali(day).jd;
          const isPast = disabledBeforeToday && day < today;
          const isSelected = selected ? day.toDateString() === selected.toDateString() : false;
          const isToday = day.toDateString() === new Date().toDateString();
          return (
            <button
              key={day.toISOString()}
              type="button"
              disabled={isPast}
              onClick={() => {
                setInternal(day);
                onChange?.(day);
              }}
              className={cn(
                "flex h-9 items-center justify-center rounded-lg text-[13px] transition-colors",
                isSelected
                  ? "bg-primary font-medium text-white"
                  : isToday
                    ? "border border-primary text-primary"
                    : "text-ink hover:bg-secondary-soft",
                isPast && "cursor-not-allowed text-line hover:bg-transparent",
              )}
            >
              {toFa(jd)}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function TimePicker({
  slots,
  value,
  onChange,
  className,
  disabledSlots = [],
}: {
  slots: string[];
  value?: string | null;
  onChange?: (slot: string) => void;
  className?: string;
  disabledSlots?: string[];
}) {
  const [internal, setInternal] = useState<string | null>(value ?? null);
  const selected = value ?? internal;

  return (
    <div className={cn("grid grid-cols-3 gap-2 sm:grid-cols-4", className)}>
      {slots.map((slot) => {
        const disabled = disabledSlots.includes(slot);
        const isSelected = selected === slot;
        return (
          <button
            key={slot}
            type="button"
            disabled={disabled}
            onClick={() => {
              setInternal(slot);
              onChange?.(slot);
            }}
            className={cn(
              "h-10 rounded-xl border text-[13px] transition-colors",
              isSelected
                ? "border-primary bg-primary text-white"
                : "border-line bg-white text-ink hover:border-primary hover:text-primary",
              disabled && "cursor-not-allowed border-dashed border-line bg-cream text-line hover:border-line hover:text-line",
            )}
          >
            {toFa(slot)}
          </button>
        );
      })}
    </div>
  );
}
