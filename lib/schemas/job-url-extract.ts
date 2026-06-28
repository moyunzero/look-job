import { z } from "zod";

export const jobUrlExtractSchema = z.object({
  title: z.string().describe("Job title from the posting"),
  company: z.string().describe("Employer or company name"),
  location: z.string().optional().describe("Location if stated"),
  salary: z.string().optional().describe("Salary or pay range if stated"),
  description: z
    .string()
    .describe("Role summary and requirements from the posting"),
});

export type JobUrlExtract = z.infer<typeof jobUrlExtractSchema>;
