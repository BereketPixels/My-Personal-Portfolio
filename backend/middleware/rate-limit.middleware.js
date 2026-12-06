function createRateLimiter({ windowMs = 15 * 60 * 1000, max = 10, message = "Too many requests. Please try again later." } = {}) {
  const attempts = new Map();

  // Periodically clean up expired entries to prevent memory leaks
  const cleanupTimer = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of attempts.entries()) {
      if (now > entry.resetAt) {
        attempts.delete(key);
      }
    }
  }, Math.min(windowMs, 60 * 1000));

  if (cleanupTimer.unref) {
    cleanupTimer.unref();
  }

  return function rateLimitMiddleware(req, res, next) {
    const now = Date.now();
    const ip =
      req.headers["x-forwarded-for"]?.toString().split(",")[0].trim() ||
      req.socket?.remoteAddress ||
      req.ip ||
      "unknown";
    const key = `${req.baseUrl}${req.path}:${ip}`;

    const current = attempts.get(key);
    if (!current || now > current.resetAt) {
      attempts.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }

    if (current.count >= max) {
      const retryAfterSec = Math.ceil((current.resetAt - now) / 1000);
      res.set("Retry-After", String(retryAfterSec));
      return res.status(429).json({
        error: message,
        retryAfterSeconds: retryAfterSec
      });
    }

    current.count += 1;
    next();
  };
}

const authRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 15,
  message: "Too many authentication attempts. Please try again in 15 minutes."
});

const passwordResetRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: "Too many password reset requests. Please try again in 15 minutes."
});

module.exports = {
  createRateLimiter,
  authRateLimiter,
  passwordResetRateLimiter
};