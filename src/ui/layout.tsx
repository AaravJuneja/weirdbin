import type { Child } from "hono/jsx";
import { raw } from "hono/html";
import { SearchForm } from "./components/search-form";
import { brand, footerCopy, rummageCopy } from "./copy";
import { aboutHref, homeHref, progressHref, rummageHref, sourceCodeHref } from "./urls";

interface LayoutProps {
  title?: string;
  description?: string;
  hideLabeled: boolean;
  /** The home page has its own hero and no site header. */
  home?: boolean;
  /** Pages with their own main search form leave it out of the header. */
  headerSearch?: boolean;
  q?: string;
  noindex?: boolean;
  hasPreviews?: boolean;
  children: Child;
}

export function Layout(props: LayoutProps) {
  const { hideLabeled, home = false, headerSearch = true } = props;
  const title = props.title ? `${props.title} | ${brand.name}` : `${brand.name}: ${brand.description}`;

  return (
    <>
      {raw("<!doctype html>")}
      <html lang="en">
        <head>
          <meta charset="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          <title>{title}</title>
          <meta name="description" content={props.description ?? brand.description} />
          {props.noindex ? <meta name="robots" content="noindex" /> : null}
          <meta name="color-scheme" content="light dark" />
          <meta name="theme-color" content="#FBFBF7" media="(prefers-color-scheme: light)" />
          <meta name="theme-color" content="#0E1A4F" media="(prefers-color-scheme: dark)" />
          <meta property="og:site_name" content={brand.name} />
          <meta property="og:title" content={props.title ?? brand.name} />
          <meta property="og:description" content={props.description ?? brand.description} />
          <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
          <link rel="preload" href="/fonts/atkinson-hyperlegible-next-latin.woff2" as="font" type="font/woff2" crossorigin="" />
          <link rel="preload" href="/fonts/shantell-sans-latin.woff2" as="font" type="font/woff2" crossorigin="" />
          <link rel="stylesheet" href="/styles/weirdbin.css" />
          {props.hasPreviews ? <script src="/scripts/previews.js" defer /> : null}
        </head>
        <body class={home ? "page-home" : undefined}>
          {!home ? (
            <header class="site-header">
              <a class="wordmark" href={homeHref(hideLabeled)}>
                {brand.name}
              </a>
              {headerSearch ? <SearchForm variant="compact" q={props.q} hideLabeled={hideLabeled} /> : null}
              <nav class="site-nav">
                <a class="rummage-link" href={rummageHref(hideLabeled)}>
                  {rummageCopy.action}
                </a>
                <a href={aboutHref(hideLabeled)}>{footerCopy.about}</a>
              </nav>
            </header>
          ) : null}
          <main>{props.children}</main>
          <footer class="site-footer">
            <p class="footer-links">
              <a href={aboutHref(hideLabeled)}>{footerCopy.about}</a>
              <a href={progressHref(hideLabeled)}>Progress</a>
              <a href={sourceCodeHref}>{footerCopy.source}</a>
            </p>
          </footer>
        </body>
      </html>
    </>
  );
}
