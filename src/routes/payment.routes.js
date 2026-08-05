import { Router } from "express";
import { requireAuth } from "../middlewares/auth.middleware.js";
import { initiatePayment, handlePaymentWebhook } from "../controllers/payment.controller.js";

const router = Router();

router.post("/:paymentId/initiate", requireAuth, initiatePayment);

// Public: gateway calls this directly (no customer JWT available here)
router.post("/webhook", handlePaymentWebhook);

export default router;
