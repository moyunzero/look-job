import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { createInsforgeServer } from "@/lib/insforge-server";
import { completeProfileForm } from "@/lib/sample-complete-profile";
import { saveProfileCore } from "@/lib/save-profile-core";

/**
 * Dev-only: fill all required profile fields, set is_complete, fire profile_completed.
 * POST /api/dev/complete-profile
 * Optional body: { "reset": true } — clears is_complete first so PostHog fires again.
 */
export async function POST(request: Request) {
  if (process.env.NODE_ENV !== "development") {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }

  let reset = false;
  try {
    const body = await request.json();
    reset = Boolean(body?.reset);
  } catch {
    // empty body is fine
  }

  if (reset) {
    const insforge = await createInsforgeServer();
    await insforge.database
      .from("profiles")
      .update({ is_complete: false })
      .eq("id", user.id);
  }

  const form = completeProfileForm(user.email);
  const result = await saveProfileCore(user.id, user.email, form);

  if (!result.success) {
    return NextResponse.json({ error: result.error }, { status: 500 });
  }

  const insforge = await createInsforgeServer();
  const { data: profile } = await insforge.database
    .from("profiles")
    .select("is_complete, full_name, phone, location")
    .eq("id", user.id)
    .maybeSingle();

  return NextResponse.json({
    ok: true,
    userId: user.id,
    isComplete: profile?.is_complete ?? false,
    posthogSent: result.posthogSent ?? false,
    wasCompleteBeforeSave: result.wasComplete,
    profile,
  });
}
