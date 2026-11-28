"use client";

import { useMemo, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, CalendarClock, Check, PiggyBank, Plus, Send, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { CategoryBars } from "@/components/charts";
import { AmountField, EmptyState, FormError, ProgressBar, SectionTitle, TransactionRow } from "@/components/shared";
import { FAMILY } from "@/lib/mock-data";
import { FREQUENCY_LABEL, WEEKDAYS_SHORT, daysUntilPayout, daysWord, isThisMonth, tenge } from "@/lib/format";
import { useStore } from "@/lib/store";
import type { Frequency, Member, TxType } from "@/lib/types";
import { cn } from "@/lib/utils";
import { TransactionDialog, TransferDialog } from "./dialogs";

function useFamilyTransactions() {
  const { transactions, members } = useStore();
  return useMemo(() => {
    const parentIds = new Set(members.filter((m) => m.role === "parent").map((m) => m.id));
    return transactions.filter((t) => parentIds.has(t.userId));
  }, [transactions, members]);
}

// ---------------- Главная ----------------

export function ParentHome() {
  const { children, goals, tasks, approveTask, rejectTask, members, viewer } = useStore();
  const familyTx = useFamilyTransactions();
  const [txDialog, setTxDialog] = useState<TxType | null>(null);
  const [transferTo, setTransferTo] = useState<Member | null>(null);

  const month = familyTx.filter((t) => isThisMonth(t.createdAt));
  const income = month.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0);
  const expense = month.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0);
  const byCategory = Object.entries(
    month.filter((t) => t.type === "expense").reduce<Record<string, number>>((acc, t) => {
      acc[t.category] = (acc[t.category] ?? 0) + t.amount;
      return acc;
    }, {}),
  )
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);

  const pending = tasks.filter((t) => t.status === "pending_approval");
  const me = members.find((m) => m.id === viewer.memberId);
  const monthName = new Date().toLocaleDateString("ru-RU", { month: "long" });

  return (
    <div className="grid grid-cols-1 gap-6">
      <header>
        <p className="text-sm text-neutral-500">{FAMILY.name}</p>
        <h1 className="text-2xl font-bold">Привет, {me?.name} {me?.avatar}</h1>
      </header>

      <Card className="bg-neutral-900 text-white ring-0">
        <CardContent className="grid grid-cols-1 gap-4">
          <div>
            <p className="text-sm text-neutral-400">Остаток за {monthName}</p>
            <p className="text-4xl font-bold tracking-tight tabular-nums">{tenge(income - expense)}</p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-white/10 p-3">
              <p className="flex items-center gap-1 text-xs text-neutral-300">
                <ArrowDownLeft className="size-3.5" /> Доходы
              </p>
              <p className="text-lg font-semibold tabular-nums">{tenge(income)}</p>
            </div>
            <div className="rounded-xl bg-white/10 p-3">
              <p className="flex items-center gap-1 text-xs text-neutral-300">
                <ArrowUpRight className="size-3.5" /> Расходы
              </p>
              <p className="text-lg font-semibold tabular-nums">{tenge(expense)}</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Button variant="secondary" className="h-11 text-sm" onClick={() => setTxDialog("expense")}>
              <Plus /> Расход
            </Button>
            <Button variant="secondary" className="h-11 text-sm" onClick={() => setTxDialog("income")}>
              <Plus /> Доход
            </Button>
          </div>
        </CardContent>
      </Card>

      {pending.length > 0 && (
        <section>
          <SectionTitle>
            Проверить задания <Badge className="ml-1 align-middle">{pending.length}</Badge>
          </SectionTitle>
          <div className="grid grid-cols-1 gap-2">
            {pending.map((t) => {
              const child = children.find((c) => c.id === t.assignedTo);
              return (
                <Card key={t.id} size="sm">
                  <CardContent className="grid grid-cols-1 gap-3">
                    <div className="flex items-start gap-3">
                      <span className="text-2xl">{child?.avatar}</span>
                      <div className="flex-1">
                        <p className="font-medium">{t.title}</p>
                        <p className="text-sm text-neutral-500">
                          {child?.name} говорит, что сделал(а) · награда {tenge(t.reward)}
                        </p>
                      </div>
                    </div>
                    <div className="grid grid-cols-[1fr_auto] gap-2">
                      <Button className="h-11 bg-emerald-600 hover:bg-emerald-700" onClick={() => approveTask(t.id)}>
                        <Check /> Подтвердить и начислить
                      </Button>
                      <Button variant="outline" size="icon" className="size-11" onClick={() => rejectTask(t.id)} aria-label="Отклонить" title="Отклонить">
                        <X />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>
      )}

      <section>
        <SectionTitle>Дети</SectionTitle>
        <div className="grid grid-cols-1 gap-3">
          {children.map((c) => {
            const goal = goals.find((g) => g.childId === c.id && g.status === "active");
            return (
              <Card key={c.id}>
                <CardContent className="grid grid-cols-1 gap-3">
                  <div className="flex items-center gap-3">
                    <span className="grid size-12 place-items-center rounded-full bg-amber-100 text-2xl">{c.avatar}</span>
                    <div className="flex-1">
                      <p className="font-semibold">{c.name}</p>
                      <p className="text-sm text-neutral-500">Кошелёк</p>
                    </div>
                    <p className="text-xl font-bold tabular-nums">{tenge(c.balance)}</p>
                  </div>
                  {goal && (
                    <div className="grid grid-cols-1 gap-1.5 rounded-xl bg-neutral-50 p-3">
                      <div className="flex justify-between text-sm">
                        <span>
                          {goal.emoji} {goal.title}
                        </span>
                        <span className="text-neutral-500 tabular-nums">
                          {tenge(goal.currentAmount)} из {tenge(goal.targetAmount)}
                        </span>
                      </div>
                      <ProgressBar value={goal.currentAmount} max={goal.targetAmount} className="h-2" />
                    </div>
                  )}
                  <Button variant="outline" className="h-11" onClick={() => setTransferTo(c)}>
                    <Send /> Перевести деньги
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      <section>
        <SectionTitle>Расходы по категориям</SectionTitle>
        <Card>
          <CardContent>
            {byCategory.length ? <CategoryBars data={byCategory} /> : <EmptyState emoji="🧾" text="В этом месяце расходов пока нет" />}
          </CardContent>
        </Card>
      </section>

      <section>
        <SectionTitle>Последние операции</SectionTitle>
        <Card>
          <CardContent>
            <ul className="divide-y">
              {familyTx.slice(0, 5).map((t) => (
                <TransactionRow key={t.id} tx={t} />
              ))}
            </ul>
          </CardContent>
        </Card>
      </section>

      <TransactionDialog open={txDialog !== null} initialType={txDialog ?? "expense"} onOpenChange={(o) => !o && setTxDialog(null)} />
      <TransferDialog child={transferTo} onOpenChange={(o) => !o && setTransferTo(null)} />
    </div>
  );
}

// ---------------- Задания ----------------

const REWARD_PRESETS = [200, 500, 1000];
const STATUS_LABEL = { open: "Ждёт выполнения", pending_approval: "На проверке", completed: "Выполнено" } as const;
const STATUS_TONE = {
  open: "bg-sky-100 text-sky-800",
  pending_approval: "bg-amber-100 text-amber-800",
  completed: "bg-emerald-100 text-emerald-800",
} as const;

export function ParentTasks() {
  const { children, tasks, createTask, approveTask, rejectTask } = useStore();
  const [childId, setChildId] = useState(children[0]?.id ?? "");
  const [title, setTitle] = useState("");
  const [reward, setReward] = useState("");
  const [error, setError] = useState<string | null>(null);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const r = createTask(childId, title, Number(reward));
    if (r.ok) {
      setTitle("");
      setReward("");
      setError(null);
    } else setError(r.error);
  };

  const order = { pending_approval: 0, open: 1, completed: 2 } as const;
  const sorted = [...tasks].sort((a, b) => order[a.status] - order[b.status]);

  return (
    <div className="grid grid-cols-1 gap-6">
      <h1 className="text-2xl font-bold">Задания</h1>
      <Card>
        <CardContent>
          <form onSubmit={submit} className="grid grid-cols-1 gap-4">
            <p className="font-semibold">Новое задание</p>
            <ChildPicker value={childId} onChange={setChildId} />
            <div className="grid grid-cols-1 gap-1.5">
              <Label htmlFor="task-title">Что сделать</Label>
              <Input id="task-title" className="h-11" placeholder="Например: убрать в комнате" value={title} onChange={(e) => { setTitle(e.target.value); setError(null); }} />
            </div>
            <AmountField id="task-reward" label="Награда" value={reward} onChange={(v) => { setReward(v); setError(null); }} />
            <div className="flex gap-2">
              {REWARD_PRESETS.map((r) => (
                <Button key={r} type="button" variant="outline" size="sm" className="h-9 px-3" onClick={() => setReward(String(r))}>
                  {tenge(r)}
                </Button>
              ))}
            </div>
            <FormError message={error} />
            <Button type="submit" className="h-12 text-base">
              <Plus /> Создать задание
            </Button>
          </form>
        </CardContent>
      </Card>

      <section>
        <SectionTitle>Все задания</SectionTitle>
        <div className="grid grid-cols-1 gap-2">
          {sorted.map((t) => {
            const child = children.find((c) => c.id === t.assignedTo);
            return (
              <Card key={t.id} size="sm">
                <CardContent className="grid grid-cols-1 gap-2">
                  <div className="flex items-start gap-3">
                    <span className="text-xl">{child?.avatar}</span>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">{t.title}</p>
                      <p className="text-sm text-neutral-500">
                        {child?.name} · {tenge(t.reward)}
                      </p>
                    </div>
                    <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-xs font-medium", STATUS_TONE[t.status])}>{STATUS_LABEL[t.status]}</span>
                  </div>
                  {t.status === "pending_approval" && (
                    <div className="grid grid-cols-2 gap-2">
                      <Button size="sm" className="h-9 bg-emerald-600 hover:bg-emerald-700" onClick={() => approveTask(t.id)}>
                        <Check /> Начислить
                      </Button>
                      <Button size="sm" variant="outline" className="h-9" onClick={() => rejectTask(t.id)}>
                        <X /> Отклонить
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function ChildPicker({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  const { children } = useStore();
  return (
    <div className="flex gap-2">
      {children.map((c) => (
        <button
          key={c.id}
          type="button"
          onClick={() => onChange(c.id)}
          aria-pressed={value === c.id}
          className={cn(
            "flex h-11 items-center gap-2 rounded-full border-2 px-4 text-sm font-medium transition",
            value === c.id ? "border-neutral-900 bg-neutral-900 text-white" : "border-neutral-200",
          )}
        >
          <span className="text-lg">{c.avatar}</span> {c.name}
        </button>
      ))}
    </div>
  );
}

// ---------------- Авто-выплаты и «Семейный банк» ----------------

function Chips<T extends string | number>({
  options,
  value,
  onChange,
  label,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label={label}>
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
          className={cn(
            "h-9 min-w-10 rounded-lg border px-3 text-sm font-medium transition",
            o.value === value ? "border-neutral-900 bg-neutral-900 text-white" : "border-neutral-200 hover:bg-neutral-50",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

const RATES = [null, 1, 2, 5] as const;

export function ParentAllowances() {
  const { children, allowances, goals, updateAllowance, setGoalInterest, simulateWeek } = useStore();

  return (
    <div className="grid grid-cols-1 gap-6">
      <header>
        <h1 className="text-2xl font-bold">Выплаты и проценты</h1>
        <p className="text-sm text-neutral-500">Карманные деньги приходят сами — не нужно помнить каждую неделю</p>
      </header>

      {children.map((c) => {
        const a = allowances.find((x) => x.childId === c.id);
        if (!a) return null;
        const childGoals = goals.filter((g) => g.childId === c.id && g.status === "active");
        const toGoal = Math.floor((a.amount * a.autoSavePercent) / 100);
        const days = daysUntilPayout(a);
        return (
          <Card key={c.id}>
            <CardContent className="grid grid-cols-1 gap-4">
              <div className="flex items-center gap-3">
                <span className="grid size-11 place-items-center rounded-full bg-amber-100 text-2xl">{c.avatar}</span>
                <div className="flex-1">
                  <p className="font-semibold">{c.name}</p>
                  <p className="flex items-center gap-1 text-xs text-neutral-500">
                    <CalendarClock className="size-3.5" />
                    {a.isActive ? (days === 0 ? "Выплата сегодня" : `Следующая выплата через ${days} ${daysWord(days)}`) : "На паузе"}
                  </p>
                </div>
                <Switch checked={a.isActive} onCheckedChange={(v) => updateAllowance(c.id, { isActive: v })} aria-label="Авто-выплата включена" />
              </div>

              <div className={cn("grid grid-cols-1 gap-4", !a.isActive && "pointer-events-none opacity-50")}>
                <AmountField id={`al-${c.id}`} label="Сумма выплаты" value={String(a.amount || "")} onChange={(v) => updateAllowance(c.id, { amount: Number(v) })} />
                <div className="grid grid-cols-1 gap-1.5">
                  <Label>Как часто</Label>
                  <Chips<Frequency>
                    label="Периодичность"
                    value={a.frequency}
                    onChange={(v) => updateAllowance(c.id, { frequency: v })}
                    options={(Object.keys(FREQUENCY_LABEL) as Frequency[]).map((f) => ({ value: f, label: FREQUENCY_LABEL[f] }))}
                  />
                </div>
                <div className="grid grid-cols-1 gap-1.5">
                  <Label>День недели</Label>
                  <Chips<number>
                    label="День недели"
                    value={a.dayOfWeek}
                    onChange={(v) => updateAllowance(c.id, { dayOfWeek: v })}
                    options={[1, 2, 3, 4, 5, 6, 7].map((d) => ({ value: d, label: WEEKDAYS_SHORT[d] }))}
                  />
                </div>
                <div className="grid grid-cols-1 gap-2 rounded-xl bg-emerald-50 p-3">
                  <div className="flex items-center justify-between">
                    <Label htmlFor={`save-${c.id}`} className="flex items-center gap-1.5">
                      <PiggyBank className="size-4 text-emerald-700" /> «Сначала заплати себе»
                    </Label>
                    <span className="text-sm font-semibold tabular-nums">{a.autoSavePercent}%</span>
                  </div>
                  <input
                    id={`save-${c.id}`}
                    type="range"
                    min={0}
                    max={50}
                    step={5}
                    value={a.autoSavePercent}
                    onChange={(e) => updateAllowance(c.id, { autoSavePercent: Number(e.target.value) })}
                    className="w-full accent-emerald-600"
                  />
                  {childGoals.length > 0 ? (
                    <>
                      <Chips<string>
                        label="Копилка для авто-пополнения"
                        value={a.goalId ?? ""}
                        onChange={(v) => updateAllowance(c.id, { goalId: v })}
                        options={childGoals.map((g) => ({ value: g.id, label: `${g.emoji} ${g.title}` }))}
                      />
                      <p className="text-xs text-emerald-900">
                        Из {tenge(a.amount)} сразу {tenge(toGoal)} уйдёт в копилку, {tenge(a.amount - toGoal)} — в кошелёк.
                      </p>
                    </>
                  ) : (
                    <p className="text-xs text-emerald-900">У ребёнка пока нет активных копилок.</p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}

      <section>
        <SectionTitle>«Семейный банк» — проценты на копилки</SectionTitle>
        <Card>
          <CardContent className="grid grid-cols-1 gap-4">
            <p className="text-sm text-neutral-600">
              Раз в неделю на копилку начисляются проценты — и на проценты тоже. Платите их вы, это расход семьи.
              <span className="mt-1 block text-xs text-neutral-500">
                Ставка за неделю намеренно выше банковской, чтобы ребёнок увидел эффект. В настоящем банке ставка меньше и считается за год.
              </span>
            </p>
            {goals
              .filter((g) => g.status === "active")
              .map((g) => {
                const child = children.find((c) => c.id === g.childId);
                return (
                  <div key={g.id} className="grid grid-cols-1 gap-2 border-t pt-3 first-of-type:border-t-0 first-of-type:pt-0">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium">
                        {g.emoji} {g.title} <span className="text-neutral-500">· {child?.name}</span>
                      </span>
                      <span className="tabular-nums text-neutral-500">{tenge(g.currentAmount)}</span>
                    </div>
                    <Chips<string>
                      label={`Ставка для ${g.title}`}
                      value={g.interestRate === null ? "off" : String(g.interestRate)}
                      onChange={(v) => setGoalInterest(g.id, v === "off" ? null : Number(v))}
                      options={RATES.map((r) => ({ value: r === null ? "off" : String(r), label: r === null ? "Выкл" : `${r}% / нед` }))}
                    />
                  </div>
                );
              })}
          </CardContent>
        </Card>
      </section>

      <Card className="border-dashed bg-neutral-50 ring-0">
        <CardContent className="grid grid-cols-1 gap-3">
          <p className="text-sm text-neutral-600">
            <b>Демо.</b> В реальном приложении выплаты и проценты начисляет <code>pg_cron</code> по расписанию. Здесь можно прокрутить неделю вручную.
          </p>
          <Button variant="outline" className="h-11" onClick={simulateWeek}>
            <CalendarClock /> Прошла неделя — начислить
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

// ---------------- История ----------------

export function ParentHistory() {
  const { resetDemo } = useStore();
  const familyTx = useFamilyTransactions();
  const [filter, setFilter] = useState<"all" | TxType>("all");
  const shown = familyTx.filter((t) => filter === "all" || t.type === filter);

  return (
    <div className="grid grid-cols-1 gap-4">
      <h1 className="text-2xl font-bold">История семьи</h1>
      <Chips<"all" | TxType>
        label="Фильтр операций"
        value={filter}
        onChange={setFilter}
        options={[
          { value: "all", label: "Все" },
          { value: "income", label: "Доходы" },
          { value: "expense", label: "Расходы" },
        ]}
      />
      <Card>
        <CardContent>
          {shown.length ? (
            <ul className="divide-y">
              {shown.map((t) => (
                <TransactionRow key={t.id} tx={t} />
              ))}
            </ul>
          ) : (
            <EmptyState emoji="🧾" text="Операций нет" />
          )}
        </CardContent>
      </Card>
      <div className="grid grid-cols-1 gap-2 rounded-xl border border-dashed p-4 text-sm text-neutral-600">
        <p>Данные хранятся в этом браузере: они не пропадают при перезагрузке, но не видны на других телефонах.</p>
        <Button
          variant="outline"
          className="h-10"
          onClick={() => {
            if (window.confirm("Удалить все изменения и вернуть демо-семью? Это нельзя отменить.")) resetDemo();
          }}
        >
          Сбросить данные
        </Button>
      </div>
    </div>
  );
}
