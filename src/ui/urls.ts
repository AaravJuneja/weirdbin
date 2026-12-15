export interface SearchHrefOptions {
  q: string;
  from?: number;
  to?: number;
  page?: number;
  hideLabeled: boolean;
}

function withQuery(path: string, params: URLSearchParams): string {
  const query = params.toString();
  return query ? `${path}?${query}` : path;
}

function hideParams(hideLabeled: boolean): URLSearchParams {
  const params = new URLSearchParams();
  if (hideLabeled) params.set("hide", "labeled");
  return params;
}

export function homeHref(hideLabeled: boolean): string {
  return withQuery("/", hideParams(hideLabeled));
}

export function searchHref(options: SearchHrefOptions): string {
  const params = new URLSearchParams();
  if (options.q) params.set("q", options.q);
  if (options.from !== undefined) params.set("from", String(options.from));
  if (options.to !== undefined) params.set("to", String(options.to));
  if (options.page !== undefined && options.page > 1) params.set("page", String(options.page));
  if (options.hideLabeled) params.set("hide", "labeled");
  return withQuery("/search", params);
}

export function rummageHref(hideLabeled: boolean, exclude?: string): string {
  const params = new URLSearchParams();
  if (exclude) params.set("exclude", exclude);
  if (hideLabeled) params.set("hide", "labeled");
  return withQuery("/rummage", params);
}

export function itemHref(id: string, hideLabeled: boolean): string {
  return withQuery(`/i/${encodeURIComponent(id)}`, hideParams(hideLabeled));
}

export function reportHref(id: string, hideLabeled: boolean, sent = false): string {
  const params = hideParams(hideLabeled);
  if (sent) params.set("sent", "1");
  return withQuery(`/i/${encodeURIComponent(id)}/report`, params);
}

/** Every outbound visit to a find goes through /go so the server can check labels first. */
export function goHref(id: string, hideLabeled: boolean): string {
  return withQuery(`/go/${encodeURIComponent(id)}`, hideParams(hideLabeled));
}

export function aboutHref(hideLabeled: boolean): string {
  return withQuery("/about", hideParams(hideLabeled));
}

export function progressHref(hideLabeled: boolean): string {
  return withQuery("/progress", hideParams(hideLabeled));
}
export const flashingHref = "/preferences/flashing";
export const sourceCodeHref = "https://github.com/AaravJuneja/weirdbin";
