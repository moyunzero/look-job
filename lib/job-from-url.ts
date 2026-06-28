import { generateObject } from "ai";
import { scoreJobAgainstProfile } from "@/agent/matcher";
import { createLanguageModel, resolveLlmConfig } from "@/lib/llm";
import { createInsforgeServer } from "@/lib/insforge-server";
import { jobUrlExtractSchema } from "@/lib/schemas/job-url-extract";
import type { ProfileFormData } from "@/types";

const MAX_HTML_CHARS = 12_000;

function stripHtmlToText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_HTML_CHARS);
}

function parseHttpUrl(raw: string): URL | null {
  try {
    const url = new URL(raw.trim());
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return null;
    }
    return url;
  } catch {
    return null;
  }
}

export async function addJobFromUrl(
  rawUrl: string,
  userId: string,
  profile: ProfileFormData,
): Promise<{ success: boolean; jobId?: string; error?: string }> {
  const parsed = parseHttpUrl(rawUrl);
  if (!parsed) {
    return { success: false, error: "Enter a valid http(s) job posting URL." };
  }

  let pageText = "";
  let finalUrl = parsed.href;

  try {
    const res = await fetch(finalUrl, {
      redirect: "follow",
      headers: { "User-Agent": "LookJob/1.0" },
    });
    if (!res.ok) {
      return {
        success: false,
        error: "Could not fetch that URL. Check the link and try again.",
      };
    }
    finalUrl = res.url;
    pageText = stripHtmlToText(await res.text());
  } catch {
    return {
      success: false,
      error: "Could not fetch that URL. Check the link and try again.",
    };
  }

  if (pageText.length < 80) {
    return {
      success: false,
      error: "Could not read enough text from that page.",
    };
  }

  const llmConfig = await resolveLlmConfig(userId);
  if (!llmConfig) {
    return { success: false, error: "LLM is not configured." };
  }

  let extracted;
  try {
    const { object } = await generateObject({
      model: createLanguageModel(llmConfig),
      schema: jobUrlExtractSchema,
      temperature: 0.2,
      system:
        "Extract structured job posting fields from page text. Use only what is present; infer company from the URL hostname when missing.",
      prompt: `URL: ${finalUrl}\n\nPage text:\n${pageText}`,
    });
    extracted = object;
  } catch {
    return {
      success: false,
      error: "Could not parse job details from that page.",
    };
  }

  if (!extracted.title.trim() || !extracted.company.trim()) {
    return {
      success: false,
      error: "Could not identify job title and company from that page.",
    };
  }

  let match;
  try {
    match = await scoreJobAgainstProfile(
      profile,
      {
        title: extracted.title,
        company: extracted.company,
        description: extracted.description,
      },
      userId,
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to score job.";
    return { success: false, error: message };
  }

  const insforge = await createInsforgeServer();
  const { data, error } = await insforge.database
    .from("jobs")
    .insert({
      user_id: userId,
      run_id: null,
      source: "url",
      provider: null,
      source_url: finalUrl,
      external_apply_url: finalUrl,
      title: extracted.title,
      company: extracted.company,
      location: extracted.location ?? null,
      salary: extracted.salary ?? null,
      job_type: "fulltime",
      about_role: extracted.description.slice(0, 2000),
      match_score: match.matchScore,
      match_reason: match.matchReason,
      matched_skills: match.matchedSkills,
      missing_skills: match.missingSkills,
      found_at: new Date().toISOString(),
    })
    .select("id")
    .single();

  if (error || !data) {
    console.error("[job-from-url]", error);
    return { success: false, error: "Failed to save job." };
  }

  const row = data as { id: string };
  return { success: true, jobId: row.id };
}
