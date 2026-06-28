import Link from "next/link";

type CtaButtonsProps = {
  className?: string;
};

export function CtaButtons({ className }: CtaButtonsProps) {
  return (
    <div
      className={`flex flex-wrap items-center justify-center gap-3 ${className ?? ""}`}
    >
      <Link
        href="/login"
        className="rounded-md bg-overlay-dark px-4 py-2 text-sm font-medium text-accent-foreground transition-opacity hover:opacity-90"
      >
        Get Started
      </Link>
      <Link
        href="/login"
        className="rounded-md border border-border bg-surface px-4 py-2 text-sm font-medium text-text-primary transition-colors hover:bg-surface-secondary"
      >
        Find Your First Match
      </Link>
    </div>
  );
}
