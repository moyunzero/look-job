import { createInsforgeServer } from "@/lib/insforge-server";

type AgentLogLevel = "info" | "success" | "warning" | "error";

export async function logAgentMessage(
  userId: string,
  runId: string,
  message: string,
  level: AgentLogLevel,
  jobId?: string | null,
): Promise<void> {
  try {
    const insforge = await createInsforgeServer();
    const { error } = await insforge.database.from("agent_logs").insert([
      {
        user_id: userId,
        run_id: runId,
        message,
        level,
        job_id: jobId ?? null,
      },
    ]);

    if (error) {
      console.error("[agent-logs/logAgentMessage]", error);
    }
  } catch (error) {
    console.error("[agent-logs/logAgentMessage]", error);
  }
}
