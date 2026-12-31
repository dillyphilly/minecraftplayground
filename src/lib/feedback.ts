/** The site has no server, so FormSubmit (formsubmit.co) turns the form into an email. */
export const FEEDBACK_EMAIL = "dylan@dillyphilly.dev";

export interface Feedback {
  kind: string;
  message: string;
  /** Optional, so Dylan can write back. */
  email: string;
  /** A field people never see. Only bots fill it in. */
  trap: string;
}

export async function sendFeedback({ kind, message, email, trap }: Feedback): Promise<void> {
  const response = await fetch(`https://formsubmit.co/ajax/${FEEDBACK_EMAIL}`, {
    method: "POST",
    // It has had outages where a request hangs for over a minute.
    signal: AbortSignal.timeout(30_000),
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      _subject: `Minecraft Playground: ${kind}`,
      _template: "table",
      _honey: trap,
      kind,
      message,
      ...(email && { email }),
    }),
  });
  const result: { success?: boolean | string; message?: string } = await response.json().catch(() => ({}));
  // It answers 200 even when it didn't send, for instance before the address is confirmed.
  if (!response.ok || String(result.success) !== "true") {
    throw new Error(result.message || `FormSubmit answered with error ${response.status}`);
  }
}
