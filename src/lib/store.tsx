"use client";

/**
 * Хранилище приложения. Данные живут в localStorage этого браузера:
 * переживают перезагрузку, но не синхронизируются между устройствами.
 * Каждое действие меняет баланс и транзакцию вместе (как RPC в SPEC.md §6).
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { tenge } from "./format";
import {
  initialAllowances,
  initialGoals,
  initialMembers,
  initialTasks,
  initialTransactions,
} from "./mock-data";
import type { Allowance, Goal, Member, Role, Task, Transaction, TxType } from "./types";

interface Data {
  members: Member[];
  transactions: Transaction[];
  goals: Goal[];
  tasks: Task[];
  allowances: Allowance[];
}

interface Viewer {
  role: Role;
  memberId: string;
}

type Result = { ok: true } | { ok: false; error: string };

// Уникальные id, чтобы новые записи не совпали с сохранёнными после перезагрузки
const id = (p: string) => `${p}-${crypto.randomUUID()}`;
const now = () => new Date().toISOString();

const STORAGE_KEY = "family-budget:v1";

function initialData(): Data {
  return {
    members: initialMembers,
    transactions: initialTransactions,
    goals: initialGoals,
    tasks: initialTasks,
    allowances: initialAllowances,
  };
}

interface Saved {
  data: Data;
  viewer: Viewer;
}

/** Читает сохранённое состояние; при любой ошибке — null (тогда стартуем с демо-семьи) */
function loadSaved(): Saved | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Saved;
    if (!Array.isArray(parsed?.data?.members) || !parsed.data.members.length || !parsed.viewer) return null;
    return parsed;
  } catch {
    return null;
  }
}

function newTx(t: Omit<Transaction, "id" | "createdAt">): Transaction {
  return { id: id("t"), createdAt: now(), ...t };
}

function addToBalance(members: Member[], memberId: string, delta: number): Member[] {
  return members.map((m) => (m.id === memberId ? { ...m, balance: m.balance + delta } : m));
}

function addToGoal(goals: Goal[], goalId: string, delta: number, interest = 0): Goal[] {
  return goals.map((g) => {
    if (g.id !== goalId) return g;
    const currentAmount = g.currentAmount + delta;
    return {
      ...g,
      currentAmount,
      interestEarnedTotal: g.interestEarnedTotal + interest,
      status: currentAmount >= g.targetAmount ? "completed" : "active",
    };
  });
}

function useStoreValue() {
  // Приложение рендерится только в браузере (ssr: false), поэтому localStorage доступен сразу
  const [saved] = useState(loadSaved);
  const [data, setData] = useState<Data>(() => saved?.data ?? initialData());
  const [viewer, setViewer] = useState<Viewer>(() => saved?.viewer ?? { role: "parent", memberId: "p1" });
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const notify = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2600);
  }, []);

  // Сохраняем после каждого изменения
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ data, viewer } satisfies Saved));
    } catch {
      /* приватный режим или переполнено хранилище — работаем без сохранения */
    }
  }, [data, viewer]);

  function resetDemo() {
    setData(initialData());
    setViewer({ role: "parent", memberId: "p1" });
    notify("Данные сброшены к демо-семье");
  }

  const parentId = viewer.role === "parent" ? viewer.memberId : "p1";
  const nameOf = (memberId: string) => data.members.find((m) => m.id === memberId)?.name ?? "";

  // ---------- Родитель ----------

  function addFamilyTransaction(type: TxType, amount: number, category: string, description: string): Result {
    if (!(amount > 0)) return { ok: false, error: "Введите сумму больше нуля" };
    setData((d) => ({
      ...d,
      transactions: [newTx({ userId: parentId, amount, type, category, description: description || category }), ...d.transactions],
    }));
    notify(`${type === "income" ? "Доход" : "Расход"} ${tenge(amount)} добавлен`);
    return { ok: true };
  }

  function transferToChild(childId: string, amount: number, note: string): Result {
    if (!(amount > 0)) return { ok: false, error: "Введите сумму больше нуля" };
    const childName = nameOf(childId);
    setData((d) => ({
      ...d,
      members: addToBalance(d.members, childId, amount),
      transactions: [
        newTx({ userId: childId, amount, type: "income", category: "Карманные деньги", description: note || "От родителей" }),
        newTx({ userId: parentId, amount, type: "expense", category: "Карманные деньги", description: `${childName}: ${note || "перевод"}` }),
        ...d.transactions,
      ],
    }));
    notify(`${childName} получает ${tenge(amount)}`);
    return { ok: true };
  }

  function createTask(childId: string, title: string, reward: number): Result {
    if (!title.trim()) return { ok: false, error: "Напишите, что нужно сделать" };
    if (!(reward > 0)) return { ok: false, error: "Укажите награду" };
    setData((d) => ({
      ...d,
      tasks: [{ id: id("k"), assignedTo: childId, title: title.trim(), reward, status: "open" }, ...d.tasks],
    }));
    notify(`Задание для ${nameOf(childId)} создано`);
    return { ok: true };
  }

  function approveTask(taskId: string) {
    const task = data.tasks.find((t) => t.id === taskId);
    if (!task || task.status !== "pending_approval") return;
    setData((d) => ({
      ...d,
      tasks: d.tasks.map((t) => (t.id === taskId ? { ...t, status: "completed" } : t)),
      members: addToBalance(d.members, task.assignedTo, task.reward),
      transactions: [
        newTx({ userId: task.assignedTo, amount: task.reward, type: "income", category: "Награда за задание", description: task.title }),
        newTx({ userId: parentId, amount: task.reward, type: "expense", category: "Карманные деньги", description: `${nameOf(task.assignedTo)}: ${task.title}` }),
        ...d.transactions,
      ],
    }));
    notify(`Начислено ${tenge(task.reward)} — ${nameOf(task.assignedTo)}`);
  }

  function rejectTask(taskId: string) {
    setData((d) => ({ ...d, tasks: d.tasks.map((t) => (t.id === taskId ? { ...t, status: "open" } : t)) }));
    notify("Задание вернулось ребёнку");
  }

  function updateAllowance(childId: string, patch: Partial<Allowance>) {
    setData((d) => ({ ...d, allowances: d.allowances.map((a) => (a.childId === childId ? { ...a, ...patch } : a)) }));
  }

  function setGoalInterest(goalId: string, rate: number | null) {
    setData((d) => ({ ...d, goals: d.goals.map((g) => (g.id === goalId ? { ...g, interestRate: rate } : g)) }));
  }

  /**
   * Имитация одного запуска pg_cron: выплачивает активные карманные деньги
   * и начисляет недельные проценты на копилки.
   */
  function simulateWeek() {
    setData((d) => {
      let { members, goals, transactions } = d;
      const newTxs: Transaction[] = [];
      let paid = 0;
      let interestTotal = 0;

      for (const a of d.allowances) {
        if (!a.isActive || a.amount <= 0) continue;
        const goal = goals.find((g) => g.id === a.goalId && g.status === "active");
        const toGoal = goal ? Math.floor((a.amount * a.autoSavePercent) / 100) : 0;
        members = addToBalance(members, a.childId, a.amount - toGoal);
        if (goal && toGoal > 0) goals = addToGoal(goals, goal.id, toGoal);
        const childName = members.find((m) => m.id === a.childId)?.name ?? "";
        newTxs.push(
          newTx({ userId: a.childId, amount: a.amount, type: "income", category: "Карманные деньги", description: toGoal ? `Авто-выплата (${tenge(toGoal)} в копилку)` : "Авто-выплата" }),
          newTx({ userId: parentId, amount: a.amount, type: "expense", category: "Карманные деньги", description: `${childName}: авто-выплата` }),
        );
        paid += a.amount;
      }

      for (const g of goals) {
        if (g.status !== "active" || !g.interestRate) continue;
        const interest = Math.floor((g.currentAmount * g.interestRate) / 100);
        if (interest < 1) continue;
        goals = addToGoal(goals, g.id, interest, interest);
        newTxs.push(newTx({ userId: parentId, amount: interest, type: "expense", category: "Проценты детям", description: `Проценты: ${g.title}` }));
        interestTotal += interest;
      }

      transactions = [...newTxs, ...transactions];
      setTimeout(() => notify(`Неделя прошла: выплаты ${tenge(paid)}, проценты ${tenge(interestTotal)}`), 0);
      return { ...d, members, goals, transactions };
    });
  }

  // ---------- Ребёнок ----------

  function markTaskDone(taskId: string) {
    setData((d) => ({ ...d, tasks: d.tasks.map((t) => (t.id === taskId ? { ...t, status: "pending_approval" } : t)) }));
    notify("Отлично! Ждём, когда родители проверят 👀");
  }

  function addChildExpense(childId: string, amount: number, category: string, description: string): Result {
    const child = data.members.find((m) => m.id === childId);
    if (!(amount > 0)) return { ok: false, error: "Введите сумму" };
    if (!child || amount > child.balance) return { ok: false, error: "В кошельке не хватает денег" };
    setData((d) => ({
      ...d,
      members: addToBalance(d.members, childId, -amount),
      transactions: [newTx({ userId: childId, amount, type: "expense", category, description: description || category }), ...d.transactions],
    }));
    notify(`Записано: ${category} — ${tenge(amount)}`);
    return { ok: true };
  }

  function depositToGoal(goalId: string, amount: number): Result {
    const goal = data.goals.find((g) => g.id === goalId);
    const child = data.members.find((m) => m.id === goal?.childId);
    if (!goal || !child) return { ok: false, error: "Копилка не найдена" };
    if (!(amount > 0)) return { ok: false, error: "Введите сумму" };
    if (amount > child.balance) return { ok: false, error: "В кошельке не хватает денег" };
    setData((d) => ({
      ...d,
      members: addToBalance(d.members, child.id, -amount),
      goals: addToGoal(d.goals, goalId, amount),
    }));
    const done = goal.currentAmount + amount >= goal.targetAmount;
    notify(done ? `🎉 Цель «${goal.title}» достигнута!` : `${tenge(amount)} отложено в «${goal.title}»`);
    return { ok: true };
  }

  function createGoal(childId: string, title: string, emoji: string, targetAmount: number): Result {
    if (!title.trim()) return { ok: false, error: "Как называется мечта?" };
    if (!(targetAmount > 0)) return { ok: false, error: "Сколько она стоит?" };
    setData((d) => ({
      ...d,
      goals: [
        ...d.goals,
        { id: id("g"), childId, title: title.trim(), emoji, targetAmount, currentAmount: 0, status: "active", interestRate: null, interestEarnedTotal: 0 },
      ],
    }));
    notify(`Новая копилка «${title.trim()}»`);
    return { ok: true };
  }

  const children = useMemo(() => data.members.filter((m) => m.role === "child"), [data.members]);
  const transactions = useMemo(
    () => [...data.transactions].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [data.transactions],
  );

  return {
    ...data,
    transactions,
    children,
    viewer,
    setViewer,
    toast,
    addFamilyTransaction,
    transferToChild,
    createTask,
    approveTask,
    rejectTask,
    updateAllowance,
    setGoalInterest,
    simulateWeek,
    markTaskDone,
    addChildExpense,
    depositToGoal,
    createGoal,
    resetDemo,
  };
}

type Store = ReturnType<typeof useStoreValue>;
const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const value = useStoreValue();
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore должен вызываться внутри StoreProvider");
  return ctx;
}
