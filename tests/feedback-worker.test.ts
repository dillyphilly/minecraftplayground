import { expect, test, vi } from "vitest";
import worker from "../feedback-worker/worker";

const post = (fields: Record<string, string>, origin = "https://dillyphilly.github.io") =>
  new Request("https://feedback.dillyphilly.dev/api/contact", {
    method: "POST",
    headers: { Origin: origin },
    body: new URLSearchParams(fields),
  });
const note = { kind: "Feature request", message: "Spheres please", email: "steve@example.com", website: "" };
const env = () => ({ CONTACT_TO: "inbox@example.com", EMAIL: { send: vi.fn(async () => {}) } });

test("feedback is emailed, with replies going to the sender", async () => {
  const e = env();
  const response = await worker.fetch(post(note), e);
  expect(response.status).toBe(200);
  expect(response.headers.get("Access-Control-Allow-Origin")).toBe("https://dillyphilly.github.io");
  expect(e.EMAIL.send).toHaveBeenCalledWith(
    expect.objectContaining({ to: "inbox@example.com", replyTo: "steve@example.com", subject: "Minecraft Playground: Feature request" }),
  );
});

test("feedback needs an email, comes from the site, and ignores bots", async () => {
  const e = env();
  expect((await worker.fetch(post({ ...note, email: "" }), e)).status).toBe(400);
  expect((await worker.fetch(post(note, "https://example.com"), e)).status).toBe(403);
  expect((await worker.fetch(post({ ...note, website: "spam" }), e)).status).toBe(200);
  expect(e.EMAIL.send).not.toHaveBeenCalled();
});
