import "dotenv/config";
import app from "./app.js";
import logger from "./utils/logger.js";
import { initCronJobs } from "./cron/index.js";

const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, async () => {
  logger.info(`Server running on http://localhost:${PORT}`);
  try {
    await initCronJobs();
    logger.info("Cron jobs initialized");
  } catch (err) {
    logger.error("Failed to init cron jobs", { message: err.message });
  }
});

process.on("uncaughtException", (err) => {
  logger.error("Uncaught Exception", { message: err.message, stack: err.stack });
  process.exit(1);
});

process.on("unhandledRejection", (reason) => {
  logger.error("Unhandled Rejection", {
    reason: reason instanceof Error ? reason.message : reason,
  });
  server.close(() => process.exit(1));
});
