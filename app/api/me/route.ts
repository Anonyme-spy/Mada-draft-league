import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth/session";
import { isAdminEmail } from "@/lib/admin/emails";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getSessionUser();
  return NextResponse.json({
    isAdmin: isAdminEmail(user?.email, process.env.ADMIN_EMAILS),
  });
}