# 心语 (Virtual Girlfriend)

AI 虚拟女友智能陪伴聊天应用。三个独特性格角色（念念/凌霜/晓柔），微信风格聊天界面，支持语音回复、AI 绘画、情书发送。

## Tech Stack

| 层 | 技术 |
|---|------|
| 前端 | React 19 + Vite + TailwindCSS |
| 后端 | Node.js + Express ESM |
| 数据库 | Neon PostgreSQL + Prisma ORM |
| 认证 | BetterAuth（邮箱/密码 + Google OAuth）+ Cloudflare Turnstile |
| AI | 火山引擎（LLM + 图像生成）+ 阿里 DashScope（TTS） |
| 存储 | Cloudflare R2 |
| 部署 | Vercel |

## 本地开发

```bash
# 1. 安装依赖
cd backend && npm install
cd ../frontend && npm install

# 2. 配置环境变量
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local
# 编辑 .env 填入真实密钥

# 3. 初始化数据库
cd backend && npm run db:push && npm run db:generate

# 4. 启动开发服务器
cd backend && npm run dev    # 端口 3001
cd frontend && npm run dev   # 端口 5174
```

## 环境变量

参见 `backend/.env.example` 和 `frontend/.env.example`。
