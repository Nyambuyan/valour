import "server-only";
import { clientEnv } from "@/config";
import { getServerEnv } from "@/config/env.server";

export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text: string;
}

function isLocalApp(): boolean {
  const host = new URL(clientEnv.NEXT_PUBLIC_APP_URL).hostname;
  return host === "localhost" || host === "127.0.0.1" || host.endsWith(".localhost");
}

/**
 * Sends a transactional email through Resend's HTTP API.
 * Without RESEND_API_KEY (local development) the message is printed to the server
 * console instead, so verification and reset links can still be followed. A real
 * deployment (production build on a non-localhost URL) treats a missing key as a
 * configuration error and throws.
 */
export async function sendEmail(message: EmailMessage): Promise<void> {
  const env = getServerEnv();

  if (!env.RESEND_API_KEY) {
    if (env.NODE_ENV === "production" && !isLocalApp()) {
      throw new Error("RESEND_API_KEY is not configured");
    }
    console.info(
      `\n[email:dev] To: ${message.to}\n[email:dev] Subject: ${message.subject}\n${message.text}\n`,
    );
    return;
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: env.EMAIL_FROM,
      to: [message.to],
      subject: message.subject,
      html: message.html,
      text: message.text,
    }),
  });

  if (!response.ok) {
    throw new Error(`Resend responded ${response.status}`);
  }
}
