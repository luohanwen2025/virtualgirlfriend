import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.js';
import { sendLoveLetter } from '../services/email.js';

export const emailRouter = Router();

emailRouter.use(authMiddleware);

// POST /api/email/send-love-letter
emailRouter.post('/send-love-letter', async (req, res) => {
  try {
    await sendLoveLetter(req.userId);
    res.json({ message: '情书已发送' });
  } catch (err) {
    console.error('Send love letter error:', err);
    res.status(500).json({ error: '发送失败' });
  }
});
