import {
  Briefcase,
  Bus,
  Candy,
  Clapperboard,
  Coins,
  Ellipsis,
  Gamepad2,
  Gift,
  HeartPulse,
  Lightbulb,
  PartyPopper,
  PiggyBank,
  Shirt,
  ShoppingCart,
  Sparkles,
  type LucideIcon,
} from "lucide-react";

export interface Category {
  name: string;
  icon: LucideIcon;
  /** Tailwind-классы для плитки иконки */
  tone: string;
}

export const FAMILY_EXPENSE: Category[] = [
  { name: "Продукты", icon: ShoppingCart, tone: "bg-emerald-100 text-emerald-700" },
  { name: "Транспорт", icon: Bus, tone: "bg-sky-100 text-sky-700" },
  { name: "Коммуналка", icon: Lightbulb, tone: "bg-amber-100 text-amber-700" },
  { name: "Развлечения", icon: PartyPopper, tone: "bg-pink-100 text-pink-700" },
  { name: "Здоровье", icon: HeartPulse, tone: "bg-red-100 text-red-700" },
  { name: "Одежда", icon: Shirt, tone: "bg-violet-100 text-violet-700" },
  { name: "Другое", icon: Ellipsis, tone: "bg-neutral-100 text-neutral-700" },
];

export const FAMILY_INCOME: Category[] = [
  { name: "Зарплата", icon: Briefcase, tone: "bg-emerald-100 text-emerald-700" },
  { name: "Подработка", icon: Coins, tone: "bg-amber-100 text-amber-700" },
  { name: "Другое", icon: Ellipsis, tone: "bg-neutral-100 text-neutral-700" },
];

export const CHILD_EXPENSE: Category[] = [
  { name: "Сладости", icon: Candy, tone: "bg-pink-100 text-pink-700" },
  { name: "Игрушки", icon: Gamepad2, tone: "bg-violet-100 text-violet-700" },
  { name: "Кино", icon: Clapperboard, tone: "bg-sky-100 text-sky-700" },
  { name: "Подарки", icon: Gift, tone: "bg-amber-100 text-amber-700" },
  { name: "Другое", icon: Ellipsis, tone: "bg-neutral-100 text-neutral-700" },
];

const SYSTEM: Category[] = [
  { name: "Карманные деньги", icon: Coins, tone: "bg-amber-100 text-amber-700" },
  { name: "Награда за задание", icon: Sparkles, tone: "bg-violet-100 text-violet-700" },
  { name: "Проценты детям", icon: PiggyBank, tone: "bg-emerald-100 text-emerald-700" },
  { name: "Копилка", icon: PiggyBank, tone: "bg-emerald-100 text-emerald-700" },
];

const ALL = [...FAMILY_EXPENSE, ...FAMILY_INCOME, ...CHILD_EXPENSE, ...SYSTEM];

export function categoryOf(name: string): Category {
  return ALL.find((c) => c.name === name) ?? FAMILY_EXPENSE[FAMILY_EXPENSE.length - 1];
}
