import { Suspense, type ReactNode } from "react";
import { Header } from "./header";
import { MobileTabBar } from "./mobile-tab-bar";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-bg pb-20 md:pb-0">
      <Suspense fallback={<div className="h-16 border-b border-separator bg-bg" />}>
        <Header />
      </Suspense>
      {children}
      <Suspense fallback={null}>
        <MobileTabBar />
      </Suspense>
    </div>
  );
}
