import { createNeonAuth } from "@neon/auth/next/server";
import { getNeonAuthConfig } from "@/lib/auth/config";

const config = getNeonAuthConfig();

export const auth = createNeonAuth({
  baseUrl: config.baseUrl,
  cookies: {
    secret: config.cookieSecret,
    sameSite: config.sameSite,
  },
});
