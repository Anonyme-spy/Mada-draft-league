import { describe, expect, it } from "vitest";
import {
  DRAFTBOT_SIGNATURE_HEADER,
  DRAFTBOT_TIMESTAMP_HEADER,
  isDraftBotTimestampFresh,
  parseDraftBotPayload,
  safeEqual,
  signDraftBotBody,
  verifyDraftBotSignature,
} from "../lib/webhook/draftbot";

const SECRET = "test-draftbot-secret-value";
const BODY = Buffer.from(
  JSON.stringify({
    version: 1,
    event: "sheet_changed",
    pool: "A",
    sent_at: "2026-12-28T06:00:10Z",
  }),
  "utf8"
);
const NOW = 1_766_901_610;

function makeHeaders(timestamp: string, signature: string): Headers {
  const headers = new Headers();
  headers.set(DRAFTBOT_TIMESTAMP_HEADER, timestamp);
  headers.set(DRAFTBOT_SIGNATURE_HEADER, signature);
  return headers;
}

describe("safeEqual", () => {
  it("compares strings in constant time regardless of length", () => {
    expect(safeEqual("sha256=abc", "sha256=abc")).toBe(true);
    expect(safeEqual("", "")).toBe(true);
    expect(safeEqual("sha256=abc", "sha256=abd")).toBe(false);
    expect(safeEqual("sha256=abc", "sha256=abcd")).toBe(false);
  });
});

describe("verifyDraftBotSignature", () => {
  it("accepts a valid HMAC-SHA256 signature within 5 minutes", () => {
    const ts = String(NOW);
    const sig = signDraftBotBody(SECRET, ts, BODY);
    expect(verifyDraftBotSignature(SECRET, makeHeaders(ts, sig), BODY, NOW)).toBe(true);
    expect(
      verifyDraftBotSignature(SECRET, makeHeaders(String(NOW - 300), signDraftBotBody(SECRET, String(NOW - 300), BODY)), BODY, NOW)
    ).toBe(true);
  });

  it("rejects missing secret, wrong secret, or tampered body", () => {
    const ts = String(NOW);
    const sig = signDraftBotBody(SECRET, ts, BODY);
    expect(verifyDraftBotSignature(undefined, makeHeaders(ts, sig), BODY, NOW)).toBe(false);
    expect(verifyDraftBotSignature("", makeHeaders(ts, sig), BODY, NOW)).toBe(false);
    expect(verifyDraftBotSignature("wrong-secret", makeHeaders(ts, sig), BODY, NOW)).toBe(false);
    expect(
      verifyDraftBotSignature(SECRET, makeHeaders(ts, sig), Buffer.from('{"pool":"B"}'), NOW)
    ).toBe(false);
  });

  it("rejects stale, future, missing, or non-digit timestamps", () => {
    const oldTs = String(NOW - 301);
    const futureTs = String(NOW + 301);
    expect(
      verifyDraftBotSignature(SECRET, makeHeaders(oldTs, signDraftBotBody(SECRET, oldTs, BODY)), BODY, NOW)
    ).toBe(false);
    expect(
      verifyDraftBotSignature(SECRET, makeHeaders(futureTs, signDraftBotBody(SECRET, futureTs, BODY)), BODY, NOW)
    ).toBe(false);
    expect(
      verifyDraftBotSignature(SECRET, makeHeaders("abc", signDraftBotBody(SECRET, "abc", BODY)), BODY, NOW)
    ).toBe(false);
    expect(
      verifyDraftBotSignature(SECRET, makeHeaders("", "sha256=deadbeef"), BODY, NOW)
    ).toBe(false);
  });
});

describe("isDraftBotTimestampFresh", () => {
  it("accepts digits-only timestamps within 5 minutes", () => {
    expect(isDraftBotTimestampFresh(makeHeaders(String(NOW), ""), NOW)).toBe(true);
    expect(isDraftBotTimestampFresh(makeHeaders(String(NOW - 300), ""), NOW)).toBe(true);
    expect(isDraftBotTimestampFresh(makeHeaders(String(NOW + 300), ""), NOW)).toBe(true);
  });

  it("rejects missing, non-digit, stale, or future timestamps", () => {
    expect(isDraftBotTimestampFresh(new Headers(), NOW)).toBe(false);
    expect(isDraftBotTimestampFresh(makeHeaders("abc", ""), NOW)).toBe(false);
    expect(isDraftBotTimestampFresh(makeHeaders(String(NOW - 301), ""), NOW)).toBe(false);
    expect(isDraftBotTimestampFresh(makeHeaders(String(NOW + 301), ""), NOW)).toBe(false);
  });
});

describe("parseDraftBotPayload", () => {
  it("extracts expected fields from valid JSON and rejects invalid JSON", () => {
    expect(parseDraftBotPayload(BODY)).toEqual({
      version: 1,
      event: "sheet_changed",
      pool: "A",
      sent_at: "2026-12-28T06:00:10Z",
    });
    expect(parseDraftBotPayload(Buffer.from("{bad"))).toBeNull();
    expect(parseDraftBotPayload(Buffer.from(""))).toBeNull();
    expect(parseDraftBotPayload(Buffer.from("[]"))).toBeNull();
  });
});
