"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { saveLlmSettings } from "@/actions/settings";
import type { LlmProvider } from "@/lib/llm-defaults";
import type { UserLlmSettingsPublic } from "@/lib/llm-settings-server";

const inputClass =
  "w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-text-primary placeholder:text-text-muted focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent";

const labelClass = "text-xs font-medium uppercase tracking-wide text-text-secondary";

const BYOK_PROVIDER_OPTIONS: { value: LlmProvider; label: string }[] = [
  { value: "openrouter", label: "OpenRouter" },
  { value: "agnes", label: "Agnes AI" },
  { value: "openai", label: "OpenAI" },
];

type SettingsPageClientProps = {
  initialSettings: UserLlmSettingsPublic;
};

export function SettingsPageClient({ initialSettings }: SettingsPageClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [useCustom, setUseCustom] = useState(initialSettings.useCustom);
  const [provider, setProvider] = useState<LlmProvider>(initialSettings.provider);
  const [model, setModel] = useState(initialSettings.model);
  const [apiKey, setApiKey] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setSuccess(false);

    startTransition(async () => {
      const result = await saveLlmSettings({
        useCustom,
        provider,
        model,
        apiKey: apiKey.trim() || undefined,
      });

      if (!result.success) {
        setError(result.error ?? "Failed to save settings.");
        return;
      }

      setSuccess(true);
      setApiKey("");
      router.refresh();
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6">
      <div className="rounded-2xl border border-border bg-surface p-6 shadow-card">
        <h2 className="text-base font-semibold text-text-primary">AI Model</h2>
        <p className="mt-2 text-sm text-text-secondary">
          Choose the LLM used for job matching, resume extraction, and company research synthesis.
          Company website browsing always uses the project default model.
        </p>

        <fieldset className="mt-6 space-y-3">
          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-surface-secondary p-4">
            <input
              type="radio"
              name="llm-mode"
              checked={!useCustom}
              onChange={() => setUseCustom(false)}
              className="mt-1"
            />
            <span>
              <span className="block text-sm font-medium text-text-primary">Use project default</span>
              <span className="mt-1 block text-xs text-text-secondary">
                Free tier model configured by LookJob — no setup required.
              </span>
            </span>
          </label>

          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-surface-secondary p-4">
            <input
              type="radio"
              name="llm-mode"
              checked={useCustom}
              onChange={() => setUseCustom(true)}
              className="mt-1"
            />
            <span>
              <span className="block text-sm font-medium text-text-primary">Use my own API key</span>
              <span className="mt-1 block text-xs text-text-secondary">
                Bring your OpenRouter, Agnes, or OpenAI key for higher limits or preferred models.
              </span>
            </span>
          </label>
        </fieldset>

        {useCustom && (
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="llm-provider" className={labelClass}>
                Provider
              </label>
              <select
                id="llm-provider"
                value={provider}
                onChange={(event) => setProvider(event.target.value as LlmProvider)}
                className={`${inputClass} mt-1.5`}
              >
                {BYOK_PROVIDER_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="llm-model" className={labelClass}>
                Model ID
              </label>
              <input
                id="llm-model"
                type="text"
                value={model}
                onChange={(event) => setModel(event.target.value)}
                placeholder="e.g. openai/gpt-4o-mini"
                className={`${inputClass} mt-1.5`}
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="llm-api-key" className={labelClass}>
                API Key
              </label>
              <input
                id="llm-api-key"
                type="password"
                value={apiKey}
                onChange={(event) => setApiKey(event.target.value)}
                placeholder={
                  initialSettings.hasApiKey
                    ? "Leave blank to keep your saved key"
                    : "Paste your provider API key"
                }
                autoComplete="off"
                className={`${inputClass} mt-1.5`}
              />
              {initialSettings.hasApiKey && (
                <p className="mt-1.5 text-xs text-text-muted">
                  A key is already saved. Enter a new value only to replace it.
                </p>
              )}
            </div>
          </div>
        )}

        {error && <p className="mt-4 text-sm text-error">{error}</p>}
        {success && (
          <p className="mt-4 rounded-md bg-success-lightest px-4 py-3 text-sm text-success-foreground">
            Settings saved.
          </p>
        )}

        <button
          type="submit"
          disabled={isPending}
          className="mt-6 inline-flex items-center justify-center rounded-md bg-accent px-4 py-2 text-sm font-medium text-accent-foreground hover:opacity-90 disabled:opacity-60"
        >
          {isPending ? "Saving..." : "Save Settings"}
        </button>
      </div>
    </form>
  );
}
