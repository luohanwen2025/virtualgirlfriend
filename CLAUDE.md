# CLAUDE.md

## Project Overview

**virtualgirlfriend（心语）** — 虚拟女友网页聊天应用。三个角色（念念/凌霜/晓柔），用户选择后进入微信风格聊天界面。

完整产品 SPEC：`~/.claude/plans/spec-1-2-partitioned-lake.md`

## Tech Stack

| 层 | 技术 |
|---|------|
| 前端 | React 19 + Vite 6 + TailwindCSS（`frontend/`） |
| 后端 | Node.js + Express ESM（`backend/`） |
| 数据库 | Neon PostgreSQL + Prisma ORM |
| 存储 | Cloudflare R2（图片/语音永久链接） |
| AI LLM | doubao-seed-character（火山引擎） |
| AI 图像 | doubao-seedream-5（火山引擎） |
| AI TTS | qwen3-tts-flash（阿里 DashScope） |
| 认证 | BetterAuth（邮箱/密码 + Google OAuth + 用户名）+ Cloudflare TURNSTILE |
| 邮件 | Resend |

## Development Commands

```bash
# 后端（在 backend/ 目录下）
npm run dev          # nodemon 启动开发服务器（端口 3001）
npm run start        # 生产启动
npm run db:push      # 推送 Prisma schema 到数据库
npm run db:generate  # 生成 Prisma Client
npm run db:studio    # 打开 Prisma Studio

# 前端（在 frontend/ 目录下）
npm run dev          # Vite 开发服务器（端口 5174，代理 /api → 3001）
npm run build        # 生产构建
```

## Architecture

### 后端路由

| 路由 | 文件 | 说明 |
|------|------|------|
| `/api/auth` | BetterAuth handler（`lib/auth.js`） | 注册、登录、Google OAuth、会话管理 |
| `/api/characters` | `routes/characters.js` | 角色列表、角色详情 |
| `/api/chat` | `routes/chat.js` | 会话管理、SSE 流式聊天、TTS、图片任务 |
| `/api/images` | `routes/images.js` | 图片生成状态轮询 |
| `/api/email` | `routes/email.js` | 情书邮件发送 |

### 后端服务

| 服务 | 文件 | 说明 |
|------|------|------|
| `llm.js` | streamChat() | SSE 流式调用 doubao-seed-character |
| `tts.js` | generateTTS() | qwen3-tts-flash → 临时音频 URL → 下载 → R2 |
| `imageGen.js` | processImageTask() | doubao-seedream-5 → 临时图片 URL → 下载 → R2 |
| `r2.js` | uploadToR2(), generateKey() | Cloudflare R2 上传 |
| `profile.js` | extractUserProfile(), analyzeAffection() | 用户画像提取、好感度分析 |
| `email.js` | sendLoveLetter() | Resend 发送情书 |
| `seedCharacters.js` | CHARACTERS | 三个角色的完整设定数据 |

### 前端页面

| 页面 | 文件 | 路由 |
|------|------|------|
| 登录/注册 | `LoginPage.jsx` | `/login` |
| 角色选择 | `CharacterSelectPage.jsx` | `/select` |
| 聊天 | `ChatPage.jsx` | `/chat?conv=<id>` |

### SSE 事件流（聊天核心）

```
前端 POST /api/chat/conversations/:id/messages
  ← SSE data: { type: 'text', content } × N   （流式文字）
  ← SSE data: { type: 'done', messageId, imageTaskId }  （文字完成，立即显示）
  ← SSE data: { type: 'audio', messageId, audioUrl }     （TTS 异步完成后推送）
  （图片：前端每 3s 轮询 GET /api/images/status/:taskId）
```

### 数据库表（Prisma schema）

`users`, `sessions`, `accounts`, `verifications`, `characters`, `conversations`, `messages`, `user_profiles`, `affection_scores`, `image_tasks`

---

## Behavioral Guidelines

These guidelines bias toward caution over speed. For trivial tasks, use judgment.

### 1. Think Before Coding

**Don't assume. Don't hide confusion. Surface tradeoffs.**

- State assumptions explicitly. If uncertain, ask.
- If multiple interpretations exist, present them — don't pick silently.
- If a simpler approach exists, say so. Push back when warranted.
- If something is unclear, stop. Name what's confusing. Ask.

### 2. Simplicity First

**Minimum code that solves the problem. Nothing speculative.**

- No features beyond what was asked.
- No abstractions for single-use code.
- No "flexibility" or "configurability" that wasn't requested.
- No error handling for impossible scenarios.
- If you write 200 lines and it could be 50, rewrite it.

### 3. Surgical Changes

**Touch only what you must. Clean up only your own mess.**

- Don't "improve" adjacent code, comments, or formatting.
- Don't refactor things that aren't broken.
- Match existing style, even if you'd do it differently.
- Remove imports/variables/functions that YOUR changes made unused.
- Don't remove pre-existing dead code unless asked.

### 4. Goal-Driven Execution

**Define success criteria. Loop until verified.**

Transform tasks into verifiable goals:
- "Add validation" → "Write tests for invalid inputs, then make them pass"
- "Fix the bug" → "Write a test that reproduces it, then make it pass"
- "Refactor X" → "Ensure tests pass before and after"

For multi-step tasks, state a brief plan:
```
1. [Step] → verify: [check]
2. [Step] → verify: [check]
3. [Step] → verify: [check]
```
