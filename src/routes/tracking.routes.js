import { Router } from "express";
import { getActivePixels } from "../controllers/tracking.controller.js";

const router = Router();

router.get("/pixels", getActivePixels);

export default router;
