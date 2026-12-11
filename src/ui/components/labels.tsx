import type { Label } from "../../types";
import { labelMeanings, labelNames } from "../copy";

export function Labels({ labels }: { labels: Label[] }) {
  if (labels.length === 0) return null;
  return (
    <ul class="labels">
      {labels.map((label) => (
        <li class="label">{labelNames[label]}</li>
      ))}
    </ul>
  );
}

export function LabelExplanations({ labels }: { labels: Label[] }) {
  return (
    <dl class="label-explanations">
      {labels.map((label) => (
        <div>
          <dt>
            <span class="label">{labelNames[label]}</span>
          </dt>
          <dd>{labelMeanings[label]}</dd>
        </div>
      ))}
    </dl>
  );
}
