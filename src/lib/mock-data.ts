import type { Allowance, Goal, Member, Task, Transaction } from "./types";

function daysAgo(days: number, hour = 12): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
}

export const FAMILY = { id: "fam-1", name: "Семья Сериковых", inviteCode: "KZT-4821" };

export const initialMembers: Member[] = [
  { id: "p1", name: "Мама", role: "parent", avatar: "👩", balance: 0 },
  { id: "p2", name: "Папа", role: "parent", avatar: "👨", balance: 0 },
  { id: "c1", name: "Алия", role: "child", avatar: "🦊", balance: 4200 },
  { id: "c2", name: "Тимур", role: "child", avatar: "🐻", balance: 1350 },
];

let n = 0;
const tx = (t: Omit<Transaction, "id">): Transaction => ({ id: `t${++n}`, ...t });

export const initialTransactions: Transaction[] = [
  tx({ userId: "p1", amount: 420000, type: "income", category: "Зарплата", description: "Зарплата", createdAt: daysAgo(20) }),
  tx({ userId: "p2", amount: 380000, type: "income", category: "Зарплата", description: "Зарплата", createdAt: daysAgo(18) }),
  tx({ userId: "p2", amount: 45000, type: "income", category: "Подработка", description: "Ремонт ноутбука", createdAt: daysAgo(6) }),
  tx({ userId: "p1", amount: 38500, type: "expense", category: "Продукты", description: "Magnum", createdAt: daysAgo(15) }),
  tx({ userId: "p1", amount: 27200, type: "expense", category: "Продукты", description: "Базар", createdAt: daysAgo(8) }),
  tx({ userId: "p2", amount: 52000, type: "expense", category: "Коммуналка", description: "Свет, вода, газ", createdAt: daysAgo(14) }),
  tx({ userId: "p2", amount: 18000, type: "expense", category: "Транспорт", description: "Бензин", createdAt: daysAgo(10) }),
  tx({ userId: "p1", amount: 24000, type: "expense", category: "Развлечения", description: "Кино всей семьёй", createdAt: daysAgo(5) }),
  tx({ userId: "p1", amount: 9800, type: "expense", category: "Здоровье", description: "Аптека", createdAt: daysAgo(3) }),
  tx({ userId: "p1", amount: 3000, type: "expense", category: "Карманные деньги", description: "Алия: карманные", createdAt: daysAgo(4) }),
  tx({ userId: "p1", amount: 2000, type: "expense", category: "Карманные деньги", description: "Тимур: карманные", createdAt: daysAgo(4) }),
  // Траты и доходы детей
  tx({ userId: "c1", amount: 3000, type: "income", category: "Карманные деньги", description: "От мамы", createdAt: daysAgo(4) }),
  tx({ userId: "c1", amount: 500, type: "income", category: "Награда за задание", description: "Убрать в комнате", createdAt: daysAgo(2) }),
  tx({ userId: "c1", amount: 800, type: "expense", category: "Сладости", description: "Мороженое", createdAt: daysAgo(3) }),
  tx({ userId: "c1", amount: 1500, type: "expense", category: "Кино", description: "Мультфильм с подругой", createdAt: daysAgo(9) }),
  tx({ userId: "c1", amount: 1200, type: "expense", category: "Подарки", description: "Открытка для бабушки", createdAt: daysAgo(12) }),
  tx({ userId: "c1", amount: 400, type: "expense", category: "Сладости", description: "Шоколадка", createdAt: daysAgo(1) }),
  tx({ userId: "c2", amount: 2000, type: "income", category: "Карманные деньги", description: "От мамы", createdAt: daysAgo(4) }),
  tx({ userId: "c2", amount: 650, type: "expense", category: "Сладости", description: "Жвачка и сок", createdAt: daysAgo(2) }),
  tx({ userId: "c2", amount: 2500, type: "expense", category: "Игрушки", description: "Машинка", createdAt: daysAgo(11) }),
];

export const initialGoals: Goal[] = [
  { id: "g1", childId: "c1", title: "Велосипед", emoji: "🚲", targetAmount: 60000, currentAmount: 23500, status: "active", interestRate: 2, interestEarnedTotal: 1840 },
  { id: "g2", childId: "c1", title: "Наушники", emoji: "🎧", targetAmount: 15000, currentAmount: 4000, status: "active", interestRate: null, interestEarnedTotal: 0 },
  { id: "g3", childId: "c2", title: "Лего", emoji: "🧱", targetAmount: 25000, currentAmount: 6200, status: "active", interestRate: 2, interestEarnedTotal: 310 },
];

export const initialTasks: Task[] = [
  { id: "k1", assignedTo: "c1", title: "Убрать в комнате", reward: 500, status: "completed" },
  { id: "k2", assignedTo: "c1", title: "Помыть посуду после ужина", reward: 300, status: "pending_approval" },
  { id: "k3", assignedTo: "c1", title: "Прочитать 20 страниц книги", reward: 700, status: "open" },
  { id: "k4", assignedTo: "c2", title: "Полить цветы", reward: 200, status: "pending_approval" },
  { id: "k5", assignedTo: "c2", title: "Выучить таблицу умножения на 7", reward: 1000, status: "open" },
  { id: "k6", assignedTo: "c2", title: "Вынести мусор", reward: 150, status: "open" },
];

export const initialAllowances: Allowance[] = [
  { childId: "c1", amount: 3000, frequency: "weekly", dayOfWeek: 1, autoSavePercent: 20, goalId: "g1", isActive: true },
  { childId: "c2", amount: 2000, frequency: "weekly", dayOfWeek: 1, autoSavePercent: 10, goalId: "g3", isActive: true },
];
