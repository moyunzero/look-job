import { z } from "zod";

const resumeExperienceSchema = z.object({
  company: z.string(),
  title: z.string(),
  dateRange: z.string(),
  bullets: z.array(z.string()).max(4),
});

export const resumeContentSchema = z.object({
  fullName: z.string(),
  headline: z.string(),
  contactLine: z.string(),
  summary: z.string(),
  skills: z.array(z.string()).max(14),
  experience: z.array(resumeExperienceSchema).max(3),
  educationLine: z.string(),
});

export type ResumeContent = z.infer<typeof resumeContentSchema>;
