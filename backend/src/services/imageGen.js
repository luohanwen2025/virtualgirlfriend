import { prisma } from '../middleware/auth.js';
import { uploadToR2, generateKey } from './r2.js';

const ARK_IMAGE_URL = 'https://ark.cn-beijing.volces.com/api/v3/images/generations';

export async function generateImage(prompt) {
  const res = await fetch(ARK_IMAGE_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${process.env.ARK_IMAGE_API_KEY}`,
    },
    body: JSON.stringify({
      model: process.env.ARK_IMAGE_MODEL || 'doubao-seedream-5-0-260128',
      prompt,
      response_format: 'url',
      size: '1920x1920',
    }),
  });

  if (!res.ok) throw new Error(`Image API error: ${res.status}`);

  const data = await res.json();
  const tempUrl = data.data?.[0]?.url;
  if (!tempUrl) throw new Error('No image URL returned');

  // 下载临时图片
  const imgRes = await fetch(tempUrl);
  const buffer = Buffer.from(await imgRes.arrayBuffer());

  // 上传到 R2
  const key = generateKey('photos');
  const permanentUrl = await uploadToR2(buffer, key);

  return permanentUrl;
}

// 异步处理图片生成任务
export async function processImageTask(taskId) {
  try {
    const task = await prisma.imageTask.findUnique({ where: { id: taskId } });
    if (!task || task.status !== 'pending') return;

    const imageUrl = await generateImage(task.prompt);

    await prisma.imageTask.update({
      where: { id: taskId },
      data: {
        status: 'done',
        imageUrl,
        completedAt: new Date(),
      },
    });

    // 如果有关联消息，更新消息的图片 URL
    if (task.conversationId) {
      const latestMsg = await prisma.message.findFirst({
        where: { conversationId: task.conversationId, role: 'assistant' },
        orderBy: { createdAt: 'desc' },
      });
      if (latestMsg) {
        await prisma.message.update({
          where: { id: latestMsg.id },
          data: {
            imageUrl,
            contentType: latestMsg.contentType.includes('image') ? latestMsg.contentType : 'text+image',
          },
        });
      }
    }
  } catch (err) {
    console.error('Image task error:', err);
    await prisma.imageTask.update({
      where: { id: taskId },
      data: { status: 'failed' },
    }).catch(() => {});
  }
}
