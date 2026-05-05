import { Resend } from 'resend';
import { prisma } from '../middleware/auth.js';
import { CHARACTERS } from './seedCharacters.js';
import { chatOnce } from './llm.js';

const resend = new Resend(process.env.RESEND_API_KEY);

export async function sendLoveLetter(userId) {
  if (!process.env.RESEND_API_KEY) throw new Error('邮件服务未配置');

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user?.email) throw new Error('用户邮箱不存在');

  // 获取用户最近聊天过的角色
  const conv = await prisma.conversation.findFirst({
    where: { userId },
    orderBy: { updatedAt: 'desc' },
  });
  if (!conv) throw new Error('暂无聊天记录');

  const seed = CHARACTERS.find((c) => c.id === conv.characterId);
  if (!seed) throw new Error('角色不存在');

  // 生成情书内容
  const content = await chatOnce([
    { role: 'system', content: seed.systemPrompt },
    { role: 'user', content: '给对方写一封简短的情书，2-3句话就好，表达思念。要符合你的性格，语气自然。不要写称呼和落款。' },
  ]);

  await resend.emails.send({
    from: `${seed.name} <onboarding@resend.dev>`,
    to: user.email,
    subject: `${seed.name}给你写了一封信`,
    html: `
      <div style="max-width:400px;margin:0 auto;padding:32px;font-family:'Noto Sans SC',sans-serif;background:#FAF6F3;border-radius:14px;">
        <p style="color:#2D2424;font-size:16px;line-height:1.8;">${content}</p>
        <p style="color:#8C7B7B;font-size:13px;margin-top:24px;">—— ${seed.name}</p>
        <a href="https://virtualgirlfriend.best/select" style="display:inline-block;margin-top:20px;padding:10px 24px;background:#D4726A;color:white;border-radius:10px;text-decoration:none;font-size:14px;">来找她聊天</a>
      </div>
    `,
  });
}
