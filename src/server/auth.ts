import os from "node:os";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { username } from "better-auth/plugins";
import { db } from "@/db";
import * as schema from "@/db/schema";

const NINETY_DAYS_IN_SECONDS = 60 * 60 * 24 * 90;
const ONE_DAY_IN_SECONDS = 60 * 60 * 24;

function getTrustedOrigins(): string[] {
  const origins = new Set<string>([
    process.env.BETTER_AUTH_URL ?? "http://localhost:3000",
    "http://localhost:3000",
    "http://127.0.0.1:3000",
  ]);
  if (process.env.NODE_ENV !== "production") {
    const port = process.env.PORT ?? "3000";
    for (const entries of Object.values(os.networkInterfaces())) {
      for (const entry of entries ?? []) {
        if (entry.family === "IPv4" && !entry.internal) {
          origins.add(`http://${entry.address}:${port}`);
        }
      }
    }
  }
  return Array.from(origins);
}

export const auth = betterAuth({
  baseURL: process.env.BETTER_AUTH_URL ?? "http://localhost:3000",
  trustedOrigins: getTrustedOrigins(),
  secret:
    process.env.BETTER_AUTH_SECRET ??
    "pusula-dev-fallback-secret-change-in-production-32chars",
  database: drizzleAdapter(db, {
    provider: "pg",
    usePlural: true,
    schema,
  }),
  emailAndPassword: {
    enabled: true,
    disableSignUp: true,
    minPasswordLength: 6,
    maxPasswordLength: 128,
  },
  session: {
    expiresIn: NINETY_DAYS_IN_SECONDS,
    updateAge: ONE_DAY_IN_SECONDS,
    cookieCache: {
      enabled: true,
      maxAge: 60 * 5,
    },
  },
  user: {
    additionalFields: {
      role: {
        type: "string",
        required: true,
        defaultValue: "viewer",
        input: false,
      },
    },
  },
  plugins: [
    username({
      minUsernameLength: 2,
      maxUsernameLength: 32,
    }),
    nextCookies(),
  ],
});

export async function hashPasswordForAccount(plainPassword: string): Promise<string> {
  const ctx = await auth.$context;
  return ctx.password.hash(plainPassword);
}
