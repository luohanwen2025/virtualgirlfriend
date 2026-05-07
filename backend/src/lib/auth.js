import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { username } from "better-auth/plugins";
import { captcha } from "better-auth/plugins";
import { PrismaClient } from "@prisma/client";
import { randomUUID } from "crypto";

const prisma = new PrismaClient();

export const auth = betterAuth({
  baseURL: process.env.BETTER_AUTH_URL || "http://localhost:3001",
  trustedOrigins: [
    "http://localhost:5173",
    "http://localhost:5174",
    process.env.FRONTEND_URL,
  ].filter(Boolean),
  advanced: {
    database: {
      generateId: () => randomUUID(),
    },
  },
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 6,
  },
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    },
  },
  plugins: [
    username(),
    captcha({
      provider: "cloudflare-turnstile",
      secretKey: process.env.TURNSTILE_SECRET_KEY,
    }),
  ],
  user: {
    fields: {
      password: "passwordHash",
    },
    additionalFields: {
      turnstileVerified: {
        type: "boolean",
        required: false,
        defaultValue: false,
        input: false,
      },
      lastLogin: {
        type: "date",
        required: false,
        input: false,
      },
    },
  },
  session: {
    expiresIn: 604800,
    updateAge: 86400,
    cookieCache: {
      enabled: true,
      maxAge: 300,
    },
  },
  databaseHooks: {
    user: {
      create: {
        after: async (user) => {
          if (!user.username) {
            const baseName = (user.name || "user")
              .toLowerCase()
              .replace(/[^a-z0-9一-鿿]/g, "");
            let name = baseName || "user";
            for (let i = 0; i < 10; i++) {
              const existing = await prisma.user.findUnique({
                where: { username: name },
              });
              if (!existing) break;
              name = `${baseName}${Math.floor(1000 + Math.random() * 9000)}`;
            }
            await prisma.user.update({
              where: { id: user.id },
              data: { username: name },
            });
          }
        },
      },
    },
  },
});

export { prisma };
