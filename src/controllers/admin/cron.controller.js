import { eq } from "drizzle-orm";
import { db } from "../../db/index.js";
import { cronJobs } from "../../db/schema/index.js";
import { reloadCronJobs } from "../../cron/index.js"; // We will build this

// POST /api/v1/admin/cron
export const createCronJob = async (req, res, next) => {
  try {
    const { jobName, targetTable, retentionDays, isActive } = req.body;
    const [newJob] = await db
      .insert(cronJobs)
      .values({ jobName, targetTable, retentionDays, isActive })
      .returning();

    await reloadCronJobs();

    res.status(201).json({ success: true, data: newJob });
  } catch (err) {
    next(err);
  }
};

// GET /api/v1/admin/cron
export const getAllCronJobs = async (req, res, next) => {
  try {
    const jobs = await db.select().from(cronJobs);
    res.json({ success: true, data: jobs });
  } catch (err) {
    next(err);
  }
};

// PUT /api/v1/admin/cron/:id
export const updateCronJob = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { jobName, targetTable, retentionDays, isActive } = req.body;

    const [updatedJob] = await db
      .update(cronJobs)
      .set({ jobName, targetTable, retentionDays, isActive })
      .where(eq(cronJobs.id, id))
      .returning();

    if (!updatedJob) {
      return res.status(404).json({ success: false, message: "Cron job not found" });
    }

    await reloadCronJobs();

    res.json({ success: true, data: updatedJob });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/v1/admin/cron/:id/toggle
export const toggleCronJob = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const job = await db.query.cronJobs.findFirst({ where: eq(cronJobs.id, id) });
    if (!job) return res.status(404).json({ success: false, message: "Cron job not found" });

    const [updatedJob] = await db
      .update(cronJobs)
      .set({ isActive: !job.isActive })
      .where(eq(cronJobs.id, id))
      .returning();

    await reloadCronJobs();

    res.json({ success: true, data: updatedJob });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/v1/admin/cron/:id
export const deleteCronJob = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const [deleted] = await db.delete(cronJobs).where(eq(cronJobs.id, id)).returning();
    
    if (!deleted) return res.status(404).json({ success: false, message: "Cron job not found" });

    await reloadCronJobs();

    res.json({ success: true, message: "Cron job deleted" });
  } catch (err) {
    next(err);
  }
};
