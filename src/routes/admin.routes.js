import { Router } from "express";
import { adminLogin, adminLogout } from "../controllers/adminAuth.controller.js";
import { validate } from "../middlewares/validate.middleware.js";
import { adminLoginSchema } from "../utils/validators/auth.validator.js";
import { authRateLimiter } from "../middlewares/rateLimiter.middleware.js";
import { requireAdminAuth } from "../middlewares/adminAuth.middleware.js";
import adminCatalogRoutes from "./admin/catalog.routes.js";
import adminOrderRoutes from "./admin/order.routes.js";
import adminCronRoutes from "./admin/cron.routes.js";
import adminUserRoutes from "./admin/user.routes.js";
import adminSettingsRoutes from "./admin/settings.routes.js";
import adminPixelRoutes from "./admin/pixel.routes.js";
import { getAllNotifications } from "../controllers/admin/notification.controller.js";
import { getAdminLoginActivity } from "../controllers/admin/adminLoginActivity.controller.js";

const router = Router();

router.post("/login", authRateLimiter, validate(adminLoginSchema), adminLogin);
router.post("/logout", adminLogout);

router.get("/me", requireAdminAuth, (req, res) => {
  res.json({ success: true, data: req.admin });
});

router.use("/catalog", adminCatalogRoutes);
router.use("/orders", adminOrderRoutes);
router.use("/cron", adminCronRoutes);
router.use("/users", adminUserRoutes);
router.use("/pixels", adminPixelRoutes);
router.use("/", adminSettingsRoutes);

router.get("/login-activity", requireAdminAuth, getAdminLoginActivity);

// Notifications log
router.get("/notifications", requireAdminAuth, getAllNotifications);

export default router;
