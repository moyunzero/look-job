import type {
  ProfileCompletion,
  ProfileFormData,
  ProfileRow,
  WorkExperienceRole,
} from "@/types";

const REQUIRED_CHECKS: {
  label: string;
  check: (form: ProfileFormData) => boolean;
}[] = [
  { label: "PHONE", check: (form) => form.phone.trim().length > 0 },
  { label: "LOCATION", check: (form) => form.location.trim().length > 0 },
  {
    label: "FULL NAME",
    check: (form) => form.fullName.trim().length > 0,
  },
  {
    label: "JOB TITLE",
    check: (form) => form.currentTitle.trim().length > 0,
  },
  {
    label: "EXPERIENCE",
    check: (form) =>
      form.experienceLevel.length > 0 && form.yearsExperience.trim().length > 0,
  },
  { label: "SKILLS", check: (form) => form.skills.length > 0 },
  {
    label: "EDUCATION",
    check: (form) =>
      form.institution.trim().length > 0 &&
      form.graduationYear.trim().length > 0,
  },
  {
    label: "JOB TITLES",
    check: (form) => form.jobTitlesSeeking.length > 0,
  },
  {
    label: "WORK HISTORY",
    check: (form) =>
      form.workExperience.some(
        (role) => role.company.trim().length > 0 && role.title.trim().length > 0,
      ),
  },
];

export function emptyProfileForm(email: string): ProfileFormData {
  return {
    fullName: "",
    email,
    phone: "",
    location: "",
    linkedinUrl: "",
    portfolioUrl: "",
    workAuthorization: "citizen",
    currentTitle: "",
    experienceLevel: "junior",
    yearsExperience: "",
    skills: [],
    industries: [],
    workExperience: [],
    degree: "bachelor",
    fieldOfStudy: "",
    institution: "",
    graduationYear: "",
    jobTitlesSeeking: [],
    remotePreference: "any",
    salaryExpectation: "",
    preferredLocations: [],
    coverLetterTone: "formal",
  };
}

export function calculateProfileCompletion(
  form: ProfileFormData,
): ProfileCompletion {
  const passed = REQUIRED_CHECKS.filter((item) => item.check(form));
  const missingFields = REQUIRED_CHECKS.filter((item) => !item.check(form)).map(
    (item) => item.label,
  );
  const percent = Math.round((passed.length / REQUIRED_CHECKS.length) * 100);

  return {
    percent,
    missingFields,
    isComplete: missingFields.length === 0,
  };
}

function parseWorkExperience(value: unknown): WorkExperienceRole[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .filter((item): item is Record<string, unknown> => typeof item === "object")
    .map((item) => ({
      company: String(item.company ?? ""),
      title: String(item.title ?? ""),
      startDate: String(item.startDate ?? item.start_date ?? ""),
      endDate: String(item.endDate ?? item.end_date ?? ""),
      current: Boolean(item.current),
      responsibilities: String(item.responsibilities ?? ""),
    }));
}

export function profileRowToForm(row: ProfileRow): ProfileFormData {
  const education =
    row.education && typeof row.education === "object"
      ? (row.education as Record<string, unknown>)
      : {};

  return {
    fullName: row.full_name ?? "",
    email: row.email ?? "",
    phone: row.phone ?? "",
    location: row.location ?? "",
    linkedinUrl: row.linkedin_url ?? "",
    portfolioUrl: row.portfolio_url ?? "",
    workAuthorization: row.work_authorization ?? "citizen",
    currentTitle: row.current_title ?? "",
    experienceLevel: row.experience_level ?? "junior",
    yearsExperience:
      row.years_experience !== null ? String(row.years_experience) : "",
    skills: row.skills ?? [],
    industries: row.industries ?? [],
    workExperience: parseWorkExperience(row.work_experience),
    degree: String(education.degree ?? ""),
    fieldOfStudy: String(
      education.fieldOfStudy ?? education.field_of_study ?? "",
    ),
    institution: String(education.institution ?? ""),
    graduationYear: String(
      education.graduationYear ?? education.graduation_year ?? "",
    ),
    jobTitlesSeeking: row.job_titles_seeking ?? [],
    remotePreference: row.remote_preference ?? "any",
    salaryExpectation: row.salary_expectation ?? "",
    preferredLocations: row.preferred_locations ?? [],
    coverLetterTone: row.cover_letter_tone ?? "formal",
  };
}

export function profileFormToRow(
  userId: string,
  form: ProfileFormData,
  isComplete: boolean,
  resumePdfUrl?: string | null,
): Omit<ProfileRow, "is_complete"> & { is_complete: boolean } {
  return {
    id: userId,
    full_name: form.fullName.trim() || null,
    email: form.email.trim() || null,
    phone: form.phone.trim() || null,
    location: form.location.trim() || null,
    current_title: form.currentTitle.trim() || null,
    experience_level: form.experienceLevel || null,
    years_experience: form.yearsExperience
      ? Number.parseInt(form.yearsExperience, 10)
      : null,
    skills: form.skills,
    industries: form.industries,
    work_experience: form.workExperience,
    education: {
      degree: form.degree,
      field_of_study: form.fieldOfStudy,
      institution: form.institution,
      graduation_year: form.graduationYear,
    },
    job_titles_seeking: form.jobTitlesSeeking,
    remote_preference: form.remotePreference || null,
    preferred_locations: form.preferredLocations,
    salary_expectation: form.salaryExpectation.trim() || null,
    cover_letter_tone: form.coverLetterTone || null,
    linkedin_url: form.linkedinUrl.trim() || null,
    portfolio_url: form.portfolioUrl.trim() || null,
    work_authorization: form.workAuthorization || null,
    resume_pdf_url: resumePdfUrl ?? null,
    is_complete: isComplete,
  };
}
