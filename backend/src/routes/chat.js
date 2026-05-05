import { Router } from 'express';
import { prisma, authMiddleware } from '../middleware/auth.js';
import { CHARACTERS } from '../services/seedCharacters.js';
import { streamChat } from '../services/llm.js';
import { extractUserProfile, analyzeAffection, shouldSendPhoto } from '../services/profile.js';
import { processImageTask } from '../services/imageGen.js';
import { generateTTS, VOICE_MAP } from '../services/tts.js';

export const chatRouter = Router();

chatRouter.use(authMiddleware);

// GET /api/chat/conversations
chatRouter.get('/conversations', async (req, res) => {
  try {
    const convs = await prisma.conversation.findMany({
      where: { userId: req.userId },
      include: { character: { select: { id: true, name: true, type: true } } },
      orderBy: { updatedAt: 'desc' },
    });
    res.json(convs);
  } catch (err) {
    console.error('List conversations error:', err);
    res.status(500).json({ error: '获取会话列表失败' });
  }
});

// POST /api/chat/conversations
chatRouter.post('/conversations', async (req, res) => {
  try {
    const { characterId } = req.body;
    if (!characterId) return res.status(400).json({ error: '请选择角色' });

    // 查找或创建会话
    let conv = await prisma.conversation.findFirst({
      where: { userId: req.userId, characterId },
    });
    if (!conv) {
      conv = await prisma.conversation.create({
        data: { userId: req.userId, characterId },
      });
      // 初始化好感度
      await prisma.affectionScore.upsert({
        where: { userId_characterId: { userId: req.userId, characterId } },
        create: { userId: req.userId, characterId, score: 50 },
        update: {},
      });
    }

    const char = await prisma.character.findUnique({ where: { id: characterId } });
    res.json({ ...conv, character: { name: char?.name, type: char?.type } });
  } catch (err) {
    console.error('Create conversation error:', err);
    res.status(500).json({ error: '创建会话失败' });
  }
});

// GET /api/chat/conversations/:id/messages
chatRouter.get('/conversations/:id/messages', async (req, res) => {
  try {
    const conv = await prisma.conversation.findUnique({
      where: { id: req.params.id, userId: req.userId },
    });
    if (!conv) return res.status(404).json({ error: '会话不存在' });

    const before = req.query.before;
    const limit = parseInt(req.query.limit) || 50;
    const where = { conversationId: req.params.id };
    if (before) where.createdAt = { lt: new Date(before) };

    const messages = await prisma.message.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
    res.json(messages.reverse());
  } catch (err) {
    console.error('Get messages error:', err);
    res.status(500).json({ error: '获取消息失败' });
  }
});

// POST /api/chat/conversations/:id/messages — SSE streaming
chatRouter.post('/conversations/:id/messages', async (req, res) => {
  try {
    const conv = await prisma.conversation.findUnique({
      where: { id: req.params.id, userId: req.userId },
      include: { character: true },
    });
    if (!conv) return res.status(404).json({ error: '会话不存在' });

    const { content } = req.body;
    if (!content?.trim()) return res.status(400).json({ error: '消息不能为空' });

    // 保存用户消息
    await prisma.message.create({
      data: {
        conversationId: conv.id,
        role: 'user',
        contentType: 'text',
        textContent: content.trim(),
      },
    });

    // 更新会话时间
    await prisma.conversation.update({
      where: { id: conv.id },
      data: { updatedAt: new Date() },
    });

    // 获取最近 N 轮历史
    const history = await prisma.message.findMany({
      where: { conversationId: conv.id },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });
    history.reverse();

    // 获取用户画像
    const profiles = await prisma.userProfile.findMany({
      where: { userId: req.userId, characterId: conv.characterId },
    });
    const profileStr = profiles.map((p) => `${p.profileKey}: ${p.profileValue}`).join('\n');

    // 获取好感度
    const affection = await prisma.affectionScore.findUnique({
      where: { userId_characterId: { userId: req.userId, characterId: conv.characterId } },
    });

    // 构建 system prompt
    const seed = CHARACTERS.find((c) => c.id === conv.characterId);
    const systemPrompt = `${seed?.systemPrompt || ''}\n\n用户画像：\n${profileStr || '暂无信息'}\n\n当前好感度：${affection?.score || 50}/100\n好感度说明：<50疏离，50-70正常，70-85亲密，85+非常亲密。根据好感度调整语气。`;

    const messages = [
      { role: 'system', content: systemPrompt },
      ...history.map((m) => ({ role: m.role, content: m.textContent })),
    ];

    // SSE 流式响应
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    let fullText = '';
    await streamChat(messages, (chunk) => {
      fullText += chunk;
      res.write(`data: ${JSON.stringify({ type: 'text', content: chunk })}\n\n`);
    });

    // 保存 AI 回复
    const aiMsg = await prisma.message.create({
      data: {
        conversationId: conv.id,
        role: 'assistant',
        contentType: 'text',
        textContent: fullText,
      },
    });

    // 检测用户是否请求照片
    let imageTaskId = null;
    if (isPhotoRequest(content)) {
      const task = await prisma.imageTask.create({
        data: {
          userId: req.userId,
          conversationId: conv.id,
          prompt: `写实风格自拍照片，${seed?.appearance || ''}，${seed?.clothingStyle || ''}，自然光线，对着镜头微笑`,
        },
      });
      imageTaskId = task.id;
    }

    // 立即发送 done 事件，文字消息先显示
    res.write(`data: ${JSON.stringify({ type: 'done', messageId: aiMsg.id, imageTaskId })}\n\n`);

    // 异步生成 TTS（SSE 连接保持，完成后发送 audio 事件）
    if (fullText.length >= 15) {
      const voiceConfig = VOICE_MAP[conv.characterId] || {};
      const audioUrl = await Promise.race([
        generateTTS(fullText, voiceConfig).catch(() => null),
        new Promise((r) => setTimeout(() => r(null), 20000)),
      ]);
      if (audioUrl) {
        await prisma.message.update({
          where: { id: aiMsg.id },
          data: { audioUrl, contentType: 'text+audio' },
        });
        res.write(`data: ${JSON.stringify({ type: 'audio', messageId: aiMsg.id, audioUrl })}\n\n`);
      }
    }

    res.end();

    // 异步：处理图片生成任务
    if (imageTaskId) {
      processImageTask(imageTaskId).catch(console.error);
    }

    // 异步：提取用户画像 + 分析好感度
    const userId = req.userId;
    const characterId = conv.characterId;
    const userContent = content.trim();

    extractUserProfile(userId, characterId, userContent, fullText).catch(console.error);
    analyzeAffection(userId, characterId, userContent, fullText)
      .then(async (newScore) => {
        if (newScore !== null) {
          const affection = await prisma.affectionScore.findUnique({
            where: { userId_characterId: { userId, characterId } },
          });
          if (affection && shouldSendPhoto(newScore, affection.lastPhotoSentAtScore)) {
            const task = await prisma.imageTask.create({
              data: {
                userId,
                conversationId: conv.id,
                prompt: `写实风格自拍照片，一个${seed?.appearance || '漂亮'}的女生，${seed?.clothingStyle || ''}，温馨的室内环境，自然光线，对着镜头微笑`,
              },
            });
            await prisma.affectionScore.update({
              where: { userId_characterId: { userId, characterId } },
              data: { lastPhotoSentAtScore: newScore },
            });
            processImageTask(task.id).catch(console.error);
          }
        }
      })
      .catch(console.error);
  } catch (err) {
    console.error('Chat error:', err);
    if (!res.headersSent) {
      res.status(500).json({ error: '回复失败' });
    } else {
      res.write(`data: ${JSON.stringify({ type: 'error', message: '抱歉，我刚才走神了，你刚才说什么？' })}\n\n`);
      res.end();
    }
  }
});

function isPhotoRequest(text) {
  // 强匹配：精确短语
  const phrases = [
    '发自拍', '发照片', '发张照', '发个照', '自拍给我',
    '来张自拍', '来个自拍', '照片给我', '来张照片', '来个照片',
    '拍一张照', '拍个照', '拍张照', '露个脸', '发来看看',
    '看看你长', '你的照片', '来一张照', '来张自拍', '自拍吧',
  ];
  if (phrases.some((k) => text.includes(k))) return true;

  // 组合匹配：照片词 + 动作词同时出现
  const photoWords = ['照片', '自拍', '相片'];
  const actions = ['发', '给', '来', '要'];
  if (photoWords.some((p) => text.includes(p)) && actions.some((a) => text.includes(a))) return true;

  // 好奇模式：对外貌好奇的表达
  const patterns = [/看看你/, /想看你/, /你长.{0,3}样/, /你有.{0,2}(照片|自拍|照)/, /想看.{0,2}(照片|自拍|照)/];
  return patterns.some((p) => p.test(text));
}
