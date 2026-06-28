import type { ProfileFormData } from "@/types";

/** Fills every field required for `calculateProfileCompletion().isComplete`. */
export function completeProfileForm(email: string): ProfileFormData {
  return {
    fullName: "Test User",
    email,
    phone: "+1 555 123 4567",
    location: "San Francisco, USA",
    linkedinUrl: "https://linkedin.com/in/testuser",
    portfolioUrl: "https://github.com/testuser",
    workAuthorization: "citizen",
    currentTitle: "Frontend Engineer",
    experienceLevel: "mid",
    yearsExperience: "4",
    skills: ["React", "TypeScript", "Next.js"],
    industries: ["Technology"],
    workExperience: [
      {
        company: "Acme Corp",
        title: "Frontend Engineer",
        startDate: "2022-01",
        endDate: "",
        current: true,
        responsibilities:
          "Built product UI with React and Next.js. Improved Core Web Vitals.",
      },
    ],
    degree: "bachelor",
    fieldOfStudy: "Computer Science",
    institution: "State University",
    graduationYear: "2020",
    jobTitlesSeeking: ["Frontend Engineer", "React Developer"],
    remotePreference: "hybrid",
    salaryExpectation: "$120,000",
    preferredLocations: ["San Francisco", "Remote"],
    coverLetterTone: "formal",
  };
}
