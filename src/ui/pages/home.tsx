import { SearchForm } from "../components/search-form";
import { brand, homeCopy, rummageCopy } from "../copy";
import { Layout } from "../layout";
import { rummageHref, searchHref } from "../urls";

export function HomePage({ hideLabeled }: { hideLabeled: boolean }) {
  return (
    <Layout home hideLabeled={hideLabeled}>
      <div class="hero">
        <h1 class="hero-wordmark">{brand.name}</h1>
        <SearchForm variant="hero" hideLabeled={hideLabeled} label={homeCopy.label} />
        <div class="try">
          <h2 class="try-heading">
            {homeCopy.tryHeading}
          </h2>
          <ul>
            {homeCopy.suggestions.map((q) => (
              <li>
                <a class="try-query" href={searchHref({ q, hideLabeled })}>
                  {q}
                </a>
              </li>
            ))}
          </ul>
        </div>
        <a class="rummage-tag" href={rummageHref(hideLabeled)}>
          <span class="rummage-word">{rummageCopy.action}</span>
          <span class="rummage-hint">{rummageCopy.hint}</span>
        </a>
        <p class="hero-pitch">{brand.pitch}</p>
      </div>
    </Layout>
  );
}
