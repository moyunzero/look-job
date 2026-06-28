import { redirect } from "next/navigation";
import { FindJobsPageClient } from "@/components/find-jobs/FindJobsPageClient";
import { AppNavbar } from "@/components/layout/AppNavbar";
import { getCurrentUser } from "@/lib/auth";
import { getJobsForUser, type JobsQueryOptions } from "@/lib/jobs-server";
import { getProfileForUser } from "@/lib/profile-server";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function FindJobsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const params = await searchParams;

  const options: JobsQueryOptions = {
    page: params.page ? parseInt(String(params.page), 10) : undefined,
    matchFilter: (params.filter as JobsQueryOptions["matchFilter"]) ?? undefined,
    sort: (params.sort as JobsQueryOptions["sort"]) ?? undefined,
    query: typeof params.q === "string" ? params.q : undefined,
  };

  const { jobs, total } = await getJobsForUser(user.id, options);
  const { form } = await getProfileForUser(user.id, user.email ?? "");

  const defaultJobTitle = form.jobTitlesSeeking[0] ?? "";
  const defaultLocation = form.preferredLocations.join(", ") || form.location || "";

  return (
    <div className="min-h-full bg-background">
      <AppNavbar active="find-jobs" />

      <main className="mx-auto flex max-w-[1440px] flex-col gap-6 px-6 py-8 lg:px-8">
        <FindJobsPageClient
          jobs={jobs}
          total={total}
          defaultJobTitle={defaultJobTitle}
          defaultLocation={defaultLocation}
        />
      </main>
    </div>
  );
}
