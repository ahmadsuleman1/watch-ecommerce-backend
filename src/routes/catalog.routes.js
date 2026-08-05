import { Router } from "express";
import { listProducts, getProductBySlug } from "../controllers/catalog.controller.js";
import { validateQuery } from "../middlewares/validate.middleware.js";
import { catalogFilterSchema } from "../utils/validators/catalog.validator.js";

const router = Router();

router.get("/", validateQuery(catalogFilterSchema), listProducts);
router.get("/:slug", getProductBySlug);

export default router;
