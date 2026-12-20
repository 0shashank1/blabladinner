import type { ReactNode } from "react";
import { Header } from "./header";
import { MobileTabBar } from "./mobile-tab-bar";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-bg pb-20 md:pb-0">
      <Header />
      {children}
      <MobileTabBar />
    </div>
  );
}
