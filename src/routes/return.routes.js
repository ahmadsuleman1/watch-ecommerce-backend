import { Router } from "express";
import { requireAuth } from "../middlewares/auth.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";
import { createReturnSchema } from "../utils/validators/return.validator.js";
import { createReturn, getMyReturns } from "../controllers/return.controller.js";

const router = Router();

router.use(requireAuth);

router.post("/", validate(createReturnSchema), createReturn);
router.get("/", getMyReturns);

export default router;
