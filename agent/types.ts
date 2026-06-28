export type JobMatchResult = {
  matchScore: number;
  matchReason: string;
  matchedSkills: string[];
  missingSkills: string[];
};

export type DiscoverJobsResult = {
  success: boolean;
  totalFound?: number;
  strongMatches?: number;
  runId?: string;
  error?: string;
};
