import Link from "next/link";
import { Logo } from "@/components/layout/Logo";

export function Navbar() {
  return (
    <header className="sticky top-0 z-50 w-full border-b border-border bg-surface">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-6 lg:px-8">
        <Logo />

        <Link
          href="/login"
          className="rounded-md bg-overlay-dark px-4 py-2 text-sm font-medium text-accent-foreground transition-opacity hover:opacity-90"
        >
          Start for Free
        </Link>
      </div>
    </header>
  );
}
