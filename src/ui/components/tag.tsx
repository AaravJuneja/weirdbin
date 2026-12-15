import type { Result } from "../../types";
import { findCopy, sourceKindNames } from "../copy";
import { displayHost, tiltClass } from "../format";
import { goHref, itemHref, reportHref } from "../urls";
import { EvidenceList } from "./evidence";
import { Labels } from "./labels";
import { Preview } from "./preview";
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

export function ReportLink({ id, hideLabeled }: { id: string; hideLabeled: boolean }) {
  return <a class="icon-link" href={reportHref(id, hideLabeled)}><SourceIcon kind="flag" /> Report</a>;
}

const PANEL_TONES: Record<ReturnType<typeof tiltClass>, string> = {
  "tilt-1": "card-panel-tag",
  "tilt-2": "card-panel-mark",
  "tilt-3": "card-panel-field",
  "tilt-4": "card-panel-tag",
  "tilt-5": "card-panel-mark",
};

/** The find's own words fill the card when there is no preview image. */
function CardArt({ result, panelText }: { result: Result; panelText: string | null }) {
  return (
    <div class="card-art">
      <Preview result={result} className="card-frame">
        <div class={`card-panel ${PANEL_TONES[tiltClass(result.id)]}`}>
          {panelText ? <p class="card-panel-text">{panelText}</p> : <p class="card-panel-text card-panel-title">{result.title}</p>}
        </div>
      </Preview>
      <Labels labels={result.labels} />
    </div>
  );
}

/** One find in a grid of results. */
export function Tag({ result, hideLabeled }: { result: Result; hideLabeled: boolean }) {
  const href = goHref(result.id, hideLabeled);
  const panelText = result.previewText ?? (result.previewImageUrl ? null : result.curatorNote);
  const note = result.curatorNote !== panelText ? result.curatorNote : null;

  return (
    <article class="card">
      <CardArt result={result} panelText={panelText} />
      <h2 class="card-title">
        <a href={href}>{result.title}</a>
      </h2>
      <p class="card-host">
        <span class="host">{displayHost(result.url)}</span>
      </p>
      {note ? <p class="card-note">{note}</p> : null}
      {result.linkStatus === "archived-only" ? <p class="card-aside">{findCopy.archivedOnly}</p> : null}
      <p class="card-meta">
        <span class="card-kind">
          <SourceIcon kind={result.sourceKind} />
          {sourceKindNames[result.sourceKind]}
        </span>
        {result.year === null ? null : <span>{result.year}</span>}
        {result.foundBy ? <span>{findCopy.foundBy(result.foundBy)}</span> : null}
      </p>
      <div class="card-links">
        <a href={itemHref(result.id, hideLabeled)}>{findCopy.link}</a>
        <details class="why">
          <summary>{findCopy.sources}</summary>
          <EvidenceList result={result} />
        </details>
        <ReportLink id={result.id} hideLabeled={hideLabeled} />
      </div>
    </article>
  );
}
