import { errorCopy, rummageCopy } from "../copy";
import { Layout } from "../layout";
import { homeHref, rummageHref } from "../urls";

export function ErrorPage({ status, hideLabeled }: { status: 400 | 404 | 500; hideLabeled: boolean }) {
  const copy = errorCopy[status];
  return (
    <Layout title={copy.title} hideLabeled={hideLabeled} noindex>
      <div class="error">
        <h1>{copy.title}</h1>
        <p>{copy.body}</p>
        <p class="empty-actions">
          <a href={homeHref(hideLabeled)}>Start over</a>
          <a href={rummageHref(hideLabeled)}>{rummageCopy.action}</a>
        </p>
      </div>
    </Layout>
  );
}
