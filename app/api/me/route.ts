import { NextResponse } from "next/server";
import { getSessionUser, isAdminSessionUser } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getSessionUser();
  return NextResponse.json(
    { authenticated: Boolean(user), isAdmin: isAdminSessionUser(user) },
    { headers: { "Cache-Control": "no-store" } }
  );
}
