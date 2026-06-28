import { CtaButtons } from "@/components/homepage/CtaButtons";
import { DashboardPreview } from "@/components/homepage/DashboardPreview";
import { PreviewFrame } from "@/components/homepage/PreviewFrame";

export function Hero() {
  return (
    <section className="bg-hero-gradient px-6 pb-16 pt-12 lg:px-8 lg:pb-24 lg:pt-16">
      <div className="mx-auto max-w-[1440px]">
        <div className="mx-auto max-w-3xl text-center">
          <h1 className="text-4xl font-semibold leading-tight tracking-tight text-text-primary sm:text-5xl lg:text-[56px] lg:leading-[1.1]">
            Job hunting is hard.
            <br />
            Your tools shouldn&apos;t be.
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-6 text-text-secondary sm:text-lg">
            Stop applying blind. LookJob finds the jobs, researches the companies,
            and gives you everything you need to stand out.
          </p>
          <CtaButtons className="mt-8" />
        </div>

        <div className="mx-auto mt-12 max-w-5xl lg:mt-16">
          <PreviewFrame maxHeight="max-h-[560px]" aria-label="LookJob dashboard preview">
            <DashboardPreview />
          </PreviewFrame>
        </div>
      </div>
    </section>
  );
}
