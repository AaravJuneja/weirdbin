import type { Result } from "../../types";
import { LabelExplanations } from "../components/labels";
import { confirmCopy } from "../copy";
import { displayHost } from "../format";
import { Layout } from "../layout";
import { confirmedGoHref, itemHref, rummageHref } from "../urls";

export function ConfirmPage({ result, hideLabeled }: { result: Result; hideLabeled: boolean }) {
  return (
    <Layout title={confirmCopy.title} hideLabeled={hideLabeled} noindex>
      <div class="confirm">
        <h1>{confirmCopy.title}</h1>
        <p class="confirm-find">
          <strong>{result.title}</strong>
          <span class="host">{displayHost(result.url)}</span>
        </p>
        {result.labels.length > 0 ? (
          <>
            <p>{confirmCopy.intro}</p>
            <LabelExplanations labels={result.labels} />
          </>
        ) : null}
        <div class="actions">
          <a class="button button-ink" href={confirmedGoHref(result.id)}>
            {result.linkStatus === "archived-only" ? confirmCopy.openArchive : confirmCopy.open}
          </a>
          <a class="button button-quiet" href={itemHref(result.id, hideLabeled)}>
            {confirmCopy.back}
          </a>
        </div>
        <p>
          <a href={rummageHref(hideLabeled, result.id)}>{confirmCopy.instead}</a>
        </p>
      </div>
    </Layout>
  );
}
