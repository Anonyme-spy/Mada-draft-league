import { NextResponse } from "next/server";
import { revalidateLeagueData } from "@/lib/league/revalidate";

export async function POST(request: Request) {
  const secret = process.env.REVALIDATE_SECRET?.trim();
  const authHeader = request.headers.get("authorization");
  const bearer = authHeader?.startsWith("Bearer ") ? authHeader.slice(7).trim() : null;
  const urlSecret = new URL(request.url).searchParams.get("secret")?.trim();
  const provided = bearer ?? urlSecret;

  if (!secret || provided !== secret) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  revalidateLeagueData();

  return NextResponse.json({
    revalidated: true,
    timestamp: new Date().toISOString(),
  });
}
