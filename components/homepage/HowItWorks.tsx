import { MatchScorePreview } from "@/components/homepage/MatchScorePreview";
import { PreviewFrame } from "@/components/homepage/PreviewFrame";

const steps = [
  {
    title: "Understand your match score",
    description:
      "See exactly why each job fits — matched skills, gaps, and a clear AI explanation so you know where you stand.",
  },
  {
    title: "AI-Powered Job Matching",
    description:
      "Every listing is scored 0–100 against your real profile. High matches get highlighted; you decide what to pursue.",
  },
  {
    title: "Focus on the right roles",
    description:
      "Filter by match score, sort by relevance, and skip the noise. Spend your energy on applications that actually matter.",
  },
] as const;

export function HowItWorks() {
  return (
    <section className="bg-background px-6 py-16 lg:px-8 lg:py-24">
      <div className="mx-auto max-w-[1440px]">
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
          <div className="order-2 lg:order-1">
            <PreviewFrame maxHeight="max-h-[480px]" aria-label="LookJob match score preview">
              <MatchScorePreview />
            </PreviewFrame>
          </div>

          <div className="order-1 lg:order-2">
            <h2 className="text-3xl font-semibold leading-tight text-text-primary sm:text-4xl">
              Apply With More Confidence,
              <br />
              Every Time
            </h2>
            <ul className="mt-10 flex flex-col gap-8">
              {steps.map((step) => (
                <li key={step.title}>
                  <h3 className="text-sm font-medium text-text-primary">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-5 text-text-secondary">
                    {step.description}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
