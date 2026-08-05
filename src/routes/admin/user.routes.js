import { Router } from "express";
import { requireAdminAuth, requireRole } from "../../middlewares/adminAuth.middleware.js";
import { getAllUsers, getUserById, getLoginAttempts } from "../../controllers/admin/user.controller.js";

const router = Router();

// All admin user routes require admin auth
router.use(requireAdminAuth);

// Both super_admin and manager can view users
router.get("/", requireRole("super_admin", "manager"), getAllUsers);
router.get("/:id", requireRole("super_admin", "manager"), getUserById);

// Only super_admin can view fraud detection logs
router.get("/login-attempts", requireRole("super_admin"), getLoginAttempts);

export default router;
