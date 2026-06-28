import { CompanyAvatar } from "@/components/find-jobs/CompanyAvatar";
import { JobSourceBadge } from "@/components/find-jobs/JobSourceBadge";
import { MatchScoreBar } from "@/components/find-jobs/MatchScoreBar";
import { MOCK_JOBS } from "@/lib/mock-jobs";

const PREVIEW_JOBS = MOCK_JOBS.slice(0, 6);

export function FindJobsTablePreview() {
  return (
    <div className="bg-background">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-left">
          <thead>
            <tr className="border-b border-border bg-surface">
              {[
                "Company",
                "Role",
                "Match Score",
                "Salary Est.",
                "Source",
                "Date Found",
              ].map((heading) => (
                <th
                  key={heading}
                  className="px-6 py-3 text-xs font-medium tracking-wide text-text-secondary uppercase"
                >
                  {heading}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {PREVIEW_JOBS.map((job, index) => (
              <tr
                key={job.id}
                className="border-b border-border bg-surface last:border-b-0"
              >
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3 text-sm font-medium text-text-primary">
                    <CompanyAvatar company={job.company} index={index} />
                    {job.company}
                  </div>
                </td>
                <td className="px-6 py-4 text-sm text-text-primary">{job.role}</td>
                <td className="px-6 py-4">
                  <MatchScoreBar score={job.matchScore} />
                </td>
                <td className="px-6 py-4 text-sm text-text-primary">{job.salaryEst}</td>
                <td className="px-6 py-4">
                  <JobSourceBadge source={job.source} provider={job.provider} />
                </td>
                <td className="px-6 py-4 text-sm text-text-muted">{job.dateFound}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
