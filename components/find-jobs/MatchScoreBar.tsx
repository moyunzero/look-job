type MatchScoreBarProps = {
  score: number;
};

function fillClass(score: number): string {
  if (score >= 80) {
    return "bg-success";
  }
  if (score >= 60) {
    return "bg-info";
  }
  return "bg-warning";
}

export function MatchScoreBar({ score }: MatchScoreBarProps) {
  const width = Math.min(100, Math.max(0, score));

  return (
    <div className="flex min-w-[120px] items-center gap-2">
      <div className="h-1 flex-1 overflow-hidden rounded-full bg-border-light">
        <div
          className={`h-full rounded-full ${fillClass(score)}`}
          style={{ width: `${width}%` }}
        />
      </div>
      <span className="w-9 text-right text-sm font-medium text-text-primary">
        {score}%
      </span>
    </div>
  );
}
