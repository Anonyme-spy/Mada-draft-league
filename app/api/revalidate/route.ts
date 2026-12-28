import { after, NextResponse } from "next/server";
import { refreshLeagueData } from "@/lib/league/revalidate";
import {
  hasDraftBotHeaders,
  isDraftBotTimestampFresh,
  parseDraftBotPayload,
  safeEqual,
  verifyDraftBotSignature,
} from "@/lib/webhook/draftbot";

function isBearerAuthorized(request: Request): boolean {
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
  if (hasDraftBotHeaders(request.headers)) {
    const secret = process.env.DRAFTBOT_WEBHOOK_SECRET?.trim();
    if (!secret || !isDraftBotTimestampFresh(request.headers)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const rawBody = Buffer.from(await request.arrayBuffer());
    if (!verifyDraftBotSignature(secret, request.headers, rawBody)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const payload = parseDraftBotPayload(rawBody);

    // Respond 2xx immediately (< 10s contract) and refresh the whole sheet after responding.
    after(async () => {
      try {
        await refreshLeagueData();
      } catch (error) {
        console.error("[DraftBot webhook] Background refresh failed:", error);
      }
    });

    return NextResponse.json({
      accepted: true,
      event: payload?.event ?? null,
      pool: payload?.pool ?? null,
      timestamp: new Date().toISOString(),
    });
  }

  if (!isBearerAuthorized(request)) {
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
