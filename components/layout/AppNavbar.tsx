"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { SignOutButton } from "@/components/auth/SignOutButton";
import { Logo } from "@/components/layout/Logo";

type AppNavbarProps = {
  active: "dashboard" | "find-jobs" | "profile" | "settings";
};

const links = [
  { href: "/dashboard", label: "Dashboard", key: "dashboard" as const },
  { href: "/find-jobs", label: "Find Jobs", key: "find-jobs" as const },
  { href: "/profile", label: "Profile", key: "profile" as const },
  { href: "/settings", label: "Settings", key: "settings" as const },
];

function linkClass(active: boolean): string {
  return active
    ? "text-sm font-medium text-accent"
    : "text-sm font-medium text-text-dark hover:text-accent";
}

export function AppNavbar({ active }: AppNavbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [prevActive, setPrevActive] = useState(active);
  if (active !== prevActive) {
    setPrevActive(active);
    setMenuOpen(false);
  }

  useEffect(() => {
    if (!menuOpen) {
      return;
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  return (
    <header className="border-b border-border bg-surface">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-6 lg:px-8">
        <Logo />

        <nav className="hidden items-center gap-6 md:flex">
          {links.map((link) => (
            <Link key={link.key} href={link.href} className={linkClass(link.key === active)}>
              {link.label}
            </Link>
          ))}
          <SignOutButton className="text-sm font-medium text-text-secondary hover:text-text-primary" />
        </nav>

        <button
          type="button"
          className="inline-flex items-center justify-center rounded-md border border-border bg-surface p-2 text-text-primary md:hidden"
          aria-expanded={menuOpen}
          aria-controls="app-mobile-nav"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
            </svg>
          ) : (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
            </svg>
          )}
        </button>
      </div>

      {menuOpen && (
        <>
          <button
            type="button"
            className="fixed inset-0 z-40 bg-overlay-dark/20 md:hidden"
            aria-label="Close menu"
            onClick={() => setMenuOpen(false)}
          />
          <nav
            id="app-mobile-nav"
            className="relative z-50 border-t border-border bg-surface px-6 py-4 md:hidden"
          >
            <ul className="flex flex-col gap-1">
              {links.map((link) => (
                <li key={link.key}>
                  <Link
                    href={link.href}
                    className={`block rounded-md px-3 py-2 ${linkClass(link.key === active)}`}
                    onClick={() => setMenuOpen(false)}
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
              <li className="mt-2 border-t border-border pt-3">
                <SignOutButton className="block w-full rounded-md px-3 py-2 text-left text-sm font-medium text-text-secondary hover:bg-surface-secondary hover:text-text-primary" />
              </li>
            </ul>
          </nav>
        </>
      )}
    </header>
  );
}
