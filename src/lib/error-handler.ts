/**
 * Central error handler for all EcoSwap API routes.
 *
 * Error hierarchy (in order of detection):
 *   1. Connection / DNS / timeout  → 200 with empty fallback (silent)
 *   2. Auth / JWT errors           → 401
 *   3. RLS / permission errors     → 403
 *   4. Not found                   → 404
 *   5. Conflict / duplicate        → 409
 *   6. Validation errors           → 422
 *   7. Everything else             → 500 (generic message, logged server-side)
 */

import { NextResponse } from "next/server";

const CONN_CODES = new Set([
  "ENOTFOUND","ECONNREFUSED","ECONNRESET","ETIMEDOUT","ENETUNREACH",
]);

export function isConnectionError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const e = err as any;
  return (
    e.name === "AbortError" ||
    CONN_CODES.has(e.code)  ||
    CONN_CODES.has(e?.cause?.code) ||
    (typeof e.message === "string" && (
      e.message.includes("fetch failed")   ||
      e.message.includes("ENOTFOUND")      ||
      e.message.includes("network error")  ||
      e.message.includes("Failed to fetch")
    ))
  );
}

export type ApiErrorOptions = {
  fallback?: unknown;
  label?: string;
};

export function handleApiError(
  err: unknown,
  { fallback = [], label = "API" }: ApiErrorOptions = {}
): NextResponse {
  if (isConnectionError(err)) {
    return NextResponse.json(fallback, { status: 200 });
  }

  const e       = err as any;
  const message = (e?.message ?? String(err ?? "Unknown error")) as string;
  const code    = e?.code ?? e?.error?.code;

  if (
    e?.__isAuthError || code === "PGRST301" ||
    message.includes("JWT") || message.includes("invalid claim") ||
    message.includes("not authenticated")
  ) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });

  if (
    code === "42501" || message.includes("permission denied") ||
    message.includes("violates row-level") || message.includes("insufficient_privilege")
  ) return NextResponse.json({ error: "Forbidden." }, { status: 403 });

  if (
    code === "PGRST116" || message.includes("not found") || message.includes("no rows")
  ) return NextResponse.json({ error: "Not found." }, { status: 404 });

  if (
    code === "23505" || message.includes("duplicate key") || message.includes("unique constraint")
  ) return NextResponse.json({ error: "Already exists." }, { status: 409 });

  if (
    code === "23502" || code === "23503" || code === "22P02" ||
    message.includes("violates not-null") || message.includes("invalid input syntax")
  ) return NextResponse.json({ error: "Invalid data." }, { status: 422 });

  console.error(`[EcoSwap ${label}]`, message);
  return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
}

export function silentConnError(err: unknown): boolean {
  return isConnectionError(err);
}