import { redirect } from "next/navigation";
import { AppNavbar } from "@/components/layout/AppNavbar";
import { SettingsPageClient } from "@/components/settings/SettingsPageClient";
import { getCurrentUser } from "@/lib/auth";
import { getUserLlmSettingsPublic } from "@/lib/llm-settings-server";

export default async function SettingsPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const settings = await getUserLlmSettingsPublic(user.id);

  return (
    <div className="min-h-full bg-background">
      <AppNavbar active="settings" />

      <main className="mx-auto flex max-w-[1440px] flex-col gap-6 px-6 py-8 lg:px-8">
        <div>
          <h1 className="text-base font-semibold text-text-primary">Settings</h1>
          <p className="mt-1 text-sm text-text-secondary">
            Optional: use your own LLM provider for AI features in LookJob.
          </p>
        </div>

        <SettingsPageClient initialSettings={settings} />
      </main>
    </div>
  );
}
