// Emails the site's feedback form through Cloudflare Email Routing, the same way growch.org does.
// CONTACT_TO is a secret set in the Cloudflare dashboard, so no inbox is stored in this repo.
// It must be a verified Email Routing destination.
const FROM = "form@dillyphilly.dev";
/** Only the site itself may send. */
const SITE = "https://dillyphilly.github.io";

interface Env {
  CONTACT_TO: string;
  EMAIL: {
    send(message: {
      from: { email: string; name: string };
      to: string;
      replyTo: string;
      subject: string;
      text: string;
    }): Promise<unknown>;
  };
}

const KINDS = ["Feedback", "Feature request", "Something's broken"];

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const reply = (status: number, message: string) =>
      Response.json({ message }, { status, headers: { "Access-Control-Allow-Origin": SITE } });

    if (new URL(request.url).pathname !== "/api/contact") return reply(404, "Not found");
    if (request.method !== "POST") return reply(405, "Method not allowed");
    if (request.headers.get("Origin") !== SITE) return reply(403, "Forbidden");
    if (Number(request.headers.get("Content-Length")) > 40000) return reply(413, "Too long");

    let form: FormData;
    try {
      form = await request.formData();
    } catch {
      return reply(400, "Bad request");
    }
    const field = (key: string) => String(form.get(key) ?? "").trim();

    // Hidden field that people never see; bots tend to fill it in.
    if (field("website")) return reply(200, "Thanks!");

    const kind = KINDS.includes(field("kind")) ? field("kind") : KINDS[0];
    const email = field("email");
    const message = field("message");
    if (!message || message.length > 5000 || email.length > 200 || !/^[^\s@<>",;]+@[^\s@<>",;]+\.[^\s@<>",;]+$/.test(email)) {
      return reply(400, "Please fill in a valid email and a message.");
    }

    try {
      await env.EMAIL.send({
        from: { email: FROM, name: "Minecraft Playground" },
        to: env.CONTACT_TO,
        replyTo: email,
        subject: `Minecraft Playground: ${kind}`,
        text: `Email: ${email}\n\n${message}\n`,
      });
    } catch (error) {
      console.error("feedback send failed", error);
      return reply(502, "The message did not send.");
    }
    return reply(200, "Sent");
  },
};
