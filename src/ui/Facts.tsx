import { stacks } from "../core/format";

export function Facts({ facts }: { facts: { label: string; count: number }[] }) {
  return (
    <dl className="facts">
      {facts.map(({ label, count }) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>
            <strong>{count.toLocaleString("en")}</strong> {stacks(count) && `(${stacks(count)})`}
          </dd>
        </div>
      ))}
    </dl>
  );
}
