import { z } from "zod";

const workExperienceRoleSchema = z.object({
  company: z.string(),
  title: z.string(),
  startDate: z.string(),
  endDate: z.string(),
  current: z.boolean(),
  responsibilities: z.string(),
});

export const profileExtractSchema = z.object({
  fullName: z.string(),
  phone: z.string(),
  location: z.string(),
  linkedinUrl: z.string(),
  portfolioUrl: z.string(),
  workAuthorization: z.string(),
  currentTitle: z.string(),
  experienceLevel: z.string(),
  yearsExperience: z.string(),
  skills: z.array(z.string()),
  industries: z.array(z.string()),
  workExperience: z.array(workExperienceRoleSchema),
  degree: z.string(),
  fieldOfStudy: z.string(),
  institution: z.string(),
  graduationYear: z.string(),
  jobTitlesSeeking: z.array(z.string()),
  remotePreference: z.string(),
  salaryExpectation: z.string(),
  preferredLocations: z.array(z.string()),
  coverLetterTone: z.string(),
});

export type ProfileExtractResult = z.infer<typeof profileExtractSchema>;
