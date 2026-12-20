import { Suspense, type ReactNode } from "react";
import { Header } from "./header";
import { MobileTabBar } from "./mobile-tab-bar";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-bg pb-20 md:pb-0">
      <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[120] focus:rounded-pill focus:bg-surface focus:px-4 focus:py-3 focus:text-text focus:shadow-[var(--shadow-2)]">
        Skip to content
      </a>
      <Suspense fallback={<div className="h-16 border-b border-separator bg-bg" />}>
        <Header />
      </Suspense>
      <div id="main-content" tabIndex={-1} className="outline-none">{children}</div>
      <Suspense fallback={null}>
        <MobileTabBar />
      </Suspense>
    </div>
  );
}
