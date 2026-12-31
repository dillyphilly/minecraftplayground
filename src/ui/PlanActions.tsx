import { useRef, useState } from "react";
import type { Settings } from "../lib/builds";
import { SaveBuild } from "./SaveBuild";
import { readPalette, savePlan, type Plan } from "../plan/plan";

interface PlanActionsProps {
  plan: Plan;
  fileName: string;
  settings: Settings;
  picture?: HTMLCanvasElement;
  shareable?: boolean;
}

export function PlanActions({ plan, fileName, settings, picture, shareable }: PlanActionsProps) {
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
      <SaveBuild settings={settings} plan={plan} picture={picture} />
      {shareable && (
        <button type="button" className="button" onClick={copy}>
          {copied === "yes" ? "Link copied" : copied === "failed" ? "Copy it from the address bar" : "Copy link"}
        </button>
      )}
      <button type="button" className="button" onClick={() => savePlan(plan, readPalette(ref.current!), fileName)}>
        Download image
      </button>
    </div>
  );
}
