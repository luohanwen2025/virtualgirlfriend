import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { authRouter } from './routes/auth.js';
import { characterRouter } from './routes/characters.js';
import { chatRouter } from './routes/chat.js';
import { imageRouter } from './routes/images.js';
import { emailRouter } from './routes/email.js';
import { rateLimit } from './middleware/rateLimit.js';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors({ origin: ['http://localhost:5173', 'http://localhost:5174', process.env.FRONTEND_URL].filter(Boolean), credentials: true }));
app.use(express.json());
app.use(cookieParser());

app.use('/api/auth', rateLimit({ windowMs: 60 * 1000, max: 10 }), authRouter);
app.use('/api/characters', characterRouter);
app.use('/api/chat', chatRouter);
app.use('/api/images', imageRouter);
app.use('/api/email', emailRouter);

app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));

app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
