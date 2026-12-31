import { Link } from "wouter";
import { useTitle } from "../lib/hooks";

export function NotFound() {
  useTitle("Page not found | Minecraft Playground");
  return (
    <main className="not-found">
      <h1>There's no page here</h1>
      <p>
        Try <Link href="/circle">circles</Link>, <Link href="/dome">domes</Link> or <Link href="/image">pictures</Link>.
      </p>
    </main>
  );
}
