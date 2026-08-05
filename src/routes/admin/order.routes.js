import { Router } from "express";
import { requireAdminAuth } from "../../middlewares/adminAuth.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { updateOrderStatusSchema } from "../../utils/validators/order.validator.js";
import { refundSchema } from "../../utils/validators/return.validator.js";

import { getAllOrders, getOrderById, updateOrderStatus } from "../../controllers/admin/order.controller.js";
import {
  getAllReturns, approveReturn, rejectReturn, markReturned, processRefund,
} from "../../controllers/admin/return.controller.js";

const router = Router();

router.use(requireAdminAuth);

router.get("/", getAllOrders);
router.get("/:id", getOrderById);
router.put("/:id/status", validate(updateOrderStatusSchema), updateOrderStatus);

router.get("/returns/all", getAllReturns);
router.put("/returns/:id/approve", approveReturn);
router.put("/returns/:id/reject", rejectReturn);
router.put("/returns/:id/mark-returned", markReturned);
router.post("/returns/:id/refund", validate(refundSchema), processRefund);

export default router;
