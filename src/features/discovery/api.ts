"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { hasLocation, toApiSearchParams, type SearchFilters } from "./search-params";

export function useDinnerSearch(filters: SearchFilters) {
  const enabled = hasLocation(filters);
  return useQuery({
    queryKey: ["discovery", "searchDinners", filters],
    enabled,
    queryFn: async () => {
      if (!hasLocation(filters)) return null;
      const { data, error } = await api.GET("/api/v1/discovery/dinners", {
        params: { query: toApiSearchParams(filters) },
      });
      if (error) throw error;
      return data;
    },
    placeholderData: (prev) => prev,
  });
}
