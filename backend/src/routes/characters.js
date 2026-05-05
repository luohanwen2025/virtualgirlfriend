import { Router } from 'express';
import { prisma } from '../middleware/auth.js';
import { CHARACTERS } from '../services/seedCharacters.js';
import { authMiddleware } from '../middleware/auth.js';

export const characterRouter = Router();

// GET /api/characters
characterRouter.get('/', authMiddleware, async (_req, res) => {
  try {
    let chars = await prisma.character.findMany();
    // 数据库为空时 seed
    if (chars.length === 0) {
      chars = await Promise.all(
        CHARACTERS.map((c) =>
          prisma.character.create({
            data: {
              id: c.id,
              name: c.name,
              type: c.type,
              personality: c.personality,
              catchphrases: c.catchphrases,
              background: c.background,
              lifeExperience: c.lifeExperience,
              appearance: c.appearance,
              clothingStyle: c.clothingStyle,
              voiceConfig: c.voiceConfig,
            },
          })
        )
      );
    }
    // 附加前端展示字段
    const enriched = chars.map((c, i) => ({
      ...c,
      cardAccent: CHARACTERS[i]?.cardAccent || '#D4726A',
      cardLabel: CHARACTERS[i]?.cardLabel || c.type,
    }));
    res.json(enriched);
  } catch (err) {
    console.error('Get characters error:', err);
    res.status(500).json({ error: '获取角色列表失败' });
  }
});

// GET /api/characters/:id
characterRouter.get('/:id', authMiddleware, async (req, res) => {
  try {
    const char = await prisma.character.findUnique({ where: { id: req.params.id } });
    if (!char) return res.status(404).json({ error: '角色不存在' });
    const seed = CHARACTERS.find((c) => c.id === req.params.id);
    res.json({ ...char, cardAccent: seed?.cardAccent, cardLabel: seed?.cardLabel });
  } catch (err) {
    console.error('Get character error:', err);
    res.status(500).json({ error: '获取角色信息失败' });
  }
});
