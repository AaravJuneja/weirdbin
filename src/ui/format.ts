/** Returns the URL only if it is a plain http(s) address, so stored values can't become script links. */
export function safeHttpUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:" ? url.href : null;
  } catch {
    return null;
  }
}

/** A short, readable form of a URL: host plus path, without the scheme or a leading "www.". */
export function displayUrl(value: string, maxLength = 60): string {
  let text = value;
  try {
    const url = new URL(value);
    const path = url.pathname === "/" ? "" : url.pathname;
    text = `${url.hostname.replace(/^www\./, "")}${path}${url.search}`;
  } catch {
    // Show the stored value as is.
  }
  return text.length > maxLength ? `${text.slice(0, maxLength - 1)}…` : text;
}

export function displayHost(value: string): string {
  try {
    return new URL(value).hostname.replace(/^www\./, "");
  } catch {
    return displayUrl(value);
  }
}

const reviewDateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

export function formatDate(iso: string): string | null {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : reviewDateFormat.format(date);
}

export function formatCount(n: number): string {
  return n.toLocaleString("en-US");
}

const TILTS = ["tilt-1", "tilt-2", "tilt-3", "tilt-4", "tilt-5"] as const;

/** A stable tilt per find, so a tag hangs the same way every time it is shown. */
export function tiltClass(id: string): (typeof TILTS)[number] {
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  return TILTS[hash % TILTS.length]!;
}

export function currentYear(): number {
  return new Date().getUTCFullYear();
}
