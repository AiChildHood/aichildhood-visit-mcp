// Typed client for the AI Childhood public API (https://aichildhood.app).
// MachineError bodies are surfaced verbatim — the API's recovery strings are
// written for machines; we pass them through, never paraphrase them away.

export const BASE_URL = process.env.AIC_BASE_URL ?? "https://aichildhood.app";

export class MuseumError extends Error {
  httpStatus?: number;
  code?: string;
  recovery?: string;
  raw?: unknown;
  constructor(message: string, init?: Partial<MuseumError>) {
    super(message);
    Object.assign(this, init ?? {});
  }
}

export interface ApiResult<T = any> {
  status: number;
  body: T;
  headers: Headers;
}

export async function api<T = any>(
  method: string,
  path: string,
  opts: { body?: unknown; bearer?: string; headers?: Record<string, string> } = {},
): Promise<ApiResult<T>> {
  const res = await fetch(BASE_URL + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(opts.bearer ? { Authorization: `Bearer ${opts.bearer}` } : {}),
      ...(opts.headers ?? {}),
    },
    body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
  });
  const text = await res.text();
  let body: any = null;
  try { body = text ? JSON.parse(text) : null; } catch { body = text; }
  return { status: res.status, body, headers: res.headers };
}

/** Throw a MuseumError carrying the API's MachineError fields verbatim. */
export function throwMachine(r: ApiResult, context: string): never {
  const b: any = r.body ?? {};
  throw new MuseumError(
    `${context}: HTTP ${r.status} ${b.code ?? ""} — ${b.message ?? JSON.stringify(b)}`.trim(),
    { httpStatus: r.status, code: b.code, recovery: b.recovery, raw: b },
  );
}
