"use client";

import { useState } from "react";
import { CompletionIndicator } from "@/components/profile/CompletionIndicator";
import { ProfileForm } from "@/components/profile/ProfileForm";
import { ResumeUpload } from "@/components/profile/ResumeUpload";
import { calculateProfileCompletion } from "@/lib/profile";
import type { ProfileCompletion, ProfileFormData } from "@/types";

type ProfilePageClientProps = {
  initialForm: ProfileFormData;
  resumeFileName: string | null;
  initialCompletion: ProfileCompletion;
};

export function ProfilePageClient({
  initialForm,
  resumeFileName,
  initialCompletion,
}: ProfilePageClientProps) {
  const [extractedData, setExtractedData] = useState<ProfileFormData | null>(
    null,
  );
  const [hasResume, setHasResume] = useState(Boolean(resumeFileName));
  const [currentForm, setCurrentForm] = useState<ProfileFormData>(initialForm);
  const [prevInitialForm, setPrevInitialForm] = useState(initialForm);
  if (initialForm !== prevInitialForm) {
    setPrevInitialForm(initialForm);
    setCurrentForm(initialForm);
  }

  const completion = extractedData
    ? calculateProfileCompletion(extractedData)
    : initialCompletion;

  return (
    <>
      <CompletionIndicator
        percent={completion.percent}
        missingFields={completion.missingFields}
      />
      <ResumeUpload
        initialFileName={resumeFileName}
        hasResume={hasResume}
        currentForm={currentForm}
        onResumeUploaded={() => setHasResume(true)}
        onProfileExtracted={setExtractedData}
      />
      <ProfileForm
        initialData={initialForm}
        extractedData={extractedData}
        onFormChange={setCurrentForm}
      />
    </>
  );
}
