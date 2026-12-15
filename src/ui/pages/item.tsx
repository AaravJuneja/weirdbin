import type { Result } from "../../types";
import { EvidenceList } from "../components/evidence";
import { Preview } from "../components/preview";
import { FindFacts, FindWhere, PriceTag, ReportLink } from "../components/tag";
import { findCopy, rummageCopy } from "../copy";
import { Layout } from "../layout";
import { goHref, rummageHref } from "../urls";

export function ItemPage({ result, hideLabeled }: { result: Result; hideLabeled: boolean }) {
  return (
    <Layout title={result.title} description={result.curatorNote ?? undefined} hideLabeled={hideLabeled}
      hasPreviews={!!(result.previewImageUrl || result.previewPlayback)}>
      <article class="find find-page">
        <PriceTag result={result} size="large" />
        <div class="find-body">
          <h1 class="find-title">{result.title}</h1>
          {result.previewImageUrl || result.previewPlayback ? (
            <Preview result={result} className="find-preview">
              {result.previewText ? <blockquote class="find-excerpt">{result.previewText}</blockquote> : null}
            </Preview>
          ) : result.previewText ? (
            <blockquote class="find-excerpt">{result.previewText}</blockquote>
          ) : null}
          <FindWhere result={result} />
          {result.curatorNote ? <p class="note">{result.curatorNote}</p> : null}
          <FindFacts result={result} hideLabeled={hideLabeled} withLink={false} />
          <div class="actions">
            <a class="button button-ink" href={goHref(result.id, hideLabeled)}>
              {result.linkStatus === "archived-only" ? findCopy.openArchive : findCopy.open}
            </a>
            <a class="button button-quiet" href={rummageHref(hideLabeled, result.id)}>
              {rummageCopy.again}
            </a>
          </div>
          <section class="why-section">
            <h2>{findCopy.sources}</h2>
            <EvidenceList result={result} />
            <p class="report-item"><ReportLink id={result.id} hideLabeled={hideLabeled} /></p>
          </section>
        </div>
      </article>
    </Layout>
  );
}
