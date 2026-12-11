import type { Result } from "../../types";
import { findCopy, sourceKindNames } from "../copy";
import { displayHost, tiltClass } from "../format";
import { goHref, itemHref } from "../urls";
import { EvidenceList } from "./evidence";
import { Labels } from "./labels";
import { SourceIcon } from "./source-icon";

/** The pink price tag. The find's year is its price. */
export function PriceTag({ result, size = "small" }: { result: Result; size?: "small" | "large" }) {
  return (
    <div class={`price-tag price-tag-${size} ${tiltClass(result.id)}`}>
      <div class="price-tag-face">
        <SourceIcon kind={result.sourceKind} />
        <span class="price-tag-year" title={result.year === null ? findCopy.yearUnknown : undefined}>
          {result.year ?? "??"}
        </span>
      </div>
    </div>
  );
}

export function FindFacts({ result, hideLabeled, withLink }: { result: Result; hideLabeled: boolean; withLink: boolean }) {
  return (
    <div class="find-facts">
      <Labels labels={result.labels} />
      <span>{sourceKindNames[result.sourceKind]}</span>
      {result.foundBy ? <span>{findCopy.foundBy(result.foundBy)}</span> : null}
      {withLink ? <a href={itemHref(result.id, hideLabeled)}>{findCopy.link}</a> : null}
    </div>
  );
}

export function FindWhere({ result }: { result: Result }) {
  return (
    <p class="find-where">
      <span class="host">{displayHost(result.url)}</span>
      {result.linkStatus === "archived-only" ? <span>{findCopy.archivedOnly}</span> : null}
    </p>
  );
}

/** One find in a list of results. */
export function Tag({ result, hideLabeled }: { result: Result; hideLabeled: boolean }) {
  return (
    <article class="find">
      <PriceTag result={result} />
      <div class="find-body">
        <h2 class="find-title">
          <a href={goHref(result.id, hideLabeled)}>{result.title}</a>
        </h2>
        <FindWhere result={result} />
        {result.curatorNote ? <p class="note">{result.curatorNote}</p> : null}
        <FindFacts result={result} hideLabeled={hideLabeled} withLink />
        <details class="why">
          <summary>{findCopy.why}</summary>
          <EvidenceList result={result} />
        </details>
      </div>
    </article>
  );
}
