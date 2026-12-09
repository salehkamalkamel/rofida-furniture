import { SeverityNumber, type AnyValueMap } from "@opentelemetry/api-logs";
import {
  BatchLogRecordProcessor,
  LoggerProvider,
} from "@opentelemetry/sdk-logs";
import { OTLPLogExporter } from "@opentelemetry/exporter-logs-otlp-http";
import { resourceFromAttributes } from "@opentelemetry/resources";
import { after } from "next/server";

/**
 * Dedicated PostHog logger. Only lines emitted through `logToPostHog` are
 * exported; the app's existing console/logger output is untouched.
 */

const SERVICE_NAME = "rofida-furniture";

let provider: LoggerProvider | null | undefined;

function getProvider(): LoggerProvider | null {
  if (provider !== undefined) return provider;

  const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;
  const host = process.env.NEXT_PUBLIC_POSTHOG_HOST;

  if (!token || !host) {
    if (process.env.NODE_ENV !== "production") {
      const missing = !token
        ? "NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN"
        : "NEXT_PUBLIC_POSTHOG_HOST";
      console.warn(
        `${missing} variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once ${missing} is configured`,
      );
    }
    provider = null;
    return provider;
  }

  provider = new LoggerProvider({
    resource: resourceFromAttributes({ "service.name": SERVICE_NAME }),
    processors: [
      new BatchLogRecordProcessor({
        exporter: new OTLPLogExporter({
          url: `${host.replace(/\/$/, "")}/i/v1/logs`,
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }),
      }),
    ],
  });
  return provider;
}

type Level = "info" | "warn" | "error";

const SEVERITY: Record<Level, SeverityNumber> = {
  info: SeverityNumber.INFO,
  warn: SeverityNumber.WARN,
  error: SeverityNumber.ERROR,
};

/**
 * Emit a log line to PostHog and return immediately. Never throws.
 * Do not pass secrets, request bodies or user data in `attributes`.
 */
export function logToPostHog(
  level: Level,
  body: string,
  attributes: AnyValueMap = {},
  options: { flushAfterResponse?: boolean } = {},
) {
  try {
    const lp = getProvider();
    if (!lp) return;
    lp.getLogger(SERVICE_NAME).emit({
      body,
      severityNumber: SEVERITY[level],
      severityText: level.toUpperCase(),
      attributes,
    });
    if (options.flushAfterResponse) {
      // Runs after the response is sent, so it never delays the request.
      after(() => lp.forceFlush().catch(() => {}));
    }
  } catch {
    // Logging must never break the app.
  }
}

/** Flush and stop the exporter; call at process shutdown only. */
export async function shutdownPostHogLogs() {
  try {
    await getProvider()?.shutdown();
  } catch {
    // ignore
  }
}
