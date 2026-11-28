"use client";

import { useState, type ReactNode } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { categoryOf, type Category } from "@/lib/categories";
import { shortDate, tenge } from "@/lib/format";
import type { Transaction } from "@/lib/types";
import { cn } from "@/lib/utils";

export function ProgressBar({ value, max, className, tone = "bg-emerald-500" }: { value: number; max: number; className?: string; tone?: string }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div
      className={cn("h-3 w-full overflow-hidden rounded-full bg-neutral-100", className)}
      role="progressbar"
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div className={cn("h-full rounded-full transition-all duration-500", tone)} style={{ width: `${pct}%` }} />
    </div>
  );
}

export function AmountField({
  id,
  label,
  value,
  onChange,
  big,
  autoFocus,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  big?: boolean;
  autoFocus?: boolean;
}) {
  return (
    <div className="grid grid-cols-1 gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <Input
          id={id}
          inputMode="numeric"
          autoFocus={autoFocus}
          placeholder="0"
          value={value}
          onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 9))}
          className={cn("pr-9", big ? "h-14 text-2xl font-semibold" : "h-11 text-base")}
        />
        <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-neutral-400">₸</span>
      </div>
    </div>
  );
}

export function CategoryGrid({
  categories,
  value,
  onChange,
  large,
}: {
  categories: Category[];
  value: string;
  onChange: (name: string) => void;
  large?: boolean;
}) {
  return (
    <div className={cn("grid grid-cols-1 gap-2", large ? "grid-cols-3" : "grid-cols-4")}>
      {categories.map((c) => {
        const Icon = c.icon;
        const active = c.name === value;
        return (
          <button
            key={c.name}
            type="button"
            onClick={() => onChange(c.name)}
            aria-pressed={active}
            className={cn(
              "flex flex-col items-center gap-1.5 rounded-xl border-2 p-2 text-xs font-medium transition",
              active ? "border-neutral-900 bg-neutral-50" : "border-transparent hover:bg-neutral-50",
              large && "py-3 text-sm",
            )}
          >
            <span className={cn("grid place-items-center rounded-xl", c.tone, large ? "size-14" : "size-10")}>
              <Icon className={large ? "size-7" : "size-5"} />
            </span>
            <span className="leading-tight">{c.name}</span>
          </button>
        );
      })}
    </div>
  );
}

export function TransactionRow({ tx, showSign = true }: { tx: Transaction; showSign?: boolean }) {
  const cat = categoryOf(tx.category);
  const Icon = cat.icon;
  const income = tx.type === "income";
  return (
    <li className="flex items-center gap-3 py-2.5">
      <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl", cat.tone)}>
        <Icon className="size-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{tx.description}</p>
        <p className="text-xs text-neutral-500">
          {tx.category} · {shortDate(tx.createdAt)}
        </p>
      </div>
      <span className={cn("shrink-0 text-sm font-semibold tabular-nums", income ? "text-emerald-700" : "text-neutral-900")}>
        {showSign ? (income ? "+" : "−") : ""}
        {tenge(tx.amount)}
      </span>
    </li>
  );
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-2 flex items-center justify-between">
      <h2 className="text-base font-semibold">{children}</h2>
      {action}
    </div>
  );
}

export function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return <p className="text-sm font-medium text-red-600">{message}</p>;
}

/** Хук для форм: хранит ошибку и сбрасывает её при изменениях */
export function useFormError() {
  const [error, setError] = useState<string | null>(null);
  return { error, setError, clear: () => setError(null) };
}

export function EmptyState({ emoji, text }: { emoji: string; text: string }) {
  return (
    <div className="rounded-2xl border border-dashed p-6 text-center text-sm text-neutral-500">
      <div className="mb-1 text-3xl">{emoji}</div>
      {text}
    </div>
  );
}
