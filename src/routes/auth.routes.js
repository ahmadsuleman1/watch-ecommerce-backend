import { Router } from "express";
import {
  register, login, forgotPassword, resetPassword,
  getMyProfile, updateMyProfile, updateMyEmail, updateMyPassword,
} from "../controllers/auth.controller.js";
import { requireAuth } from "../middlewares/auth.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";
import {
  registerSchema, loginSchema, forgotPasswordSchema, resetPasswordSchema,
  updateProfileSchema, updateEmailSchema, updatePasswordSchema,
} from "../utils/validators/auth.validator.js";
import { authRateLimiter } from "../middlewares/rateLimiter.middleware.js";

const router = Router();

router.post("/register", authRateLimiter, validate(registerSchema), register);
router.post("/login", authRateLimiter, validate(loginSchema), login);
router.post("/forgot-password", authRateLimiter, validate(forgotPasswordSchema), forgotPassword);
router.post("/reset-password", authRateLimiter, validate(resetPasswordSchema), resetPassword);

// Logged-in customer self-service — "My Account"
router.get("/me", requireAuth, getMyProfile);
router.put("/me", requireAuth, validate(updateProfileSchema), updateMyProfile);
router.put("/me/email", requireAuth, validate(updateEmailSchema), updateMyEmail);
router.put("/me/password", requireAuth, validate(updatePasswordSchema), updateMyPassword);

export default router;
