import type { Result } from "../../types";
import { findCopy } from "../copy";
import { displayUrl, safeHttpUrl } from "../format";

export function EvidenceList({ result }: { result: Result }) {
  const archive = safeHttpUrl(result.archiveUrl);

  return (
    <div class="evidence">
      {result.evidence.length > 0 ? (
        <ul class="evidence-list">
          {result.evidence.map((item) => {
            const url = safeHttpUrl(item.url);
            return (
              <li>
                {item.detail}
                {url ? (
                  <>
                    {" "}
                    <a class="url-text" href={url} rel="noopener noreferrer">{displayUrl(url)}</a>
                  </>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : null}
      {archive && result.linkStatus === "live" ? (
        <p>
          <a href={archive} rel="noopener noreferrer">{findCopy.archiveLink}</a>
        </p>
      ) : null}
    </div>
  );
}
