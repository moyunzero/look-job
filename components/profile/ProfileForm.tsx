"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { saveProfile } from "@/actions/profile";
import type { ProfileFormData, WorkExperienceRole } from "@/types";

const inputClass =
  "w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-text-primary placeholder:text-text-muted focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent";

const labelClass = "text-xs font-medium uppercase tracking-wide text-text-secondary";

type ProfileFormProps = {
  initialData: ProfileFormData;
  extractedData?: ProfileFormData | null;
  onFormChange?: (form: ProfileFormData) => void;
};

function emptyRole(): WorkExperienceRole {
  return {
    company: "",
    title: "",
    startDate: "",
    endDate: "",
    current: false,
    responsibilities: "",
  };
}

export function ProfileForm({
  initialData,
  extractedData = null,
  onFormChange,
}: ProfileFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [form, setForm] = useState<ProfileFormData>(initialData);
  const [saveState, setSaveState] = useState<"idle" | "success" | "error">(
    "idle",
  );
  const [saveError, setSaveError] = useState<string | null>(null);
  const [skillInput, setSkillInput] = useState("");
  const [industryInput, setIndustryInput] = useState("");
  const [jobTitleInput, setJobTitleInput] = useState("");
  const [locationInput, setLocationInput] = useState("");
  const [prevInitialData, setPrevInitialData] = useState(initialData);
  if (initialData !== prevInitialData) {
    setPrevInitialData(initialData);
    setForm(initialData);
  }

  const [prevExtractedData, setPrevExtractedData] = useState<
    ProfileFormData | null | undefined
  >(undefined);
  if (extractedData && extractedData !== prevExtractedData) {
    setPrevExtractedData(extractedData);
    setForm((prev) => ({ ...extractedData, email: prev.email }));
    setSaveState("idle");
    setSaveError(null);
  }

  useEffect(() => {
    onFormChange?.(form);
  }, [form, onFormChange]);

  function updateField<K extends keyof ProfileFormData>(
    key: K,
    value: ProfileFormData[K],
  ) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function addTag(
    key: "skills" | "industries" | "jobTitlesSeeking" | "preferredLocations",
    value: string,
    clear: () => void,
  ) {
    const trimmed = value.trim();
    if (!trimmed || form[key].includes(trimmed)) {
      return;
    }
    updateField(key, [...form[key], trimmed]);
    clear();
  }

  function removeTag(
    key: "skills" | "industries" | "jobTitlesSeeking" | "preferredLocations",
    value: string,
  ) {
    updateField(
      key,
      form[key].filter((item) => item !== value),
    );
  }

  function updateRole(index: number, patch: Partial<WorkExperienceRole>) {
    const next = form.workExperience.map((role, i) =>
      i === index ? { ...role, ...patch } : role,
    );
    updateField("workExperience", next);
  }

  function addRole() {
    if (form.workExperience.length >= 3) {
      return;
    }
    updateField("workExperience", [...form.workExperience, emptyRole()]);
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaveState("idle");
    setSaveError(null);

    startTransition(async () => {
      const result = await saveProfile(form);

      if (result.success) {
        setSaveState("success");
        router.refresh();
        return;
      }

      setSaveState("error");
      setSaveError(result.error ?? "Failed to save profile.");
    });
  }

  return (
    <form
      className="rounded-2xl border border-border bg-surface p-6 shadow-card"
      onSubmit={handleSubmit}
    >
      <h2 className="text-base font-semibold text-text-primary">
        Profile Information
      </h2>

      <section className="mt-8">
        <h3 className="text-sm font-medium text-text-primary">Personal Info</h3>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label="Full Name">
            <input
              className={inputClass}
              value={form.fullName}
              onChange={(e) => updateField("fullName", e.target.value)}
            />
          </Field>
          <Field label="Email">
            <input
              className={`${inputClass} bg-surface-secondary text-text-secondary`}
              value={form.email}
              readOnly
            />
          </Field>
          <Field label="Phone Number">
            <input
              className={inputClass}
              value={form.phone}
              onChange={(e) => updateField("phone", e.target.value)}
              placeholder="(555) 123-4567"
            />
          </Field>
          <Field label="Location">
            <input
              className={inputClass}
              value={form.location}
              onChange={(e) => updateField("location", e.target.value)}
              placeholder="City, Country"
            />
          </Field>
          <Field label="LinkedIn URL">
            <input
              className={inputClass}
              value={form.linkedinUrl}
              onChange={(e) => updateField("linkedinUrl", e.target.value)}
              placeholder="https://linkedin.com/in/..."
            />
          </Field>
          <Field label="Portfolio / GitHub">
            <input
              className={inputClass}
              value={form.portfolioUrl}
              onChange={(e) => updateField("portfolioUrl", e.target.value)}
              placeholder="https://github.com/..."
            />
          </Field>
          <Field label="Work Authorization">
            <select
              className={inputClass}
              value={form.workAuthorization}
              onChange={(e) => updateField("workAuthorization", e.target.value)}
            >
              <option value="citizen">Citizen</option>
              <option value="permanent_resident">Permanent Resident</option>
              <option value="visa_required">Visa Required</option>
            </select>
          </Field>
        </div>
      </section>

      <section className="mt-8 border-t border-border pt-8">
        <h3 className="text-sm font-medium text-text-primary">
          Professional Info
        </h3>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label="Current / Recent Job Title">
            <input
              className={inputClass}
              value={form.currentTitle}
              onChange={(e) => updateField("currentTitle", e.target.value)}
            />
          </Field>
          <Field label="Experience Level">
            <select
              className={inputClass}
              value={form.experienceLevel}
              onChange={(e) => updateField("experienceLevel", e.target.value)}
            >
              <option value="junior">Junior</option>
              <option value="mid">Mid</option>
              <option value="senior">Senior</option>
              <option value="lead">Lead</option>
            </select>
          </Field>
          <Field label="Years of Experience">
            <input
              type="number"
              min={0}
              className={inputClass}
              value={form.yearsExperience}
              onChange={(e) => updateField("yearsExperience", e.target.value)}
            />
          </Field>
        </div>

        <TagField
          label="Skills"
          placeholder="Add a skill"
          tags={form.skills}
          value={skillInput}
          onChange={setSkillInput}
          onAdd={() => addTag("skills", skillInput, () => setSkillInput(""))}
          onRemove={(tag) => removeTag("skills", tag)}
        />

        <TagField
          label="Industries Worked In"
          placeholder="Add an industry (optional)"
          tags={form.industries}
          value={industryInput}
          onChange={setIndustryInput}
          onAdd={() =>
            addTag("industries", industryInput, () => setIndustryInput(""))
          }
          onRemove={(tag) => removeTag("industries", tag)}
        />
      </section>

      <section className="mt-8 border-t border-border pt-8">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium text-text-primary">
            Work Experience
          </h3>
          {form.workExperience.length < 3 && (
            <button
              type="button"
              onClick={addRole}
              className="text-sm font-medium text-accent hover:opacity-80"
            >
              + Add role
            </button>
          )}
        </div>

        <div className="mt-4 flex flex-col gap-6">
          {form.workExperience.map((role, index) => (
            <div
              key={index}
              className="rounded-xl border border-border bg-surface-secondary p-4"
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Company Name">
                  <input
                    className={inputClass}
                    value={role.company}
                    onChange={(e) =>
                      updateRole(index, { company: e.target.value })
                    }
                  />
                </Field>
                <Field label="Job Title">
                  <input
                    className={inputClass}
                    value={role.title}
                    onChange={(e) =>
                      updateRole(index, { title: e.target.value })
                    }
                  />
                </Field>
                <Field label="Start Date">
                  <input
                    type="month"
                    className={inputClass}
                    value={role.startDate}
                    onChange={(e) =>
                      updateRole(index, { startDate: e.target.value })
                    }
                  />
                </Field>
                <Field label="End Date">
                  <input
                    type="month"
                    className={inputClass}
                    value={role.endDate}
                    disabled={role.current}
                    onChange={(e) =>
                      updateRole(index, { endDate: e.target.value })
                    }
                  />
                </Field>
              </div>
              <label className="mt-3 flex items-center gap-2 text-sm text-text-primary">
                <input
                  type="checkbox"
                  checked={role.current}
                  onChange={(e) =>
                    updateRole(index, {
                      current: e.target.checked,
                      endDate: e.target.checked ? "" : role.endDate,
                    })
                  }
                  className="size-4 rounded border-border text-accent focus:ring-accent"
                />
                Currently working here
              </label>
              <Field label="Key Responsibilities" className="mt-4">
                <textarea
                  rows={3}
                  className={inputClass}
                  value={role.responsibilities}
                  onChange={(e) =>
                    updateRole(index, { responsibilities: e.target.value })
                  }
                />
              </Field>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-8 border-t border-border pt-8">
        <h3 className="text-sm font-medium text-text-primary">Education</h3>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label="Highest Degree">
            <select
              className={inputClass}
              value={form.degree}
              onChange={(e) => updateField("degree", e.target.value)}
            >
              <option value="high_school">High School</option>
              <option value="associate">Associate</option>
              <option value="bachelor">Bachelor&apos;s</option>
              <option value="master">Master&apos;s</option>
              <option value="phd">PhD</option>
            </select>
          </Field>
          <Field label="Field of Study">
            <input
              className={inputClass}
              value={form.fieldOfStudy}
              onChange={(e) => updateField("fieldOfStudy", e.target.value)}
            />
          </Field>
          <Field label="Institution Name">
            <input
              className={inputClass}
              value={form.institution}
              onChange={(e) => updateField("institution", e.target.value)}
            />
          </Field>
          <Field label="Graduation Year">
            <input
              className={inputClass}
              value={form.graduationYear}
              onChange={(e) => updateField("graduationYear", e.target.value)}
              placeholder="2020"
            />
          </Field>
        </div>
      </section>

      <section className="mt-8 border-t border-border pt-8">
        <h3 className="text-sm font-medium text-text-primary">
          Job Preferences
        </h3>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label="Remote Preference">
            <select
              className={inputClass}
              value={form.remotePreference}
              onChange={(e) => updateField("remotePreference", e.target.value)}
            >
              <option value="remote">Remote</option>
              <option value="onsite">Onsite</option>
              <option value="hybrid">Hybrid</option>
              <option value="any">Any</option>
            </select>
          </Field>
          <Field label="Salary Expectation">
            <input
              className={inputClass}
              value={form.salaryExpectation}
              onChange={(e) => updateField("salaryExpectation", e.target.value)}
              placeholder="Optional"
            />
          </Field>
          <Field label="Cover Letter Tone">
            <select
              className={inputClass}
              value={form.coverLetterTone}
              onChange={(e) => updateField("coverLetterTone", e.target.value)}
            >
              <option value="formal">Formal</option>
              <option value="casual">Casual</option>
              <option value="enthusiastic">Enthusiastic</option>
            </select>
          </Field>
        </div>

        <TagField
          label="Job Titles Seeking"
          placeholder="Add a job title"
          tags={form.jobTitlesSeeking}
          value={jobTitleInput}
          onChange={setJobTitleInput}
          onAdd={() =>
            addTag("jobTitlesSeeking", jobTitleInput, () =>
              setJobTitleInput(""),
            )
          }
          onRemove={(tag) => removeTag("jobTitlesSeeking", tag)}
        />

        <TagField
          label="Preferred Locations"
          placeholder="Add a location (optional)"
          tags={form.preferredLocations}
          value={locationInput}
          onChange={setLocationInput}
          onAdd={() =>
            addTag("preferredLocations", locationInput, () =>
              setLocationInput(""),
            )
          }
          onRemove={(tag) => removeTag("preferredLocations", tag)}
        />
      </section>

      <div className="mt-8 border-t border-border pt-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
          <button
            type="submit"
            disabled={isPending}
            className="w-full rounded-md bg-accent px-4 py-2.5 text-sm font-medium text-accent-foreground hover:opacity-90 disabled:opacity-60 sm:w-auto"
          >
            {isPending ? "Saving..." : "Save Profile"}
          </button>
          {saveState === "success" && (
            <p className="text-sm text-success">Profile saved.</p>
          )}
          {saveState === "error" && saveError && (
            <p className="text-sm text-error">{saveError}</p>
          )}
        </div>
      </div>
    </form>
  );
}

type FieldProps = {
  label: string;
  children: React.ReactNode;
  className?: string;
};

function Field({ label, children, className }: FieldProps) {
  return (
    <label className={`flex flex-col gap-1.5 ${className ?? ""}`}>
      <span className={labelClass}>{label}</span>
      {children}
    </label>
  );
}

type TagFieldProps = {
  label: string;
  placeholder: string;
  tags: string[];
  value: string;
  onChange: (value: string) => void;
  onAdd: () => void;
  onRemove: (tag: string) => void;
};

function TagField({
  label,
  placeholder,
  tags,
  value,
  onChange,
  onAdd,
  onRemove,
}: TagFieldProps) {
  return (
    <div className="mt-4">
      <span className={labelClass}>{label}</span>
      <div className="mt-1.5 flex gap-2">
        <input
          className={inputClass}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              onAdd();
            }
          }}
        />
        <button
          type="button"
          onClick={onAdd}
          className="shrink-0 rounded-md border border-border bg-surface px-4 py-2 text-sm font-medium text-text-primary hover:bg-surface-secondary"
        >
          Add
        </button>
      </div>
      {tags.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-2">
          {tags.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center gap-1 rounded-full bg-surface-secondary px-2 py-0.5 text-xs font-medium text-text-primary"
            >
              {tag}
              <button
                type="button"
                onClick={() => onRemove(tag)}
                className="text-text-muted hover:text-text-primary"
                aria-label={`Remove ${tag}`}
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
