import type { Allowance, Frequency } from "./types";

export function tenge(amount: number): string {
  return new Intl.NumberFormat("ru-RU").format(Math.round(amount)) + " ₸";
}

export function shortDate(iso: string): string {
  return new Date(iso).toLocaleDateString("ru-RU", { day: "numeric", month: "short" });
}

export const WEEKDAYS = ["", "понедельник", "вторник", "среда", "четверг", "пятница", "суббота", "воскресенье"];
export const WEEKDAYS_SHORT = ["", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];

export const FREQUENCY_LABEL: Record<Frequency, string> = {
  weekly: "Каждую неделю",
  biweekly: "Раз в 2 недели",
  monthly: "Раз в месяц",
};

/** Дней до ближайшего дня выплаты (0 — сегодня). Упрощённо для прототипа. */
export function daysUntilPayout(a: Allowance, now = new Date()): number {
  const today = now.getDay() === 0 ? 7 : now.getDay();
  const diff = (a.dayOfWeek - today + 7) % 7;
  if (a.frequency === "monthly") return diff + 21;
  if (a.frequency === "biweekly") return diff + 7;
  return diff;
}

export function daysWord(n: number): string {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return "день";
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return "дня";
  return "дней";
}

export function isThisMonth(iso: string, now = new Date()): boolean {
  const d = new Date(iso);
  return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
}

/**
 * Прогноз копилки по неделям: с процентами (сложный процент, округление вниз
 * до целых тенге, как в SPEC) и без процентов. weeklyDeposit — авто-пополнение.
 */
export function projectGoal(start: number, ratePercent: number, weeklyDeposit: number, weeks: number) {
  const points: { week: number; withInterest: number; without: number }[] = [];
  let withI = start;
  let fraction = 0;
  let without = start;
  for (let w = 0; w <= weeks; w++) {
    points.push({ week: w, withInterest: withI, without });
    const exact = (withI * ratePercent) / 100 + fraction;
    const whole = Math.floor(exact);
    fraction = exact - whole;
    withI += whole + weeklyDeposit;
    without += weeklyDeposit;
  }
  return points;
}
