import { Router } from "express";
import { requireAuth } from "../middlewares/auth.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";
import { checkoutSchema } from "../utils/validators/order.validator.js";
import { checkout, getMyOrders, getMyOrderById } from "../controllers/order.controller.js";

const router = Router();

router.use(requireAuth);

router.post("/checkout", validate(checkoutSchema), checkout);
router.get("/", getMyOrders);
router.get("/:id", getMyOrderById);

export default router;
