"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AmountField, CategoryGrid, FormError } from "@/components/shared";
import { FAMILY_EXPENSE, FAMILY_INCOME } from "@/lib/categories";
import { tenge } from "@/lib/format";
import { useStore } from "@/lib/store";
import type { Member, TxType } from "@/lib/types";
import { cn } from "@/lib/utils";

export function TransactionDialog({
  open,
  onOpenChange,
  initialType,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  initialType: TxType;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        {/* key сбрасывает форму при каждом открытии */}
        {open && <TransactionForm key={initialType} initialType={initialType} onDone={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  );
}

function TransactionForm({ initialType, onDone }: { initialType: TxType; onDone: () => void }) {
  const { addFamilyTransaction } = useStore();
  const [type, setType] = useState<TxType>(initialType);
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState(initialType === "income" ? "Зарплата" : "Продукты");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);

  const switchType = (t: TxType) => {
    setType(t);
    setCategory(t === "income" ? "Зарплата" : "Продукты");
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const r = addFamilyTransaction(type, Number(amount), category, description.trim());
    if (r.ok) onDone();
    else setError(r.error);
  };

  return (
    <form onSubmit={submit} className="grid grid-cols-1 gap-4">
      <DialogHeader>
        <DialogTitle>Новая операция</DialogTitle>
        <DialogDescription>Добавится в бюджет семьи за этот месяц</DialogDescription>
      </DialogHeader>
      <div className="grid grid-cols-2 gap-1 rounded-xl bg-neutral-100 p-1">
        {(["expense", "income"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => switchType(t)}
            className={cn(
              "h-9 rounded-lg text-sm font-medium transition",
              type === t ? "bg-white shadow-sm" : "text-neutral-500",
            )}
          >
            {t === "expense" ? "Расход" : "Доход"}
          </button>
        ))}
      </div>
      <AmountField id="tx-amount" label="Сумма" value={amount} onChange={(v) => { setAmount(v); setError(null); }} big autoFocus />
      <div className="grid grid-cols-1 gap-1.5">
        <Label>Категория</Label>
        <CategoryGrid categories={type === "income" ? FAMILY_INCOME : FAMILY_EXPENSE} value={category} onChange={setCategory} />
      </div>
      <div className="grid grid-cols-1 gap-1.5">
        <Label htmlFor="tx-desc">Комментарий</Label>
        <Input id="tx-desc" className="h-11" placeholder="Необязательно" value={description} onChange={(e) => setDescription(e.target.value)} />
      </div>
      <FormError message={error} />
      <Button type="submit" className="h-12 text-base">
        Добавить
      </Button>
    </form>
  );
}

const QUICK_AMOUNTS = [500, 1000, 2000, 5000];

export function TransferDialog({ child, onOpenChange }: { child: Member | null; onOpenChange: (o: boolean) => void }) {
  return (
    <Dialog open={child !== null} onOpenChange={onOpenChange}>
      <DialogContent>{child && <TransferForm key={child.id} child={child} onDone={() => onOpenChange(false)} />}</DialogContent>
    </Dialog>
  );
}

function TransferForm({ child, onDone }: { child: Member; onDone: () => void }) {
  const { transferToChild } = useStore();
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const r = transferToChild(child.id, Number(amount), note.trim());
    if (r.ok) onDone();
    else setError(r.error);
  };

  return (
    <form onSubmit={submit} className="grid grid-cols-1 gap-4">
      <DialogHeader>
        <DialogTitle>
          {child.avatar} Перевести: {child.name}
        </DialogTitle>
        <DialogDescription>Сейчас в кошельке {tenge(child.balance)}</DialogDescription>
      </DialogHeader>
      <AmountField id="tr-amount" label="Сумма" value={amount} onChange={(v) => { setAmount(v); setError(null); }} big autoFocus />
      <div className="flex flex-wrap gap-2">
        {QUICK_AMOUNTS.map((a) => (
          <Button key={a} type="button" variant="outline" size="sm" className="h-9 px-3" onClick={() => { setAmount(String(a)); setError(null); }}>
            {tenge(a)}
          </Button>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-1.5">
        <Label htmlFor="tr-note">За что</Label>
        <Input id="tr-note" className="h-11" placeholder="Например: на школьный обед" value={note} onChange={(e) => setNote(e.target.value)} />
      </div>
      <FormError message={error} />
      <Button type="submit" className="h-12 text-base">
        Перевести
      </Button>
    </form>
  );
}
