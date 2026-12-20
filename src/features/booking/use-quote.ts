"use client";

import { useEffect, useState } from "react";
import type { components } from "@/lib/api/schema";

export type Quote = components["schemas"]["QuoteResponse"];

export function useQuote(dinnerId: string | undefined, slots: number, enabled = true) {
  const [quote, setQuote] = useState<Quote | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<unknown>(null);

  useEffect(() => {
    if (!dinnerId || !enabled) return;
    const controller = new AbortController();
    const t = window.setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/v1/dinners/${dinnerId}/quotes`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ slots }),
          signal: controller.signal,
        });
        const data = await res.json().catch(() => null);
        if (!res.ok) throw data ?? { title: "Couldn't load quote", status: res.status };
        setQuote(data as Quote);
      } catch (e: unknown) {
        if (e instanceof DOMException && e.name === "AbortError") return;
        setError(e);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 250);
    return () => { controller.abort(); window.clearTimeout(t); };
  }, [dinnerId, slots, enabled]);

  const refresh = async () => {
    if (!dinnerId) return null;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/v1/dinners/${dinnerId}/quotes`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ slots }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw data ?? { title: "Couldn't load quote", status: res.status };
      setQuote(data as Quote);
      return data as Quote;
    } catch (e) {
      setError(e);
      return null;
    } finally {
      setLoading(false);
    }
  };

  return { quote, loading, error, refresh };
}
