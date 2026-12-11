import { SearchForm } from "../components/search-form";
import { brand, rummageCopy } from "../copy";
import { Layout } from "../layout";
import { rummageHref } from "../urls";

export function HomePage({ hideLabeled }: { hideLabeled: boolean }) {
  return (
    <Layout home hideLabeled={hideLabeled}>
      <div class="hero">
        <h1 class="hero-wordmark">{brand.name}</h1>
        <SearchForm variant="hero" hideLabeled={hideLabeled} label={brand.description} />
        <p class="hero-pitch">{brand.pitch}</p>
        <a class="rummage-tag" href={rummageHref(hideLabeled)}>
          <span class="rummage-word">{rummageCopy.action}</span>
          <span class="rummage-hint">{rummageCopy.hint}</span>
        </a>
      </div>
    </Layout>
  );
}
