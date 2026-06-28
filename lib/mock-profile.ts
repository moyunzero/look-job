import { calculateProfileCompletion } from "@/lib/profile";
import type { ProfileFormData } from "@/types";

export type { ProfileFormData, WorkExperienceRole } from "@/types";

export const mockProfile: ProfileFormData = {
  fullName: "Faizan Ali",
  email: "faizan@jsmastery.pro",
  phone: "",
  location: "",
  linkedinUrl: "",
  portfolioUrl: "",
  workAuthorization: "citizen",
  currentTitle: "Frontend Engineer",
  experienceLevel: "junior",
  yearsExperience: "4",
  skills: ["React", "TypeScript", "Next.js", "Tailwind CSS"],
  industries: [],
  workExperience: [
    {
      company: "Vercel",
      title: "Frontend Engineer",
      startDate: "2022-01",
      endDate: "",
      current: true,
      responsibilities:
        "Built Next.js features and optimized web vitals. Led a team of 3 developers.",
    },
  ],
  degree: "high_school",
  fieldOfStudy: "Computer Science",
  institution: "",
  graduationYear: "",
  jobTitlesSeeking: ["Frontend Engineer", "React Developer"],
  remotePreference: "any",
  salaryExpectation: "",
  preferredLocations: [],
  coverLetterTone: "formal",
};

const mockCompletion = calculateProfileCompletion(mockProfile);

export const mockMissingFields = mockCompletion.missingFields;
export const mockCompletionPercent = mockCompletion.percent;
