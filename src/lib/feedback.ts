/** The site has no server, so a Cloudflare Worker (in feedback-worker/) turns the form into an email. */
export const FEEDBACK_URL = "https://feedback.dillyphilly.dev/api/contact";
export const FEEDBACK_EMAIL = "dylan@dillyphilly.dev";

export interface Feedback {
  kind: string;
  message: string;
  /** Required, so Dylan can write back. */
  email: string;
  /** A field people never see. Only bots fill it in. */
  website: string;
}

/** A ready-written email, for when the form can't send. */
export const mailLink = (kind: string, message: string) =>
  `mailto:${FEEDBACK_EMAIL}?subject=${encodeURIComponent(`Minecraft Playground: ${kind}`)}&body=${encodeURIComponent(message)}`;

export async function sendFeedback(feedback: Feedback): Promise<void> {
  const response = await fetch(FEEDBACK_URL, {
    method: "POST",
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(30_000),
    body: new URLSearchParams({ ...feedback }),
  });
  if (!response.ok) throw new Error(`Feedback was not sent (${response.status})`);
}
