/** The site has no server, so Web3Forms (web3forms.com) turns the form into an email. */
export const FEEDBACK_EMAIL = "dylan@dillyphilly.dev";

/**
 * The key Web3Forms sends to that address. It only lets people send mail there, so it's
 * meant to be public. While it's empty, the form opens the visitor's email app instead.
 */
export const ACCESS_KEY: string = "";

export interface Feedback {
  kind: string;
  message: string;
  /** Optional, so Dylan can write back. */
  email: string;
  /** A box people never see. Only bots tick it. */
  trap: boolean;
}

const subject = (kind: string) => `Minecraft Playground: ${kind}`;

/** A ready-written email, for when the form can't send. */
export const mailLink = (kind: string, message: string) =>
  `mailto:${FEEDBACK_EMAIL}?subject=${encodeURIComponent(subject(kind))}&body=${encodeURIComponent(message)}`;

export async function sendFeedback({ kind, message, email, trap }: Feedback): Promise<void> {
  const response = await fetch("https://api.web3forms.com/submit", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    signal: AbortSignal.timeout(30_000),
    body: JSON.stringify({
      access_key: ACCESS_KEY,
      subject: subject(kind),
      botcheck: trap,
      kind,
      message,
      ...(email && { email }),
    }),
  });
  const result: { success?: boolean; message?: string; body?: { message?: string } } = await response
    .json()
    .catch(() => ({}));
  if (!response.ok || result.success !== true) {
    throw new Error(result.body?.message || result.message || `Web3Forms answered with error ${response.status}`);
  }
}
