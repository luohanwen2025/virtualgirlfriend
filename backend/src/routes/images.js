import { Router } from 'express';
import { prisma, authMiddleware } from '../middleware/auth.js';
import { CHARACTERS } from '../services/seedCharacters.js';
import { processImageTask } from '../services/imageGen.js';

export const imageRouter = Router();

imageRouter.use(authMiddleware);

// POST /api/images/generate
imageRouter.post('/generate', async (req, res) => {
  try {
    const { conversationId, prompt } = req.body;
    if (!conversationId) return res.status(400).json({ error: '缺少 conversationId' });

    const conv = await prisma.conversation.findUnique({
      where: { id: conversationId, userId: req.userId },
      include: { character: true },
    });
    if (!conv) return res.status(404).json({ error: '会话不存在' });

    const seed = CHARACTERS.find((c) => c.id === conv.characterId);
    const basePrompt = seed
      ? `写实风格自拍照片，一个${seed.appearance}的女生，${seed.clothingStyle}，`
      : '写实风格自拍照片，';

    const fullPrompt = basePrompt + (prompt || '温馨的室内环境，自然光线，对着镜头微笑');

    const task = await prisma.imageTask.create({
      data: {
        userId: req.userId,
        conversationId,
        prompt: fullPrompt,
      },
    });

    // 异步处理（不等待）
    processImageTask(task.id).catch(console.error);

    res.json({ taskId: task.id });
  } catch (err) {
    console.error('Generate image error:', err);
    res.status(500).json({ error: '生成图片失败' });
  }
});

// GET /api/images/status/:taskId
imageRouter.get('/status/:taskId', async (req, res) => {
  try {
    const task = await prisma.imageTask.findFirst({
      where: { id: req.params.taskId, userId: req.userId },
    });
    if (!task) return res.status(404).json({ error: '任务不存在' });

    res.json({
      status: task.status,
      imageUrl: task.imageUrl || null,
    });
  } catch (err) {
    console.error('Image status error:', err);
    res.status(500).json({ error: '查询状态失败' });
  }
});
