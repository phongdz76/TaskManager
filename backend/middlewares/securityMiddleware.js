import rateLimit from "express-rate-limit";

const isTestEnv = () => process.env.NODE_ENV === "test";

/**
 * Security HTTP response headers (lightweight Helmet-equivalent)
 * Protects against MIME sniffing, clickjacking, and referrer leakage.
 */
export const securityHeaders = (req, res, next) => {
  res.removeHeader("X-Powered-By");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("X-XSS-Protection", "0");
  res.setHeader(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=()",
  );
  next();
};

/**
 * Recursively strips MongoDB operator keys ($..., keys containing .)
 * from objects to prevent NoSQL injection and operator-based DoS.
 */
const stripDangerousKeys = (obj, depth = 0) => {
  if (!obj || typeof obj !== "object" || depth > 12) return;
  if (Array.isArray(obj)) {
    for (const item of obj) stripDangerousKeys(item, depth + 1);
    return;
  }
  for (const key of Object.keys(obj)) {
    if (key.startsWith("$") || key.includes(".")) {
      delete obj[key];
    } else {
      stripDangerousKeys(obj[key], depth + 1);
    }
  }
};

export const sanitizeNoSql = (req, res, next) => {
  if (req.body && typeof req.body === "object") {
    stripDangerousKeys(req.body);
  }
  if (req.query && typeof req.query === "object") {
    stripDangerousKeys(req.query);
  }
  if (req.params && typeof req.params === "object") {
    stripDangerousKeys(req.params);
  }
  next();
};

/**
 * Global API rate limiter (DDoS & flood protection).
 * Disabled automatically during automated test runs unless ENABLE_RATE_LIMIT_IN_TEST=true.
 */
export const globalApiLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: parseInt(process.env.API_RATE_LIMIT_MAX || "240", 10),
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => isTestEnv() && process.env.ENABLE_RATE_LIMIT_IN_TEST !== "true",
  message: {
    message: "Too many requests from this IP. Please slow down and try again shortly.",
  },
});

/**
 * Strict rate limiter for authentication endpoints (brute-force & credential stuffing).
 */
export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: parseInt(process.env.AUTH_RATE_LIMIT_MAX || "30", 10),
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => isTestEnv() && process.env.ENABLE_RATE_LIMIT_IN_TEST !== "true",
  message: {
    message: "Too many authentication attempts. Please try again in 15 minutes.",
  },
});

/**
 * Dedicated rate limiter for search & heavy query endpoints (prevents query-flood DoS).
 */
export const searchRateLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: parseInt(process.env.SEARCH_RATE_LIMIT_MAX || "60", 10),
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => isTestEnv() && process.env.ENABLE_RATE_LIMIT_IN_TEST !== "true",
  message: {
    message: "Too many search requests. Please wait a moment.",
  },
});

export default {
  securityHeaders,
  sanitizeNoSql,
  globalApiLimiter,
  authRateLimiter,
  searchRateLimiter,
};
