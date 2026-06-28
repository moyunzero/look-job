import { FindJobsTablePreview } from "@/components/homepage/FindJobsTablePreview";
import { PreviewFrame } from "@/components/homepage/PreviewFrame";

const features = [
  {
    title: "Find jobs that actually fit",
    description:
      "LookJob searches thousands of listings and scores each one against your profile so you only focus on roles that match your skills and goals.",
  },
  {
    title: "Know the Company Before You Apply",
    description:
      "Our agent researches each company across their public web pages and builds a dossier — overview, tech stack, culture, and interview prep.",
  },
  {
    title: "Keep track of every application",
    description:
      "Your dashboard tracks every search, match, and company research so you always know where you stand in your job hunt.",
  },
] as const;

export function Features() {
  return (
    <section className="bg-surface px-6 py-16 lg:px-8 lg:py-24">
      <div className="mx-auto max-w-[1440px]">
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
          <div>
            <h2 className="text-3xl font-semibold leading-tight text-text-primary sm:text-4xl">
              Manage Your Job Search
              <br />
              With Ease
            </h2>
            <ul className="mt-10 flex flex-col gap-8">
              {features.map((feature) => (
                <li key={feature.title}>
                  <h3 className="text-sm font-medium text-text-primary">
                    {feature.title}
                  </h3>
                  <p className="mt-2 text-sm leading-5 text-text-secondary">
                    {feature.description}
                  </p>
                </li>
              ))}
            </ul>
          </div>

          <PreviewFrame maxHeight="max-h-[440px]" aria-label="LookJob job listings preview">
            <FindJobsTablePreview />
          </PreviewFrame>
        </div>
      </div>
    </section>
  );
}
