"use client";

import dynamic from "next/dynamic";
import { StoreProvider } from "@/lib/store";

// Моковые данные строятся от текущей даты, поэтому прототип рендерится только в браузере.
const AppShell = dynamic(() => import("@/components/app-shell").then((m) => m.AppShell), {
  ssr: false,
  loading: () => <div className="grid min-h-dvh place-items-center text-neutral-400">Загрузка…</div>,
});

export default function Home() {
  return (
    <StoreProvider>
      <AppShell />
    </StoreProvider>
  );
}
