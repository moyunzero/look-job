import { z } from "zod";

export const jobMatchSchema = z.object({
  matchScore: z.number().int().min(0).max(100),
  matchReason: z.string(),
  matchedSkills: z.array(z.string()),
  missingSkills: z.array(z.string()),
});

export const batchJobMatchItemSchema = jobMatchSchema.extend({
  jobIndex: z.number().int().min(0),
});

export const batchJobMatchSchema = z.object({
  matches: z.array(batchJobMatchItemSchema),
});

export type JobMatchSchema = z.infer<typeof jobMatchSchema>;
export type BatchJobMatchSchema = z.infer<typeof batchJobMatchSchema>;
