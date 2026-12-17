import "server-only";
import { createHash } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { appUrl, env } from "@/lib/env";

/** Client IP from the host's trusted header (Vercel sets x-real-ip; the first x-forwarded-for hop can be faked). */
export function ipHash(req: NextRequest) {
  const ip = req.headers.get("x-real-ip") || req.headers.get("x-vercel-forwarded-for") || "unknown";
  return createHash("sha256").update(env("IP_HASH_SALT") + ip).digest("hex").slice(0, 32);
}

export const isUuid = (s: unknown): s is string =>
  typeof s === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);

/** Blocks cross-site requests to state-changing routes (CSRF). */
export function crossSite(req: NextRequest): NextResponse | null {
  const origin = req.headers.get("origin");
  const allowed = new URL(appUrl()).origin;
  const self = req.nextUrl.origin;
  if (origin && origin !== allowed && origin !== self) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  if (req.method !== "GET" && !(req.headers.get("content-type") || "").includes("application/json")) {
    return NextResponse.json({ error: "unsupported" }, { status: 415 });
  }
  return null;
}

/** Simple in-memory limiter per server instance; a second line of defence after the database limits. */
const hits = new Map<string, number[]>();
export function limited(key: string, max: number, windowMs: number) {
  const now = Date.now();
  const list = (hits.get(key) || []).filter((t) => now - t < windowMs);
  list.push(now);
  hits.set(key, list);
  if (hits.size > 5000) hits.clear();
  return list.length > max;
}

export const json = (data: unknown, status = 200) =>
  NextResponse.json(data, { status, headers: { "cache-control": "no-store" } });
