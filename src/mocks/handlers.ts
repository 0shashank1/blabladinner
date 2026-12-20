import { http, HttpResponse } from "msw";

export const handlers = [
  http.get("/api/v1/dinners/search", () => {
    return HttpResponse.json({
      items: [],
      nextCursor: null,
    });
  }),
];
