import { z } from "zod";

export const cronJobSchema = z.object({
  jobName: z.string().min(1, "Job name is required").max(150),
  targetTable: z.string().min(1, "Target table is required").max(100),
  retentionDays: z.number().int().min(1).default(30),
  isActive: z.boolean().default(true),
});

export const cronJobUpdateSchema = z.object({
  jobName: z.string().max(150).optional(),
  targetTable: z.string().max(100).optional(),
  retentionDays: z.number().int().min(1).optional(),
  isActive: z.boolean().optional(),
});
