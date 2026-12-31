import { useRef, useState } from "react";
import { readPalette, savePlan, type Plan } from "../plan/plan";

export function PlanActions({ plan, fileName, shareable }: { plan: Plan; fileName: string; shareable?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState<"yes" | "failed" | null>(null);

  async function copy() {
    try {
      await navigator.clipboard.writeText(location.href);
      setCopied("yes");
    } catch {
      setCopied("failed");
    }
    setTimeout(() => setCopied(null), 2500);
  }

  return (
    <div className="plan-actions" ref={ref}>
      {shareable && (
        <button type="button" className="button" onClick={copy}>
          {copied === "yes" ? "Link copied" : copied === "failed" ? "Copy it from the address bar" : "Copy link"}
        </button>
      )}
      <button type="button" className="button" onClick={() => savePlan(plan, readPalette(ref.current!), fileName)}>
        Save plan
      </button>
    </div>
  );
}
