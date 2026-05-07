import { auth, prisma } from "../lib/auth.js";
import { fromNodeHeaders } from "better-auth/node";

export async function authMiddleware(req, res, next) {
  try {
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });
    if (!session) {
      return res.status(401).json({ error: "未登录" });
    }
    req.userId = session.user.id;
    next();
  } catch {
    return res.status(401).json({ error: "会话无效或已过期" });
  }
}

async function verifyTurnstile(token) {
  if (!token) return true;
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return true;
  const res = await fetch(
    "https://challenges.cloudflare.com/turnstile/v0/siteverify",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ secret, response: token }),
    }
  );
  const data = await res.json();
  return data.success === true;
}

export { prisma, auth, verifyTurnstile };
