import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import nodemailer from "nodemailer";
import { getAuthDb } from "@/lib/db";
import { getServerEnv } from "@/lib/env";

function createTransporter() {
  const env = getServerEnv();
  return nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_SECURE,
    auth:
      env.SMTP_USER && env.SMTP_PASS
        ? { user: env.SMTP_USER, pass: env.SMTP_PASS }
        : undefined,
  });
}

function createAuth() {
  const env = getServerEnv();
  const authDb = getAuthDb();

  const normalizeOrigin = (value?: string) =>
    value ? value.trim().replace(/\/+$/, "") : "";

  const originSet = new Set<string>();
  for (const candidate of [
    normalizeOrigin(env.TRUSTED_APP_ORIGIN),
    normalizeOrigin(env.BETTER_AUTH_URL),
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "",
    process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "",
  ]) {
    if (candidate) originSet.add(candidate);
  }

  if (
    env.NODE_ENV !== "production" ||
    env.TRUSTED_APP_ORIGIN.startsWith("http://localhost:")
  ) {
    originSet.add(
      normalizeOrigin(
        env.TRUSTED_APP_ORIGIN.replace("http://localhost:", "http://127.0.0.1:")
      )
    );
  }

  const trustedOrigins = Array.from(originSet);

  return betterAuth({
    database: prismaAdapter(authDb, {
      provider: "postgresql",
    }),
    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.BETTER_AUTH_URL,
    trustedOrigins,
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: false, // Verification & resend supported; enforced on protected writes as needed
      minPasswordLength: 8,
      maxPasswordLength: 128,
      sendResetPassword: async ({ user, url }) => {
        const transporter = createTransporter();
        await transporter.sendMail({
          from: env.EMAIL_FROM,
          to: user.email,
          subject: "Reset your Margam password",
          text: `Reset your Margam password by opening: ${url}`,
        });
      },
    },
    emailVerification: {
      sendOnSignUp: false,
      sendVerificationEmail: async ({ user, url }) => {
        const transporter = createTransporter();
        await transporter.sendMail({
          from: env.EMAIL_FROM,
          to: user.email,
          subject: "Verify your Margam account",
          text: `Verify your Margam email address by opening: ${url}`,
        });
      },
    },
    session: {
      expiresIn: 60 * 60 * 24 * 7, // 7 days
      updateAge: 60 * 60 * 24, // 24 hours
      cookieCache: {
        enabled: true,
        maxAge: 60 * 5, // 5-minute signed cookie cache to avoid extra DB roundtrips per page
      },
    },
    rateLimit: {
      enabled:
        !env.BETTER_AUTH_URL.includes("localhost") &&
        !env.BETTER_AUTH_URL.includes("127.0.0.1"),
      window: 60,
      max: 30,
    },
    advanced: {
      useSecureCookies: env.BETTER_AUTH_URL.startsWith("https://"),
      cookiePrefix: "margam",
    },
    socialProviders:
      env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET
        ? {
            google: {
              clientId: env.GOOGLE_CLIENT_ID,
              clientSecret: env.GOOGLE_CLIENT_SECRET,
            },
          }
        : undefined,
  });
}

type MargamAuth = ReturnType<typeof createAuth>;
let cachedAuth: MargamAuth | null = null;

export function getAuth(): MargamAuth {
  if (!cachedAuth) {
    cachedAuth = createAuth();
  }
  return cachedAuth;
}
