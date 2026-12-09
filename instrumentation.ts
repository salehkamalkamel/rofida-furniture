export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  const { logToPostHog, shutdownPostHogLogs } = await import(
    "./lib/posthog-logger"
  );

  // Emit and move on: never wait on log delivery during boot.
  logToPostHog("info", "server_started", {
    node_env: process.env.NODE_ENV ?? "unknown",
  });

  // Flush buffered log lines only at shutdown, with a bounded wait.
  process.once("SIGTERM", () => {
    void Promise.race([
      shutdownPostHogLogs(),
      new Promise((resolve) => setTimeout(resolve, 3000)),
    ]);
  });
}
