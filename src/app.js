import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import logger from "./utils/logger.js";
import routes from "./routes/index.js";
import { errorHandler, notFoundHandler } from "./middlewares/errorHandler.middleware.js";
import { globalRateLimiter } from "./middlewares/rateLimiter.middleware.js";

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(
  morgan("combined", {
    stream: {
      write: (message) => logger.info(message.trim()),
    },
  })
);
app.use(
  helmet({
    contentSecurityPolicy: false, // API backend hai, isliye CSP disable
    crossOriginEmbedderPolicy: false,
  })
);

app.get("/health", (req, res) => {
  res.json({ success: true, message: "Watch E-commerce API is running" });
});

// Apply global rate limiter to all /api/v1 routes
app.use("/api/v1", globalRateLimiter, routes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
