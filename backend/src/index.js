import "dotenv/config";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { toNodeHandler } from "better-auth/node";
import { fromNodeHeaders } from "better-auth/node";
import { auth, prisma } from "./lib/auth.js";
import { characterRouter } from "./routes/characters.js";
import { chatRouter } from "./routes/chat.js";
import { imageRouter } from "./routes/images.js";
import { emailRouter } from "./routes/email.js";
import { rateLimit } from "./middleware/rateLimit.js";

const app = express();
const PORT = process.env.PORT || 3001;

app.use(
  cors({
    origin: [
      "http://localhost:5173",
      "http://localhost:5174",
      process.env.FRONTEND_URL,
    ].filter(Boolean),
    credentials: true,
    allowedHeaders: ["Content-Type", "Authorization", "x-captcha-response"],
  })
);

// Custom /me endpoint — must be BEFORE BetterAuth catch-all
app.get("/api/auth/me", async (req, res) => {
  try {
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });
    if (!session) return res.status(401).json({ error: "未登录" });
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        username: true,
        email: true,
        name: true,
        image: true,
        createdAt: true,
      },
    });
    if (!user) return res.status(404).json({ error: "用户不存在" });
    res.json({ user });
  } catch {
    return res.status(401).json({ error: "会话无效或已过期" });
  }
});

// BetterAuth handler MUST be before express.json()
app.all("/api/auth/*", toNodeHandler(auth));

app.use(express.json());
app.use(cookieParser());

app.use("/api/characters", characterRouter);
app.use("/api/chat", chatRouter);
app.use("/api/images", imageRouter);
app.use("/api/email", emailRouter);

app.get("/api/health", (_req, res) => res.json({ status: "ok" }));

app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
