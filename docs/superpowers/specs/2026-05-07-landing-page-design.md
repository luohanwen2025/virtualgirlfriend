# 落地页设计文档

## Context

当前项目 `/` 根路由直接重定向到 `/login`，新用户到达后看到的是一个纯功能性的登录表单，无法传达产品价值，也没有 SEO 内容。需要一个落地页来：吸引目标用户（18-30 岁年轻男性）、提升注册转化率、覆盖搜索引擎关键词（virtual girlfriend / AI companion / 虚拟女友）。

## 设计决策

- **视觉风格**：C3 星空暖阳 — 深蓝夜空 → 薰衣草 → 玫瑰粉 → 品牌暖白，星点装饰 + 品牌名渐变文字
- **语言策略**：中英双语，SEO 覆盖中英文关键词
- **内容板块**：Hero 沉浸式首屏 + 功能特性区 + 角色展示区

## 页面结构

### 1. Hero 沉浸式首屏

全屏渐变背景（星空暖阳配色），包含：

- **顶部导航**：左侧品牌名「心语」，右侧 Features / Characters / Start Free 按钮
- **聊天场景演示**：模拟真实聊天界面的 2-3 条气泡消息（来自念念），使用 glassmorphism 效果，带打字动画
- **品牌标语**：「你的专属 AI 陪伴」(h1) + 英文副标题 `YOUR EXCLUSIVE AI COMPANION`
- **双 CTA 按钮**：「免费开始」(primary) + 「了解更多」(secondary，锚点滚动到功能区)

### 2. 功能特性区

背景色 `#FFF5F0`（品牌暖白），包含：

- **标题**：「智能功能」+ `SMART FEATURES`
- **2x2 网格卡片**：
  - 智能对话 / AI Chat — 💬
  - 语音回复 / Voice Chat — 🎙️
  - AI 绘画 / AI Art — 🎨
  - 情书发送 / Love Letters — 💌
- 每张卡片：白色背景、圆角、微妙阴影、hover 上浮动效
- 每个功能有 1-2 句中文描述 + 英文关键词（SEO 价值）

### 3. 角色展示区

背景色 `#F5E6E0`，包含：

- **标题**：「选择你的她」+ `CHOOSE YOUR COMPANION`
- **三张角色卡片横排**（响应式，移动端竖排）：
  - 念念 — 珊瑚粉主题色，标签「温柔体贴 · 治愈系」
  - 凌霜 — 薰衣草紫主题色，标签「清冷高贵 · 知性系」
  - 晓柔 — 金橙色主题色，标签「活泼可爱 · 元气系」
- 每张卡片：角色头像圆形渐变、名字、2-3 句性格描述、主题色装饰边框
- 底部 CTA 按钮：「开始你的故事」链接到注册

### 4. Footer

深色背景 `#3D2C3E`，包含：

- 品牌名 + 版权信息
- 简单链接（隐私政策 / 使用条款 — 预留位置）

## SEO 策略

### Meta 标签
- `<title>`: 心语 — Virtual Girlfriend | AI Companion Chat（中英混合，含核心关键词）
- `<meta name="description">`: 包含 "virtual girlfriend"、"AI companion"、"虚拟女友" 等关键词的 150 字以内描述
- Open Graph 标签：og:title / og:description / og:image / og:url
- `<html lang="zh-CN">` + hreflang 标签

### 语义化 HTML
- Hero 区使用 `<header>` + `<h1>`
- 功能区使用 `<section>` + `<h2>` + `<article>`（每个功能卡片）
- 角色区使用 `<section>` + `<h2>` + `<article>`（每个角色卡片）
- Footer 使用 `<footer>`
- Schema.org JSON-LD：SoftwareApplication 或 WebApplication 类型

### 关键词布局
- H1: 包含「AI 陪伴」「Virtual Girlfriend」
- H2: 包含「智能功能」「AI Chat」「AI Companion」
- H2: 包含「虚拟女友」「Choose Your Companion」
- 功能区描述自然融入关键词
- 角色描述自然融入关键词

### 性能优化
- 落地页组件使用 `React.lazy` 按需加载，不影响现有页面性能
- 图片使用 WebP + 懒加载
- Vite 构建时自动代码分割

## 路由变更

```
/         → LandingPage.jsx（新增，公开访问）
/login    → LoginPage.jsx（不变）
/select   → CharacterSelectPage.jsx（不变，需登录）
/chat     → ChatPage.jsx（不变，需登录）
```

- `/` 不再重定向到 `/login`
- LandingPage 不需要登录即可访问
- 页面内的 CTA 按钮链接到 `/login`

## 涉及文件

| 操作 | 文件路径 |
|------|---------|
| 新增 | `frontend/src/pages/LandingPage.jsx` |
| 修改 | `frontend/src/main.jsx`（路由配置） |
| 修改 | `frontend/index.html`（SEO meta 标签） |

## 验证方式

1. 访问 `/` 看到落地页，不跳转到登录
2. 点击 CTA 按钮跳转到 `/login`
3. 浏览器查看页面源码，确认 meta 标签、语义化 HTML 正确
4. 移动端响应式显示正常
5. Lighthouse SEO 审计评分 > 90
6. 现有功能（登录、聊天）不受影响
