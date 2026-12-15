import type { ReportReason, Result } from "../../types";
import { SourceIcon } from "../components/source-icon";
import { Layout } from "../layout";
import { itemHref, reportHref } from "../urls";

export const reportReasons: Record<ReportReason, string> = {
  "ai-generated": "This appears AI-generated",
  "wrong-listing": "This find was added by mistake",
  duplicate: "This is a duplicate",
  "broken-preview": "The preview is broken or wrong",
};

export const MAX_REPORT_NOTE = 300;

export function ReportPage({ result, hideLabeled, sent, error, reason, note }: {
  result: Result;
  hideLabeled: boolean;
  sent?: boolean;
  error?: string;
  reason?: ReportReason;
  note?: string;
}) {
  const title = sent ? "Report received" : "Report a find";
  const back = itemHref(result.id, hideLabeled);
  return (
    <Layout title={title} hideLabeled={hideLabeled} noindex>
      <section class="prose report-page">
        <h1 class="icon-link"><SourceIcon kind="flag" /> {title}</h1>
        <p><a href={back}>{result.title}</a></p>
        {sent ? (
          <p>The report is in the review queue.</p>
        ) : (
          <form action={reportHref(result.id, hideLabeled)} method="post" class="report-form">
            {error ? <p role="alert"><strong>{error}</strong></p> : null}
            <fieldset>
              <legend>What's wrong with this find?</legend>
              {Object.entries(reportReasons).map(([value, label]) => (
                <label><input type="radio" name="reason" value={value} checked={reason === value} required /> {label}</label>
              ))}
            </fieldset>
            <label for="report-note">Extra detail (optional)</label>
            <textarea id="report-note" name="note" maxlength={MAX_REPORT_NOTE} rows={3}>{note ?? ""}</textarea>
            <p class="report-hint">A source link or short explanation helps. Reports are reviewed privately.</p>
            <div class="actions">
              <button class="button button-ink" type="submit">Send report</button>
              <a href={back}>Cancel</a>
            </div>
          </form>
        )}
      </section>
    </Layout>
  );
}
