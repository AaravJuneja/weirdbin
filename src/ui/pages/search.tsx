import type { SearchView } from "../../types";
import { Pagination } from "../components/pagination";
import { SearchForm } from "../components/search-form";
import { Tag } from "../components/tag";
import { YearFilter } from "../components/year-filter";
import { rummageCopy, searchCopy } from "../copy";
import { currentYear, formatCount } from "../format";
import { Layout } from "../layout";
import { homeHref, rummageHref, searchHref } from "../urls";

function yearPhrase(from?: number, to?: number): string {
  if (from !== undefined && to !== undefined) return from === to ? ` in ${from}` : ` from ${from} to ${to}`;
  if (from !== undefined) return ` from ${from} on`;
  if (to !== undefined) return ` up to ${to}`;
  return "";
}

export function SearchPage(view: SearchView) {
  const { query, from, to, hideLabeled } = view;
  const maxYear = currentYear();
  const hasYears = from !== undefined || to !== undefined;

  return (
    <Layout title={query ? `Search: ${query}` : "Search"} hideLabeled={hideLabeled} headerSearch={false} noindex
      hasPreviews={view.results.some(result => result.previewImageUrl || result.previewPlayback)}>
      <div class="search-tools">
        <SearchForm variant="full" q={query} from={from} to={to} hideLabeled={hideLabeled} maxYear={maxYear} />
        <YearFilter q={query} from={from} to={to} hideLabeled={hideLabeled} maxYear={maxYear} />
      </div>

      {view.rummageEmpty ? (
        <div class="empty empty-bin">
          <h1>{rummageCopy.emptyTitle}</h1>
          <p>{hideLabeled ? rummageCopy.emptyHidden : rummageCopy.emptyBody}</p>
          {hideLabeled ? (
            <p>
              <a href={homeHref(false)}>{rummageCopy.showLabeled}</a>
            </p>
          ) : null}
        </div>
      ) : query === "" ? (
        <p class="empty">
          {searchCopy.emptyQuery} <a href={rummageHref(hideLabeled)}>{rummageCopy.action}</a>
        </p>
      ) : (
        <>
          <h1 class="results-summary">
            {formatCount(view.total)} {view.total === 1 ? "find" : "finds"} for “{query}”{yearPhrase(from, to)}
          </h1>
          {view.results.length > 0 ? (
            <ol class="cards">
              {view.results.map((result) => (
                <li>
                  <Tag result={result} hideLabeled={hideLabeled} />
                </li>
              ))}
            </ol>
          ) : (
            <div class="empty">
              <p>{hasYears ? searchCopy.noResultsInYears : searchCopy.noResults}</p>
              <p class="empty-actions">
                {hasYears ? <a href={searchHref({ q: query, hideLabeled })}>{searchCopy.anyYear}</a> : null}
                <a href={rummageHref(hideLabeled)}>{rummageCopy.action}</a>
              </p>
            </div>
          )}
          <Pagination view={view} />
        </>
      )}
    </Layout>
  );
}
