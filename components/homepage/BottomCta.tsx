import { CtaButtons } from "@/components/homepage/CtaButtons";

export function BottomCta() {
  return (
    <section className="bg-hero-gradient px-6 py-16 lg:px-8 lg:py-24">
      <div className="mx-auto max-w-[1440px]">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-semibold leading-tight text-text-primary sm:text-4xl">
            Your next job search can feel a lot less overwhelming
          </h2>
          <p className="mt-4 text-base leading-6 text-text-secondary sm:text-lg">
            Set up your profile, upload your resume, and start finding matches
            in minutes.
          </p>
          <CtaButtons className="mt-8" />
        </div>
      </div>
    </section>
  );
}
