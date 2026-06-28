import { redirect } from "next/navigation";
import { AppNavbar } from "@/components/layout/AppNavbar";
import { ProfilePageClient } from "@/components/profile/ProfilePageClient";
import { getCurrentUser } from "@/lib/auth";
import { calculateProfileCompletion } from "@/lib/profile";
import { getProfileForUser } from "@/lib/profile-server";

export default async function ProfilePage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const { form, resumePdfUrl } = await getProfileForUser(user.id, user.email);
  const completion = calculateProfileCompletion(form);

  return (
    <div className="min-h-full bg-background">
      <AppNavbar active="profile" />

      <main className="mx-auto flex max-w-[1440px] flex-col gap-6 px-6 py-8 lg:px-8">
        <ProfilePageClient
          initialForm={form}
          resumeFileName={resumePdfUrl ? "resume.pdf" : null}
          initialCompletion={completion}
        />
      </main>
    </div>
  );
}
