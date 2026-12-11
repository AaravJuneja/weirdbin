import type { Result } from "../../types";
import { evidenceKindNames, findCopy } from "../copy";
import { displayUrl, formatDate, safeHttpUrl } from "../format";

/**
 * Evidence links point at third-party pages. On labeled finds they stay text only,
 * so nothing here can skip the confirmation step.
 */
export function EvidenceList({ result }: { result: Result }) {
  const labeled = result.labels.length > 0;
  const reviewed = formatDate(result.reviewedAt);
  const archive = safeHttpUrl(result.archiveUrl);

  return (
    <div class="evidence">
      {result.evidence.length > 0 ? (
        <ul class="evidence-list">
          {result.evidence.map((item) => {
            const url = safeHttpUrl(item.url);
            return (
              <li>
                <strong>{evidenceKindNames[item.kind]}.</strong> {item.detail}
                {url ? (
                  <>
                    {" "}
                    {labeled ? (
                      <span class="url-text">{displayUrl(url)}</span>
                    ) : (
                      <a href={url} rel="noopener noreferrer">
                        {displayUrl(url)}
                      </a>
                    )}
                  </>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : null}
      {archive && result.linkStatus === "live" ? (
        <p>
          {labeled ? (
            <span class="url-text">{findCopy.archiveText(displayUrl(archive))}</span>
          ) : (
            <a href={archive} rel="noopener noreferrer">
              {findCopy.archiveLink}
            </a>
          )}
        </p>
      ) : null}
      <p class="checked">
        {reviewed ? (
          <>
            Checked by a person on <time datetime={result.reviewedAt}>{reviewed}</time>.
          </>
        ) : (
          findCopy.checkedUndated
        )}
      </p>
    </div>
  );
}
