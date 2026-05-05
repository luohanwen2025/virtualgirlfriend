const attempts = new Map();

// 简单的内存限流（生产环境应使用 Redis）
export function rateLimit({ windowMs = 60 * 1000, max = 5 } = {}) {
  return (req, res, next) => {
    const key = req.ip + req.path;
    const now = Date.now();
    const record = attempts.get(key);

    if (!record || now - record.resetAt > windowMs) {
      attempts.set(key, { count: 1, resetAt: now });
      return next();
    }

    record.count++;
    if (record.count > max) {
      return res.status(429).json({ error: '请求过于频繁，请稍后再试' });
    }
    next();
  };
}

// 清理过期记录
setInterval(() => {
  const now = Date.now();
  for (const [key, record] of attempts) {
    if (now - record.resetAt > 60 * 1000) attempts.delete(key);
  }
}, 60 * 1000);
