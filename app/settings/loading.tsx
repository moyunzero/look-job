import { AppNavbar } from "@/components/layout/AppNavbar";

export default function SettingsLoading() {
  return (
    <div className="min-h-full bg-background">
      <AppNavbar active="settings" />
      <main className="mx-auto max-w-[1440px] px-6 py-8 lg:px-8">
        <div className="h-8 w-32 animate-pulse rounded bg-surface-secondary" />
        <div className="mt-6 h-64 animate-pulse rounded-2xl bg-surface-secondary" />
      </main>
    </div>
  );
}
