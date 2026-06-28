const AVATAR_CLASSES = [
  "bg-accent-muted text-accent",
  "bg-info-lightest text-info-foreground",
  "bg-success-lightest text-success-foreground",
  "bg-surface-secondary text-text-secondary",
] as const;

type CompanyAvatarProps = {
  company: string;
  index?: number;
};

export function CompanyAvatar({ company, index = 0 }: CompanyAvatarProps) {
  const initial = company.charAt(0).toUpperCase();
  const colorClass = AVATAR_CLASSES[index % AVATAR_CLASSES.length];

  return (
    <span
      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-xs font-semibold ${colorClass}`}
      aria-hidden
    >
      {initial}
    </span>
  );
}
