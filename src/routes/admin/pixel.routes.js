import { Router } from "express";
import { requireAdminAuth } from "../../middlewares/adminAuth.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { pixelSchema, pixelUpdateSchema } from "../../utils/validators/pixel.validator.js";
import {
  createPixel, getAllPixels, updatePixel, togglePixel, deletePixel,
} from "../../controllers/admin/pixel.controller.js";

const router = Router();

router.use(requireAdminAuth);

router.post("/", validate(pixelSchema), createPixel);
router.get("/", getAllPixels);
router.put("/:id", validate(pixelUpdateSchema), updatePixel);
router.patch("/:id/toggle", togglePixel);
router.delete("/:id", deletePixel);

export default router;
