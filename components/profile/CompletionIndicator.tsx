type CompletionIndicatorProps = {
  percent: number;
  missingFields: readonly string[];
};

function ringStroke(percent: number, isComplete: boolean): string {
  if (isComplete || percent >= 90) {
    return "var(--color-success)";
  }
  if (percent >= 70) {
    return "var(--color-success-alt)";
  }
  if (percent >= 50) {
    return "var(--color-warning)";
  }
  return "var(--color-text-muted)";
}

export function CompletionIndicator({
  percent,
  missingFields,
}: CompletionIndicatorProps) {
  const isComplete = missingFields.length === 0;
  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (percent / 100) * circumference;
  const stroke = ringStroke(percent, isComplete);

  return (
    <div className="flex flex-col gap-6 rounded-2xl border border-border bg-surface p-6 shadow-card sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h2 className="text-base font-semibold text-text-primary">
          {isComplete ? "Profile complete" : "Profile needs attention"}
        </h2>
        <p className="mt-1 text-sm text-text-secondary">
          {isComplete
            ? "Your profile is ready for job matching and resume generation."
            : "Complete the missing fields below to improve your job match scores."}
        </p>
        {!isComplete && missingFields.length > 0 ? (
          <div className="mt-4 flex flex-wrap gap-2">
            {missingFields.map((field) => (
              <span
                key={field}
                className="rounded-full bg-accent-muted px-2 py-0.5 text-xs font-medium text-accent"
              >
                {field}
              </span>
            ))}
          </div>
        ) : null}
      </div>

      <div className="relative inline-flex shrink-0 self-start sm:self-center">
        <svg
          width="88"
          height="88"
          viewBox="0 0 88 88"
          className="-rotate-90"
          aria-hidden
        >
          <circle
            cx="44"
            cy="44"
            r={radius}
            fill="none"
            stroke="var(--color-border-light)"
            strokeWidth="8"
          />
          <circle
            cx="44"
            cy="44"
            r={radius}
            fill="none"
            stroke={stroke}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
          />
        </svg>
        <span
          className={`absolute inset-0 flex items-center justify-center text-xl font-semibold leading-none ${isComplete || percent >= 70 ? "text-success" : "text-text-primary"}`}
          aria-label={`${percent}% complete`}
        >
          {percent}%
        </span>
      </div>
    </div>
  );
}
