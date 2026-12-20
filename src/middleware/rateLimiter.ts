import rateLimit from 'express-rate-limit';

const base = {
  windowMs: 60 * 1000,
  message: { success: false, message: 'Sabar dong, kamu kebanyakan test. tunggu 1 menit lagi' },
  standardHeaders: true,
  legacyHeaders: false
};

// hanya login yang gagal yang dihitung
export const loginLimiter = rateLimit({ ...base, max: 5, skipSuccessfulRequests: true });
export const registerLimiter = rateLimit({ ...base, max: 5 });
export const apiLimiter = rateLimit({ ...base, max: 100 });
