import type { MockJob } from "@/types";

const COMPANIES = [
  "Vercel",
  "Stripe",
  "Linear",
  "Notion",
  "OpenAI",
  "Figma",
  "Arc",
  "Supabase",
  "Cloudflare",
  "Datadog",
  "Shopify",
  "Airbnb",
  "Discord",
  "GitHub",
  "Netflix",
  "Spotify",
  "Coinbase",
  "Robinhood",
  "Plaid",
  "Retool",
  "Vercel",
  "Hashicorp",
  "MongoDB",
  "Twilio",
];

const ROLES = [
  "Senior Frontend Engineer",
  "Staff UI Engineer",
  "Frontend Engineer",
  "React Developer",
  "Software Engineer, UI",
  "Web Engineer",
  "Product Engineer",
  "UI Engineer",
];

const SALARIES = [
  "$140k – $180k",
  "$150k – $190k",
  "$160k – $200k",
  "$170k – $220k",
  "$180k – $230k",
  "$200k – $280k",
  "$130k – $170k",
];

const DATE_LABELS = [
  "2 hours ago",
  "Yesterday",
  "2 days ago",
  "3 days ago",
  "4 days ago",
  "5 days ago",
  "1 week ago",
];

function daysAgo(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString();
}

/** 24 mock jobs — matches find-jobs.png first page + pagination total */
export const MOCK_JOBS: MockJob[] = [
  {
    id: "job-001",
    company: "Vercel",
    role: "Senior Frontend Engineer",
    matchScore: 96,
    salaryEst: "$160k – $200k",
    source: "search",
    provider: "adzuna",
    dateFound: "2 hours ago",
    foundAt: daysAgo(0),
  },
  {
    id: "job-002",
    company: "Stripe",
    role: "Staff UI Engineer",
    matchScore: 94,
    salaryEst: "$180k – $230k",
    source: "search",
    provider: "adzuna",
    dateFound: "Yesterday",
    foundAt: daysAgo(1),
  },
  {
    id: "job-003",
    company: "Linear",
    role: "Frontend Engineer",
    matchScore: 88,
    salaryEst: "$150k – $190k",
    source: "search",
    provider: "adzuna",
    dateFound: "Yesterday",
    foundAt: daysAgo(1),
  },
  {
    id: "job-004",
    company: "Notion",
    role: "Senior Frontend Engineer",
    matchScore: 85,
    salaryEst: "$140k – $180k",
    source: "search",
    provider: "adzuna",
    dateFound: "2 days ago",
    foundAt: daysAgo(2),
  },
  {
    id: "job-005",
    company: "OpenAI",
    role: "Frontend Engineer",
    matchScore: 72,
    salaryEst: "$200k – $280k",
    source: "search",
    provider: "adzuna",
    dateFound: "3 days ago",
    foundAt: daysAgo(3),
  },
  {
    id: "job-006",
    company: "Figma",
    role: "Staff UI Engineer",
    matchScore: 91,
    salaryEst: "$170k – $220k",
    source: "search",
    provider: "adzuna",
    dateFound: "4 days ago",
    foundAt: daysAgo(4),
  },
  ...Array.from({ length: 18 }, (_, i) => {
    const n = i + 7;
    const company = COMPANIES[n % COMPANIES.length];
    const matchScore = 55 + ((n * 13) % 45);
    return {
      id: `job-${String(n).padStart(3, "0")}`,
      company,
      role: ROLES[n % ROLES.length],
      matchScore,
      salaryEst: SALARIES[n % SALARIES.length],
      source: (n % 5 === 0 ? "url" : "search") as MockJob["source"],
      provider: (n % 5 === 0 ? null : "adzuna"),
      dateFound: DATE_LABELS[n % DATE_LABELS.length],
      foundAt: daysAgo(n % 14),
    };
  }),
];

export const MOCK_SEARCH_SUCCESS = {
  totalFound: 8,
  strongMatches: 4,
};

export const JOBS_PER_PAGE = 6;
