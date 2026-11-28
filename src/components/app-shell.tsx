"use client";

import { useState } from "react";
import { History, House, ListChecks, PiggyBank, Repeat, ShoppingBag, Star, Wallet, type LucideIcon } from "lucide-react";
import { ChildGoals, ChildHome, ChildSpend, ChildTasks } from "@/components/child/screens";
import { ParentAllowances, ParentHistory, ParentHome, ParentTasks } from "@/components/parent/screens";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

type ParentScreen = "home" | "tasks" | "allowances" | "history";
type ChildScreen = "home" | "goals" | "tasks" | "spend";

const PARENT_NAV: { id: ParentScreen; label: string; icon: LucideIcon }[] = [
  { id: "home", label: "Главная", icon: House },
  { id: "tasks", label: "Задания", icon: ListChecks },
  { id: "allowances", label: "Выплаты", icon: Repeat },
  { id: "history", label: "История", icon: History },
];

const CHILD_NAV: { id: ChildScreen; label: string; icon: LucideIcon }[] = [
  { id: "home", label: "Кошелёк", icon: Wallet },
  { id: "goals", label: "Копилки", icon: PiggyBank },
  { id: "tasks", label: "Задания", icon: Star },
  { id: "spend", label: "Трата", icon: ShoppingBag },
];

export function AppShell() {
  const { viewer, setViewer, children, members, toast, tasks } = useStore();
  const [parentScreen, setParentScreen] = useState<ParentScreen>("home");
  const [childScreen, setChildScreen] = useState<ChildScreen>("home");
  const isChild = viewer.role === "child";
  const pendingCount = tasks.filter((t) => t.status === "pending_approval").length;
  const parents = members.filter((m) => m.role === "parent");

  const nav = isChild ? CHILD_NAV : PARENT_NAV;
  const current = isChild ? childScreen : parentScreen;
  const go = (id: string) => {
    if (isChild) setChildScreen(id as ChildScreen);
    else setParentScreen(id as ParentScreen);
    window.scrollTo({ top: 0 });
  };

  return (
    <div className={cn("min-h-dvh", isChild ? "bg-violet-50" : "bg-neutral-50")}>
      {/* Переключатель «кто сейчас пользуется» — без входа и паролей, данные общие для этого браузера */}
      <div className="sticky top-0 z-30 border-b bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-md items-center gap-2 overflow-x-auto px-4 py-2 text-sm">
          <span className="shrink-0 text-xs font-medium tracking-wide text-neutral-400 uppercase">Кто:</span>
          {[...parents.slice(0, 1), ...children].map((m) => {
            const active = viewer.memberId === m.id;
            return (
              <button
                key={m.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setViewer({ role: m.role, memberId: m.id });
                  window.scrollTo({ top: 0 });
                }}
                className={cn(
                  "flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 font-medium transition",
                  active ? "border-neutral-900 bg-neutral-900 text-white" : "border-neutral-200 bg-white",
                )}
              >
                <span>{m.avatar}</span>
                {m.role === "parent" ? "Родитель" : m.name}
              </button>
            );
          })}
        </div>
      </div>

      <main className="mx-auto max-w-md px-4 pt-5 pb-28">
        {isChild ? (
          <div key={viewer.memberId}>
            {childScreen === "home" && <ChildHome goTo={go} />}
            {childScreen === "goals" && <ChildGoals />}
            {childScreen === "tasks" && <ChildTasks />}
            {childScreen === "spend" && <ChildSpend onDone={() => go("home")} />}
          </div>
        ) : (
          <>
            {parentScreen === "home" && <ParentHome />}
            {parentScreen === "tasks" && <ParentTasks />}
            {parentScreen === "allowances" && <ParentAllowances />}
            {parentScreen === "history" && <ParentHistory />}
          </>
        )}
      </main>

      {toast && (
        <div className="fixed inset-x-0 bottom-24 z-50 flex justify-center px-4" role="status" aria-live="polite">
          <div className="max-w-md rounded-full bg-neutral-900 px-4 py-2.5 text-center text-sm font-medium text-white shadow-lg">{toast}</div>
        </div>
      )}

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t bg-white pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto grid max-w-md grid-cols-4">
          {nav.map((item) => {
            const Icon = item.icon;
            const active = current === item.id;
            const badge = !isChild && item.id === "tasks" && pendingCount > 0 ? pendingCount : null;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => go(item.id)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex h-16 flex-col items-center justify-center gap-1 text-xs font-medium transition",
                  active ? (isChild ? "text-violet-700" : "text-neutral-900") : "text-neutral-400",
                )}
              >
                <Icon className="size-6" strokeWidth={active ? 2.4 : 1.8} />
                {item.label}
                {badge && (
                  <span className="absolute top-2 left-1/2 ml-2 grid min-w-5 place-items-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
