import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { revalidateLeagueData } from "@/lib/league/revalidate";

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export async function POST(request: Request) {
  const secret = process.env.REVALIDATE_SECRET?.trim();
  const authHeader = request.headers.get("authorization");
  const provided = authHeader?.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : null;

  if (!secret || !provided || !safeEqual(provided, secret)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  revalidateLeagueData();

  return NextResponse.json({
    revalidated: true,
    timestamp: new Date().toISOString(),
  });
}
