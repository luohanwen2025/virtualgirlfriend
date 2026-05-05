import { prisma } from '../middleware/auth.js';
import { chatOnce } from './llm.js';

// 从对话中提取用户画像
export async function extractUserProfile(userId, characterId, userMessage, assistantMessage) {
  try {
    const result = await chatOnce([
      {
        role: 'system',
        content: `你是一个信息提取助手。分析以下对话，提取用户透露的个人信息。
只提取以下类别的信息：生日、爱好、喜欢的食物、职业、最近在经历什么、重要的纪念日、昵称/称呼偏好、居住地。
以 JSON 格式返回，键为类别名，值为提取到的信息。如果没有提取到任何信息，返回空对象 {}。
只返回 JSON，不要其他文字。`,
      },
      {
        role: 'user',
        content: `用户说：${userMessage}\n助手回复：${assistantMessage}`,
      },
    ]);

    const cleaned = result.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    const info = JSON.parse(cleaned);

    for (const [key, value] of Object.entries(info)) {
      await prisma.userProfile.upsert({
        where: {
          userId_characterId_profileKey: {
            userId,
            characterId,
            profileKey: key,
          },
        },
        create: { userId, characterId, profileKey: key, profileValue: value },
        update: { profileValue: value },
      });
    }
  } catch (err) {
    console.error('Profile extraction error:', err);
  }
}

// 分析好感度变化
export async function analyzeAffection(userId, characterId, userMessage, assistantMessage) {
  try {
    const current = await prisma.affectionScore.findUnique({
      where: { userId_characterId: { userId, characterId } },
    });
    const currentScore = current?.score ?? 50;

    const result = await chatOnce([
      {
        role: 'system',
        content: `你是一个情感分析助手。根据用户的消息，判断好感度应该调整多少。
好感度范围 0-100，当前值 ${currentScore}。
规则：
- 用户表达关心/思念/甜言蜜语：+3 到 +5
- 用户正常聊天：+1
- 用户冷淡/敷衍：-2 到 -3
- 用户说伤人的话：-5 到 -8
- 用户要求发自拍：+2
只返回一个整数（变化值），不要其他文字。正数表示增加，负数表示减少。`,
      },
      {
        role: 'user',
        content: `用户说：${userMessage}`,
      },
    ]);

    const delta = parseInt(result.trim()) || 0;
    const newScore = Math.max(0, Math.min(100, currentScore + delta));

    await prisma.affectionScore.upsert({
      where: { userId_characterId: { userId, characterId } },
      create: { userId, characterId, score: newScore },
      update: { score: newScore },
    });

    return newScore;
  } catch (err) {
    console.error('Affection analysis error:', err);
    return null;
  }
}

// 检查是否应该主动发照片
export function shouldSendPhoto(currentScore, lastPhotoSentAtScore) {
  if (currentScore < 80) return false;
  if (lastPhotoSentAtScore === null || lastPhotoSentAtScore === undefined) return currentScore >= 80;
  if (lastPhotoSentAtScore < 80 && currentScore >= 80) return true;
  if (lastPhotoSentAtScore >= 80 && lastPhotoSentAtScore < 90 && currentScore >= 90) return true;
  return false;
}
