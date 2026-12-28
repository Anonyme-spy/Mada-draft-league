import crypto from "node:crypto";

export const DRAFTBOT_MAX_AGE_SECONDS = 300;
export const DRAFTBOT_TIMESTAMP_HEADER = "x-draftbot-timestamp";
export const DRAFTBOT_SIGNATURE_HEADER = "x-draftbot-signature";

export type DraftBotWebhookPayload = {
  version?: number;
  event?: string;
  pool?: string;
  sent_at?: string;
};

export function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function hasDraftBotHeaders(headers: Headers): boolean {
  return (
    headers.has(DRAFTBOT_SIGNATURE_HEADER) ||
    headers.has(DRAFTBOT_TIMESTAMP_HEADER)
  );
}

export function signDraftBotBody(
  secret: string,
  timestamp: string,
  rawBody: Buffer
): string {
  const digest = crypto
    .createHmac("sha256", secret)
    .update(`${timestamp}.`)
    .update(rawBody)
    .digest("hex");
  return `sha256=${digest}`;
}

export function isDraftBotTimestampFresh(
  headers: Headers,
  nowSeconds: number = Date.now() / 1000
): boolean {
  const timestamp = headers.get(DRAFTBOT_TIMESTAMP_HEADER)?.trim() ?? "";
  if (!/^\d+$/.test(timestamp)) return false;
  return Math.abs(nowSeconds - Number(timestamp)) <= DRAFTBOT_MAX_AGE_SECONDS;
}

export function verifyDraftBotSignature(
  secret: string | undefined,
  headers: Headers,
  rawBody: Buffer,
  nowSeconds: number = Date.now() / 1000
): boolean {
  const trimmedSecret = secret?.trim();
  if (!trimmedSecret) return false;
  if (!isDraftBotTimestampFresh(headers, nowSeconds)) return false;

  const timestamp = headers.get(DRAFTBOT_TIMESTAMP_HEADER)!.trim();
  const receivedRaw = headers.get(DRAFTBOT_SIGNATURE_HEADER)?.trim() ?? "";
  if (!receivedRaw) return false;

  return safeEqual(signDraftBotBody(trimmedSecret, timestamp, rawBody), receivedRaw);
}

export function parseDraftBotPayload(
  rawBody: Buffer
): DraftBotWebhookPayload | null {
  if (rawBody.length === 0) return null;
  try {
    const parsed: unknown = JSON.parse(rawBody.toString("utf8"));
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
      return null;
    }
    const obj = parsed as Record<string, unknown>;
    return {
      version: typeof obj.version === "number" ? obj.version : undefined,
      event: typeof obj.event === "string" ? obj.event : undefined,
      pool: typeof obj.pool === "string" ? obj.pool : undefined,
      sent_at: typeof obj.sent_at === "string" ? obj.sent_at : undefined,
    };
  } catch {
    return null;
  }
}
