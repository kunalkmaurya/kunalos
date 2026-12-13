import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { getPool } from "@/db/pool";
import { sendAuthEmail } from "@/lib/email";

const googleClientId = process.env.GOOGLE_CLIENT_ID?.trim();
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();

function vercelOrigin(host: string | undefined): string | undefined {
  const trimmed = host?.trim();
  return trimmed ? `https://${trimmed}` : undefined;
}

export const auth = betterAuth({
  database: getPool(),
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL:
    process.env.BETTER_AUTH_URL ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    vercelOrigin(process.env.VERCEL_PROJECT_PRODUCTION_URL) ||
    vercelOrigin(process.env.VERCEL_URL) ||
    "http://localhost:3000",
  trustedOrigins(request) {
    const origins = [
      process.env.BETTER_AUTH_URL,
      process.env.NEXT_PUBLIC_SITE_URL,
      vercelOrigin(process.env.VERCEL_URL),
      vercelOrigin(process.env.VERCEL_BRANCH_URL),
      vercelOrigin(process.env.VERCEL_PROJECT_PRODUCTION_URL),
    ].filter((v): v is string => Boolean(v));
    if (process.env.NODE_ENV !== "production" && request) {
      const origin = request.headers.get("origin");
      if (origin && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
        origins.push(origin);
      }
    }
    return origins;
  },
  ...(googleClientId && googleClientSecret
    ? {
        socialProviders: {
          google: {
            clientId: googleClientId,
            clientSecret: googleClientSecret,
          },
        },
      }
    : {}),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: process.env.REQUIRE_EMAIL_VERIFICATION === "true",
    minPasswordLength: 8,
    maxPasswordLength: 128,
    async sendResetPassword({ user, url }) {
      await sendAuthEmail({
        to: user.email,
        subject: "Reset your Learning Tracker password",
        text: `Reset your password using this link: ${url}`,
      });
    },
  },
  emailVerification: {
    sendOnSignUp: true,
    autoSignInAfterVerification: true,
    async sendVerificationEmail({ user, url }) {
      await sendAuthEmail({
        to: user.email,
        subject: "Verify your Learning Tracker email",
        text: `Verify your email address using this link: ${url}`,
      });
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 days
    updateAge: 60 * 60 * 24, // refresh daily
  },
  rateLimit: {
    enabled: true,
    window: 60,
    max: 30,
  },
  plugins: [nextCookies()],
});
