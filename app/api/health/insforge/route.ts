import { NextResponse } from "next/server";
import { createInsforgeServer } from "@/lib/insforge-server";

export async function GET() {
  try {
    const baseUrl = process.env.NEXT_PUBLIC_INSFORGE_URL;
    const anonKey = process.env.NEXT_PUBLIC_INSFORGE_ANON_KEY;

    if (!baseUrl || !anonKey) {
      return NextResponse.json(
        {
          success: false,
          error: "Missing InsForge environment variables",
        },
        { status: 500 },
      );
    }

    const healthResponse = await fetch(`${baseUrl}/health`, {
      cache: "no-store",
    });

    const insforge = await createInsforgeServer();
    const { data, error: authError } = await insforge.auth.getCurrentUser();
    const user = data?.user ?? null;

    const connected = healthResponse.ok && !authError;

    return NextResponse.json({
      success: connected,
      data: {
        url: baseUrl,
        healthStatus: healthResponse.status,
        authenticated: user !== null,
        userId: user?.id ?? null,
      },
      error: connected ? undefined : authError?.message ?? "Health check failed",
    });
  } catch (error) {
    console.error("[api/health/insforge]", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 },
    );
  }
}
