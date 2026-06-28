export type WorkExperienceRole = {
  company: string;
  title: string;
  startDate: string;
  endDate: string;
  current: boolean;
  responsibilities: string;
};

export type ProfileEducationDb = {
  degree: string;
  field_of_study: string;
  institution: string;
  graduation_year: string;
};

export type ProfileFormData = {
  fullName: string;
  email: string;
  phone: string;
  location: string;
  linkedinUrl: string;
  portfolioUrl: string;
  workAuthorization: string;
  currentTitle: string;
  experienceLevel: string;
  yearsExperience: string;
  skills: string[];
  industries: string[];
  workExperience: WorkExperienceRole[];
  degree: string;
  fieldOfStudy: string;
  institution: string;
  graduationYear: string;
  jobTitlesSeeking: string[];
  remotePreference: string;
  salaryExpectation: string;
  preferredLocations: string[];
  coverLetterTone: string;
};

export type ProfileRow = {
  id: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  location: string | null;
  current_title: string | null;
  experience_level: string | null;
  years_experience: number | null;
  skills: string[] | null;
  industries: string[] | null;
  work_experience: WorkExperienceRole[] | null;
  education: ProfileEducationDb | null;
  job_titles_seeking: string[] | null;
  remote_preference: string | null;
  preferred_locations: string[] | null;
  salary_expectation: string | null;
  cover_letter_tone: string | null;
  linkedin_url: string | null;
  portfolio_url: string | null;
  work_authorization: string | null;
  resume_pdf_url: string | null;
  is_complete: boolean;
};

export type ProfileCompletion = {
  percent: number;
  missingFields: string[];
  isComplete: boolean;
};

export type JobSource = "search" | "url";

/**
 * Normalized job listing from any external provider.
 * This is the common shape used inside the multi-source discovery layer.
 */
export type ExternalJob = {
  provider: string;
  externalId?: string | null;
  title: string;
  company: string;
  location: string;
  description: string;
  url: string;
  salary?: string | null;
  jobType?: string | null;
  postedAt?: string | null;
};

/** Row shape for jobs table */
export type JobRow = {
  id: string;
  run_id: string | null;
  user_id: string;
  source: JobSource;
  provider: string | null;
  source_url: string | null;
  external_apply_url: string | null;
  title: string;
  company: string;
  location: string | null;
  salary: string | null;
  job_type: string | null;
  about_role: string | null;
  responsibilities: string[] | null;
  requirements: string[] | null;
  nice_to_have: string[] | null;
  benefits: string[] | null;
  about_company: string | null;
  match_score: number | null;
  match_reason: string | null;
  matched_skills: string[] | null;
  missing_skills: string[] | null;
  company_research: Record<string, unknown> | null;
  researched_at: string | null;
  tailored_resume_at: string | null;
  applied_at: string | null;
  found_at: string;
};

/** Job row for Find Jobs list UI */
export type JobListItem = {
  id: string;
  company: string;
  role: string;
  matchScore: number;
  salaryEst: string;
  source: JobSource;
  provider: string | null;
  dateFound: string;
  foundAt: string;
};

/** @deprecated Use JobListItem — mock-only type kept for scripts */
export type MockJob = JobListItem;
