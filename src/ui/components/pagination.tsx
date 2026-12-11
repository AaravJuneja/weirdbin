import type { SearchView } from "../../types";
import { searchCopy } from "../copy";
import { searchHref } from "../urls";

export function Pagination({ view }: { view: SearchView }) {
  const pageCount = Math.max(1, Math.ceil(view.total / Math.max(1, view.pageSize)));
  if (pageCount <= 1) return null;
  const href = (page: number) =>
    searchHref({ q: view.query, from: view.from, to: view.to, page, hideLabeled: view.hideLabeled });

  return (
    <nav class="pagination">
      {view.page > 1 ? (
        <a href={href(view.page - 1)} rel="prev">
          {searchCopy.previous}
        </a>
      ) : null}
      <span class="pagination-count">
        Page {view.page} of {pageCount}
      </span>
      {view.page < pageCount ? (
        <a href={href(view.page + 1)} rel="next">
          {searchCopy.next}
        </a>
      ) : null}
    </nav>
  );
}
