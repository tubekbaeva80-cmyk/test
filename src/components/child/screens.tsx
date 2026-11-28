"use client";

import { useMemo, useState } from "react";
import { CalendarClock, Check, Hourglass, PiggyBank, Plus, Sparkles, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CategoryBars, GoalProjection } from "@/components/charts";
import { AmountField, CategoryGrid, EmptyState, FormError, ProgressBar, SectionTitle, TransactionRow } from "@/components/shared";
import { CHILD_EXPENSE } from "@/lib/categories";
import { daysUntilPayout, daysWord, projectGoal, tenge } from "@/lib/format";
import { useStore } from "@/lib/store";
import type { Goal } from "@/lib/types";
import { cn } from "@/lib/utils";

function useChild() {
  const store = useStore();
  const child = store.members.find((m) => m.id === store.viewer.memberId)!;
  return { ...store, child };
}

// ---------------- Мой кошелёк ----------------

export function ChildHome({ goTo }: { goTo: (screen: "goals" | "tasks" | "spend") => void }) {
  const { child, transactions, allowances, goals, tasks } = useChild();
  const myTx = transactions.filter((t) => t.userId === child.id);
  const spending = Object.entries(
    myTx.filter((t) => t.type === "expense").reduce<Record<string, number>>((acc, t) => {
      acc[t.category] = (acc[t.category] ?? 0) + t.amount;
      return acc;
    }, {}),
  )
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);

  const allowance = allowances.find((a) => a.childId === child.id);
  const days = allowance?.isActive ? daysUntilPayout(allowance) : null;
  const saved = goals.filter((g) => g.childId === child.id).reduce((s, g) => s + g.currentAmount, 0);
  const openTasks = tasks.filter((t) => t.assignedTo === child.id && t.status === "open");

  return (
    <div className="grid grid-cols-1 gap-6">
      <header className="flex items-center gap-3">
        <span className="grid size-14 place-items-center rounded-full bg-white text-3xl shadow-sm">{child.avatar}</span>
        <div>
          <p className="text-sm text-violet-700">Привет!</p>
          <h1 className="text-2xl font-bold">{child.name}</h1>
        </div>
      </header>

      <Card className="bg-gradient-to-br from-violet-600 to-fuchsia-500 text-white ring-0">
        <CardContent className="grid grid-cols-1 gap-4">
          <div>
            <p className="text-sm text-violet-100">Мой кошелёк</p>
            <p className="text-5xl font-extrabold tracking-tight tabular-nums">{tenge(child.balance)}</p>
          </div>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-xl bg-white/15 p-3">
              <p className="flex items-center gap-1 text-violet-100">
                <PiggyBank className="size-4" /> В копилках
              </p>
              <p className="text-lg font-bold tabular-nums">{tenge(saved)}</p>
            </div>
            <div className="rounded-xl bg-white/15 p-3">
              <p className="flex items-center gap-1 text-violet-100">
                <CalendarClock className="size-4" /> Карманные
              </p>
              <p className="text-lg font-bold">
                {days === null ? "на паузе" : days === 0 ? "сегодня!" : `через ${days} ${daysWord(days)}`}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-3 gap-2">
        <QuickAction emoji="🐷" label="В копилку" onClick={() => goTo("goals")} />
        <QuickAction emoji="⭐" label={`Задания${openTasks.length ? ` (${openTasks.length})` : ""}`} onClick={() => goTo("tasks")} />
        <QuickAction emoji="🛍️" label="Я потратил" onClick={() => goTo("spend")} />
      </div>

      <section>
        <SectionTitle>На что я трачу</SectionTitle>
        <Card>
          <CardContent>
            {spending.length ? <CategoryBars data={spending} /> : <EmptyState emoji="✨" text="Пока ни одной траты" />}
          </CardContent>
        </Card>
      </section>

      <section>
        <SectionTitle>Мои деньги</SectionTitle>
        <Card>
          <CardContent>
            <ul className="divide-y">
              {myTx.slice(0, 6).map((t) => (
                <TransactionRow key={t.id} tx={t} />
              ))}
            </ul>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}

function QuickAction({ emoji, label, onClick }: { emoji: string; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex flex-col items-center gap-1 rounded-2xl bg-white p-3 text-sm font-semibold shadow-sm transition active:scale-95"
    >
      <span className="text-3xl">{emoji}</span>
      {label}
    </button>
  );
}

// ---------------- Копилки ----------------

export function ChildGoals() {
  const { child, goals } = useChild();
  const [depositGoal, setDepositGoal] = useState<Goal | null>(null);
  const [creating, setCreating] = useState(false);
  const mine = goals.filter((g) => g.childId === child.id);

  return (
    <div className="grid grid-cols-1 gap-5">
      <header className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-bold">Мои копилки</h1>
          <p className="text-sm text-neutral-500">В кошельке: {tenge(child.balance)}</p>
        </div>
        <Button variant="outline" className="h-10" onClick={() => setCreating(true)}>
          <Plus /> Новая мечта
        </Button>
      </header>

      {mine.length === 0 && <EmptyState emoji="🐷" text="Создай первую копилку — на что ты мечтаешь накопить?" />}

      {mine.map((g) => (
        <GoalCard key={g.id} goal={g} onDeposit={() => setDepositGoal(g)} />
      ))}

      <Dialog open={depositGoal !== null} onOpenChange={(o) => !o && setDepositGoal(null)}>
        <DialogContent>{depositGoal && <DepositForm key={depositGoal.id} goal={depositGoal} onDone={() => setDepositGoal(null)} />}</DialogContent>
      </Dialog>
      <Dialog open={creating} onOpenChange={setCreating}>
        <DialogContent>{creating && <NewGoalForm onDone={() => setCreating(false)} />}</DialogContent>
      </Dialog>
    </div>
  );
}

function GoalCard({ goal, onDeposit }: { goal: Goal; onDeposit: () => void }) {
  const { allowances } = useStore();
  const [showForecast, setShowForecast] = useState(false);
  const done = goal.status === "completed";
  const left = Math.max(0, goal.targetAmount - goal.currentAmount);

  const allowance = allowances.find((a) => a.childId === goal.childId && a.goalId === goal.id && a.isActive);
  const weeklyDeposit = allowance ? Math.floor((allowance.amount * allowance.autoSavePercent) / 100) : 0;
  const forecast = useMemo(
    () => projectGoal(goal.currentAmount, goal.interestRate ?? 0, weeklyDeposit, 52),
    [goal.currentAmount, goal.interestRate, weeklyDeposit],
  );
  const weekReached = forecast.find((p) => p.withInterest >= goal.targetAmount)?.week;
  const at = (w: number) => forecast[w];

  return (
    <Card className={cn(done && "ring-2 ring-emerald-400")}>
      <CardContent className="grid grid-cols-1 gap-4">
        <div className="flex items-center gap-4">
          <span className={cn("grid size-20 shrink-0 place-items-center rounded-2xl text-5xl", done ? "bg-emerald-100" : "bg-amber-100")}>
            {goal.emoji}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-lg font-bold">{goal.title}</p>
            <p className="text-sm text-neutral-500 tabular-nums">
              {tenge(goal.currentAmount)} из {tenge(goal.targetAmount)}
            </p>
            {goal.interestRate !== null && (
              <p className="mt-1 inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-800">
                <TrendingUp className="size-3" /> {goal.interestRate}% в неделю · заработано {tenge(goal.interestEarnedTotal)}
              </p>
            )}
          </div>
        </div>
        <ProgressBar value={goal.currentAmount} max={goal.targetAmount} className="h-4" tone={done ? "bg-emerald-500" : "bg-violet-500"} />
        {done ? (
          <p className="text-center font-semibold text-emerald-700">🎉 Ура! Цель достигнута — покажи родителям!</p>
        ) : (
          <>
            <p className="text-center text-sm text-neutral-600">
              Осталось накопить <b className="tabular-nums">{tenge(left)}</b>
            </p>
            <div className="grid grid-cols-[1fr_auto] gap-2">
              <Button className="h-12 bg-violet-600 text-base hover:bg-violet-700" onClick={onDeposit}>
                <PiggyBank /> Отложить в копилку
              </Button>
              <Button variant="outline" className="h-12" onClick={() => setShowForecast((v) => !v)} aria-expanded={showForecast}>
                <TrendingUp /> Прогноз
              </Button>
            </div>
          </>
        )}

        {showForecast && !done && (
          <div className="grid grid-cols-1 gap-3 rounded-xl bg-neutral-50 p-3">
            <p className="text-sm font-semibold">Если ничего не трогать…</p>
            <div className="grid grid-cols-3 gap-2 text-center">
              {[13, 26, 52].map((w) => (
                <div key={w} className="rounded-lg bg-white p-2">
                  <p className="text-xs text-neutral-500">{w === 13 ? "3 мес" : w === 26 ? "6 мес" : "12 мес"}</p>
                  <p className="text-sm font-bold tabular-nums">{tenge(at(w).withInterest)}</p>
                </div>
              ))}
            </div>
            <GoalProjection data={forecast} target={goal.targetAmount} />
            <p className="text-xs text-neutral-600">
              {weeklyDeposit > 0 && <>Каждую неделю сюда сами приходят {tenge(weeklyDeposit)} из карманных. </>}
              {goal.interestRate
                ? <>Проценты за год: <b>{tenge(at(52).withInterest - at(52).without)}</b> — это деньги за терпение. </>
                : <>Попроси родителей включить проценты — копилка будет расти быстрее. </>}
              {weekReached !== undefined
                ? <>Цель будет достигнута примерно через <b>{weekReached} нед.</b></>
                : <>Чтобы успеть за год, откладывай чаще.</>}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function DepositForm({ goal, onDone }: { goal: Goal; onDone: () => void }) {
  const { child, depositToGoal } = useChild();
  const [amount, setAmount] = useState("");
  const [error, setError] = useState<string | null>(null);
  const left = goal.targetAmount - goal.currentAmount;
  const presets = [500, 1000, Math.min(child.balance, left)].filter((v, i, arr) => v > 0 && arr.indexOf(v) === i);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const r = depositToGoal(goal.id, Number(amount));
    if (r.ok) onDone();
    else setError(r.error);
  };

  return (
    <form onSubmit={submit} className="grid grid-cols-1 gap-4">
      <DialogHeader>
        <DialogTitle>
          {goal.emoji} Отложить в «{goal.title}»
        </DialogTitle>
        <DialogDescription>В кошельке {tenge(child.balance)}</DialogDescription>
      </DialogHeader>
      <AmountField id="dep-amount" label="Сколько отложить" value={amount} onChange={(v) => { setAmount(v); setError(null); }} big autoFocus />
      <div className="flex flex-wrap gap-2">
        {presets.map((p) => (
          <Button key={p} type="button" variant="outline" className="h-10 px-4" onClick={() => { setAmount(String(p)); setError(null); }}>
            {p === Math.min(child.balance, left) && p !== 500 && p !== 1000 ? `Всё: ${tenge(p)}` : tenge(p)}
          </Button>
        ))}
      </div>
      <FormError message={error} />
      <Button type="submit" className="h-12 bg-violet-600 text-base hover:bg-violet-700">
        <PiggyBank /> Отложить
      </Button>
    </form>
  );
}

const DREAM_EMOJIS = ["🚲", "🎮", "🧸", "📱", "⚽", "🎨", "🛴", "🎧", "📚", "🐶"];

function NewGoalForm({ onDone }: { onDone: () => void }) {
  const { child, createGoal } = useChild();
  const [title, setTitle] = useState("");
  const [emoji, setEmoji] = useState(DREAM_EMOJIS[0]);
  const [target, setTarget] = useState("");
  const [error, setError] = useState<string | null>(null);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const r = createGoal(child.id, title, emoji, Number(target));
    if (r.ok) onDone();
    else setError(r.error);
  };

  return (
    <form onSubmit={submit} className="grid grid-cols-1 gap-4">
      <DialogHeader>
        <DialogTitle>Новая мечта</DialogTitle>
        <DialogDescription>Выбери картинку и сколько нужно накопить</DialogDescription>
      </DialogHeader>
      <div className="grid grid-cols-5 gap-2">
        {DREAM_EMOJIS.map((e) => (
          <button
            key={e}
            type="button"
            aria-pressed={emoji === e}
            onClick={() => setEmoji(e)}
            className={cn("grid aspect-square place-items-center rounded-xl text-3xl transition", emoji === e ? "bg-violet-100 ring-2 ring-violet-500" : "bg-neutral-50")}
          >
            {e}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-1.5">
        <Label htmlFor="goal-title">Что это?</Label>
        <Input id="goal-title" className="h-11" placeholder="Например: самокат" value={title} onChange={(e) => { setTitle(e.target.value); setError(null); }} />
      </div>
      <AmountField id="goal-target" label="Сколько стоит" value={target} onChange={(v) => { setTarget(v); setError(null); }} />
      <FormError message={error} />
      <Button type="submit" className="h-12 bg-violet-600 text-base hover:bg-violet-700">
        Создать копилку
      </Button>
    </form>
  );
}

// ---------------- Биржа заданий ----------------

export function ChildTasks() {
  const { child, tasks, markTaskDone } = useChild();
  const mine = tasks.filter((t) => t.assignedTo === child.id);
  const open = mine.filter((t) => t.status === "open");
  const pending = mine.filter((t) => t.status === "pending_approval");
  const done = mine.filter((t) => t.status === "completed");
  const potential = open.reduce((s, t) => s + t.reward, 0);

  return (
    <div className="grid grid-cols-1 gap-5">
      <header>
        <h1 className="text-2xl font-bold">Биржа заданий</h1>
        <p className="text-sm text-neutral-500">
          {potential > 0 ? <>Можно заработать ещё <b className="text-violet-700">{tenge(potential)}</b></> : "Все задания взяты — молодец!"}
        </p>
      </header>

      <div className="grid grid-cols-1 gap-3">
        {open.map((t) => (
          <Card key={t.id}>
            <CardContent className="grid grid-cols-1 gap-3">
              <div className="flex items-center gap-3">
                <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-amber-100 text-amber-700">
                  <Sparkles className="size-6" />
                </span>
                <p className="flex-1 font-semibold">{t.title}</p>
                <span className="rounded-full bg-violet-100 px-3 py-1 text-sm font-bold text-violet-800 tabular-nums">+{tenge(t.reward)}</span>
              </div>
              <Button className="h-12 bg-violet-600 text-base hover:bg-violet-700" onClick={() => markTaskDone(t.id)}>
                <Check /> Я сделал!
              </Button>
            </CardContent>
          </Card>
        ))}
        {open.length === 0 && <EmptyState emoji="🌟" text="Новых заданий пока нет" />}
      </div>

      {pending.length > 0 && (
        <section>
          <SectionTitle>Ждут проверки</SectionTitle>
          <div className="grid grid-cols-1 gap-2">
            {pending.map((t) => (
              <div key={t.id} className="flex items-center gap-3 rounded-xl bg-amber-50 p-3 text-sm">
                <Hourglass className="size-5 text-amber-600" />
                <span className="flex-1">{t.title}</span>
                <span className="font-semibold tabular-nums">{tenge(t.reward)}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {done.length > 0 && (
        <section>
          <SectionTitle>Выполнено</SectionTitle>
          <div className="grid grid-cols-1 gap-2">
            {done.map((t) => (
              <div key={t.id} className="flex items-center gap-3 rounded-xl bg-emerald-50 p-3 text-sm">
                <Check className="size-5 text-emerald-600" />
                <span className="flex-1">{t.title}</span>
                <span className="font-semibold text-emerald-700 tabular-nums">+{tenge(t.reward)}</span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

// ---------------- Запись траты ----------------

export function ChildSpend({ onDone }: { onDone: () => void }) {
  const { child, addChildExpense } = useChild();
  const [category, setCategory] = useState(CHILD_EXPENSE[0].name);
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const r = addChildExpense(child.id, Number(amount), category, description.trim());
    if (r.ok) onDone();
    else setError(r.error);
  };

  return (
    <form onSubmit={submit} className="grid grid-cols-1 gap-5">
      <header>
        <h1 className="text-2xl font-bold">Я потратил</h1>
        <p className="text-sm text-neutral-500">В кошельке: {tenge(child.balance)}</p>
      </header>
      <Card>
        <CardContent className="grid grid-cols-1 gap-5">
          <div className="grid grid-cols-1 gap-2">
            <Label>На что?</Label>
            <CategoryGrid categories={CHILD_EXPENSE} value={category} onChange={setCategory} large />
          </div>
          <AmountField id="spend-amount" label="Сколько" value={amount} onChange={(v) => { setAmount(v); setError(null); }} big />
          <div className="grid grid-cols-1 gap-1.5">
            <Label htmlFor="spend-desc">Что купил (можно не писать)</Label>
            <Input id="spend-desc" className="h-11" placeholder="Например: мороженое" value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <FormError message={error} />
          <Button type="submit" className="h-14 bg-violet-600 text-lg hover:bg-violet-700">
            Записать трату
          </Button>
        </CardContent>
      </Card>
    </form>
  );
}
