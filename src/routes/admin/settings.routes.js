import { Router } from "express";
import { requireAdminAuth, requireRole } from "../../middlewares/adminAuth.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";

import {
  getAllCoupons, createCoupon, updateCoupon, deleteCoupon,
} from "../../controllers/admin/coupon.controller.js";
import {
  getDeliveryFeeRules, saveDeliveryFeeRules, deleteDeliveryFeeRule,
} from "../../controllers/admin/deliveryFee.controller.js";
import {
  getAllSettings, getSettingByKey, upsertSetting,
} from "../../controllers/admin/siteSettings.controller.js";
import { getAllPolicies, upsertPolicy } from "../../controllers/admin/policy.controller.js";
import { getActivityLogs, revertActivity } from "../../controllers/admin/activityLog.controller.js";
import { exportBackup, restoreBackup } from "../../controllers/admin/backup.controller.js";
import { updateAccount } from "../../controllers/admin/account.controller.js";

import {
  couponSchema, deliveryFeeBulkSchema, siteSettingSchema, policySchema,
  accountUpdateSchema, restoreBackupSchema,
} from "../../utils/validators/settings.validator.js";

const router = Router();
router.use(requireAdminAuth);

// ---- Coupons ----
router.get("/coupons", getAllCoupons);
router.post("/coupons", validate(couponSchema), createCoupon);
router.put("/coupons/:id", validate(couponSchema.partial()), updateCoupon);
router.delete("/coupons/:id", deleteCoupon);

// ---- Delivery Fee ----
router.get("/delivery-fee", getDeliveryFeeRules);
router.put("/delivery-fee", validate(deliveryFeeBulkSchema), saveDeliveryFeeRules);
router.delete("/delivery-fee/:id", deleteDeliveryFeeRule);

// ---- Site Settings (about / contact / social links / section visibility / receipt) ----
router.get("/settings", getAllSettings);
router.get("/settings/:key", getSettingByKey);
router.put("/settings/:key", validate(siteSettingSchema), upsertSetting);

// ---- Policies (shipping / faq / terms / privacy) ----
router.get("/policies", getAllPolicies);
router.put("/policies/:type", validate(policySchema), upsertPolicy);

// ---- Activity & Trash ----
router.get("/activity-log", getActivityLogs);
router.put("/activity-log/:id/revert", revertActivity);

// ---- Backup & Restore (super_admin only — destructive) ----
router.get("/backup", requireRole("super_admin"), exportBackup);
router.post("/backup/restore", requireRole("super_admin"), validate(restoreBackupSchema), restoreBackup);

// ---- Account Settings (update own login credentials) ----
router.put("/account", validate(accountUpdateSchema), updateAccount);

export default router;
