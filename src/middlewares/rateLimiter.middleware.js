import rateLimit from "express-rate-limit";

const authWindowMs = Number(process.env.RATE_LIMIT_AUTH_WINDOW_MS) || 15 * 60 * 1000;
const authMaxAttempts = Number(process.env.RATE_LIMIT_AUTH_MAX) || 10;

const globalWindowMs = Number(process.env.RATE_LIMIT_GLOBAL_WINDOW_MS) || 15 * 60 * 1000;
const globalMaxAttempts = Number(process.env.RATE_LIMIT_GLOBAL_MAX) || 100;

// Applies to login/signup/forgot/reset endpoints to reduce brute-force
export const authRateLimiter = rateLimit({
  windowMs: authWindowMs,
  max: authMaxAttempts,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many attempts from this IP, please try again later.",
  },
});

// Applies to all public APIs to prevent general scraping and abuse
export const globalRateLimiter = rateLimit({
  windowMs: globalWindowMs,
  max: globalMaxAttempts,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many requests from this IP, please try again later.",
  },
});
