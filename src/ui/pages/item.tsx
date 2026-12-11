import type { Result } from "../../types";
import { EvidenceList } from "../components/evidence";
import { FindFacts, FindWhere, PriceTag } from "../components/tag";
import { findCopy, rummageCopy } from "../copy";
import { Layout } from "../layout";
import { goHref, rummageHref } from "../urls";

export function ItemPage({ result, hideLabeled }: { result: Result; hideLabeled: boolean }) {
  const labeled = result.labels.length > 0;
  return (
    <Layout title={result.title} description={result.curatorNote ?? undefined} hideLabeled={hideLabeled}>
      <article class="find find-page">
        <PriceTag result={result} size="large" />
        <div class="find-body">
          <h1 class="find-title">{result.title}</h1>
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
          {labeled ? <p class="aside">{findCopy.confirmFirst}</p> : null}
          <section class="why-section">
            <h2>{findCopy.why}</h2>
            <EvidenceList result={result} />
          </section>
        </div>
      </article>
    </Layout>
  );
}
