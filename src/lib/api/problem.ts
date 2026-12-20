export type ProblemDetails = {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  traceId?: string;
  errorCodes?: string[];
  errors?: Record<string, string[]>;
  code?: string;
};

export type AppError = {
  status?: number;
  code?: string;
  title: string;
  detail?: string;
  fieldErrors?: Record<string, string[]>;
  traceId?: string;
};

export function parseProblem(input: unknown): AppError {
  const p = (input ?? {}) as ProblemDetails;
  const code = p.code ?? p.errorCodes?.[0];
  return {
    status: p.status,
    code,
    title: p.title ?? "Something went wrong.",
    detail: p.detail,
    fieldErrors: p.errors,
    traceId: p.traceId,
  };
}
