import "server-only";
import { clientEnv } from "@/config";
import { getServerEnv } from "@/config/env.server";

export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text: string;
}

function isLocalApp(appUrl = clientEnv.NEXT_PUBLIC_APP_URL): boolean {
  const host = new URL(appUrl).hostname;
  return host === "localhost" || host === "127.0.0.1" || host.endsWith(".localhost");
}

/**
 * Whether emails actually reach people: a Resend key is set, or this is a local
 * copy (where emails are printed to the server console instead). On a live site
 * without a key, nothing can be delivered — features that depend on the
 * customer receiving an email (the sign-up code) switch themselves off.
 */
export function emailDeliveryAvailable(
  opts: { resendKey: string; nodeEnv: string; appUrl: string } = {
    resendKey: getServerEnv().RESEND_API_KEY,
    nodeEnv: getServerEnv().NODE_ENV,
    appUrl: clientEnv.NEXT_PUBLIC_APP_URL,
  },
): boolean {
  if (opts.resendKey) return true;
  return opts.nodeEnv !== "production" || isLocalApp(opts.appUrl);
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
