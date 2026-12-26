import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { refreshLeagueData } from "@/lib/league/revalidate";

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function isAuthorized(request: Request): boolean {
  const authHeader = request.headers.get("authorization");
  const provided = authHeader?.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : null;
  if (!provided) return false;

  const secrets = [process.env.REVALIDATE_SECRET, process.env.CRON_SECRET]
    .map((value) => value?.trim())
    .filter((value): value is string => Boolean(value));

  return secrets.some((secret) => safeEqual(provided, secret));
}

export async function POST(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const data = await refreshLeagueData();

  return NextResponse.json({
    revalidated: true,
    source: data.source,
    updatedAt: data.updatedAt,
    timestamp: new Date().toISOString(),
  });
}
