"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createAuthActions } from "@insforge/sdk/ssr";

type OAuthProvider = "google" | "github";

function getAppUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
}

async function initiateOAuth(provider: OAuthProvider) {
  const cookieStore = await cookies();
  const auth = createAuthActions({ cookies: cookieStore });

  const { data, error } = await auth.signInWithOAuth(provider, {
    redirectTo: `${getAppUrl()}/api/auth/callback`,
    skipBrowserRedirect: true,
  });

  if (error || !data?.url || !data.codeVerifier) {
    console.error("[actions/auth] OAuth init failed", error);
    redirect("/login?error=oauth_init_failed");
  }

  cookieStore.set("insforge_code_verifier", data.codeVerifier, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 600,
  });

  redirect(data.url);
}

export async function initiateGoogleOAuth() {
  await initiateOAuth("google");
}

export async function initiateGithubOAuth() {
  await initiateOAuth("github");
}

export async function signOut() {
  const cookieStore = await cookies();
  const auth = createAuthActions({ cookies: cookieStore });
  await auth.signOut();
  redirect("/login");
}
