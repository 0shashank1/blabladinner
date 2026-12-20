"use client";

import { useEffect } from "react";

let started = false;

export function MockServiceWorker() {
  useEffect(() => {
    async function start() {
      if (process.env.NEXT_PUBLIC_API_BASE_URL !== "mock" || started) return;
      started = true;
      const { worker } = await import("@/mocks/browser");
      await worker.start({ onUnhandledRequest: "bypass" });
    }
    void start();
  }, []);

  return null;
}
