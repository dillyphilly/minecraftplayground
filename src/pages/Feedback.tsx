import { useState, type SyntheticEvent } from "react";
import { ACCESS_KEY, mailLink, sendFeedback } from "../lib/feedback";
import { useTitle } from "../lib/hooks";

const KINDS = ["Feedback", "Feature request", "Something's broken"];

export function Feedback() {
  useTitle("Feedback | Minecraft Playground");
  const [kind, setKind] = useState(KINDS[0]);
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [trap, setTrap] = useState(false);
  // What went wrong, in the service's own words, so a report of it can be acted on.
  const [reason, setReason] = useState("");
  const [state, setState] = useState<"writing" | "sending" | "sent" | "failed">("writing");

  async function send(e: SyntheticEvent) {
    e.preventDefault();
    if (!message.trim()) return;
    if (!ACCESS_KEY) {
      location.href = mailLink(kind, message.trim());
      return;
    }
    setState("sending");
    try {
      await sendFeedback({ kind, message: message.trim(), email: email.trim(), trap });
      setMessage("");
      setState("sent");
    } catch (error) {
      setReason(error instanceof Error ? error.message : String(error));
      setState("failed");
    }
  }

  if (state === "sent")
    return (
      <main className="feedback" data-tool="circle">
        <h1>Thanks, it's sent</h1>
        <p role="status">Dylan reads every one.</p>
        <button type="button" className="button" onClick={() => setState("writing")}>
          Send another
        </button>
      </main>
    );

  const mail = mailLink(kind, message);

  return (
    <main className="feedback" data-tool="circle">
      <h1>Feedback</h1>
      <p>Tell me what works, what doesn't, or what you'd like next.</p>
      <form onSubmit={send}>
        <fieldset className="chips">
          <legend>What's it about?</legend>
          {KINDS.map((k) => (
            <button key={k} type="button" className="chip" aria-pressed={k === kind} onClick={() => setKind(k)}>
              {k}
            </button>
          ))}
        </fieldset>
        <label>
          Your message
          <textarea required rows={6} maxLength={5000} value={message} onChange={(e) => setMessage(e.target.value)} />
        </label>
        {/* A mail app already knows who's writing. */}
        {ACCESS_KEY && (
          <label>
            Your email (optional, if you'd like a reply)
            <input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
        )}
        <input className="trap" type="checkbox" name="botcheck" tabIndex={-1} aria-hidden="true" checked={trap} onChange={(e) => setTrap(e.target.checked)} />
        {state === "failed" && (
          <p role="alert">
            That didn't send. Your message is still here, so try again, or <a href={mail}>email it instead</a>.
            <span className="hint">Details: {reason}</span>
          </p>
        )}
        <button type="submit" className="button primary" disabled={state === "sending"}>
          {!ACCESS_KEY ? "Write the email" : state === "sending" ? "Sending…" : "Send"}
        </button>
        <p className="hint">{ACCESS_KEY ? "Sent by email through Web3Forms." : "This opens your email app with your message filled in."}</p>
      </form>
    </main>
  );
}
