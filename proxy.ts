import { NextResponse, type NextRequest } from "next/server";
import { auth } from "@/lib/auth/server";

const neonProxy = auth.middleware({ loginUrl: "/connexion" });

export default async function proxy(request: NextRequest) {
  const response = await neonProxy(request);
  const location = response.headers.get("location");
  if (!location) {
    return response;
  }

  const redirectUrl = new URL(location, request.url);
  if (
    redirectUrl.pathname !== "/connexion" ||
    redirectUrl.searchParams.has("redirectTo")
  ) {
    return response;
  }

  const redirectTo = request.nextUrl.pathname + request.nextUrl.search;
  if (!redirectTo.startsWith("/") || redirectTo.startsWith("//")) {
    return response;
  }

  redirectUrl.searchParams.set("redirectTo", redirectTo);
  response.headers.set("location", redirectUrl.toString());
  return response;
}

export const config = {
  matcher: ["/compte/:path*", "/admin/:path*"],
};
