import { Router } from "express";
import { requireAdminAuth } from "../../middlewares/adminAuth.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { cronJobSchema, cronJobUpdateSchema } from "../../utils/validators/cron.validator.js";
import {
  createCronJob, getAllCronJobs, updateCronJob, toggleCronJob, deleteCronJob,
} from "../../controllers/admin/cron.controller.js";

const router = Router();

router.use(requireAdminAuth);

router.post("/", validate(cronJobSchema), createCronJob);
router.get("/", getAllCronJobs);
router.put("/:id", validate(cronJobUpdateSchema), updateCronJob);
router.patch("/:id/toggle", toggleCronJob);
router.delete("/:id", deleteCronJob);

export default router;
