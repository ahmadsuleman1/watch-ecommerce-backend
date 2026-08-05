import cron from "node-cron";
import { eq } from "drizzle-orm";
import { db } from "../db/index.js";
import { cronJobs } from "../db/schema/index.js";
import { runCartCleanup } from "./jobs/cleanup.job.js";
import { runLowStockAlerts } from "./jobs/lowStock.job.js";

// Store active cron tasks so we can stop them when reloading
let activeTasks = {};

export const initCronJobs = async () => {
  console.log("[Cron] Initializing cron jobs...");
  await reloadCronJobs();
};

export const reloadCronJobs = async () => {
  try {
    // Stop all running jobs
    for (const jobId in activeTasks) {
      activeTasks[jobId].stop();
    }
    activeTasks = {};

    // Fetch active jobs from DB
    const jobs = await db.query.cronJobs.findMany({
      where: eq(cronJobs.isActive, true),
    });

    for (const job of jobs) {
      // For simplicity, we run cleanup jobs every day at midnight.
      // In a real system, you might store the cron expression in the DB.
      const schedule = "0 0 * * *"; // Midnight every day

      const task = cron.schedule(schedule, async () => {
        console.log(`[Cron] Running job: ${job.jobName}`);
        
        try {
          if (job.targetTable === "cart") {
            await runCartCleanup(job.retentionDays);
          } else if (job.targetTable === "product_variants") {
             await runLowStockAlerts();
          }

          // Update lastRunAt
          await db
            .update(cronJobs)
            .set({ lastRunAt: new Date() })
            .where(eq(cronJobs.id, job.id));

        } catch (err) {
          console.error(`[Cron] Error executing job ${job.jobName}:`, err);
        }
      });

      activeTasks[job.id] = task;
      console.log(`[Cron] Scheduled job: ${job.jobName} for table ${job.targetTable}`);
    }
  } catch (error) {
    console.error("[Cron] Failed to reload cron jobs:", error);
  }
};
