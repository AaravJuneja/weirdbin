import type { Label } from "../../types";
import { LabelExplanations } from "../components/labels";
import { brand } from "../copy";
import { Layout } from "../layout";
import { flashingHref, progressHref, sourceCodeHref } from "../urls";

const ALL_LABELS: Label[] = ["adult", "shock", "flashing"];

export function AboutPage({ hideLabeled = false }: { hideLabeled?: boolean } = {}) {
  return (
    <Layout title="About" description={brand.description} hideLabeled={hideLabeled}>
      <div class="prose">
        <h1>About {brand.name}</h1>
        <p>
          {brand.name} is a search engine for the weird internet: old forums, personal sites, fan
          pages, abandoned projects and earnest things nobody asked for. Search for penguin and you should get
          penguins, not just memes about penguins.
        </p>

        <h2>Labels</h2>
        <p>
          Some finds carry content labels. Use the search filter to hide all labeled finds, or{" "}
          <a href={hideLabeled ? `${flashingHref}?hide=labeled` : flashingHref}>change your flashing images preference</a>.
        </p>
        <LabelExplanations labels={ALL_LABELS} />
        <p>Adult previews load only when you select <strong>Show adult preview</strong>.</p>

        <h2>Catalog progress</h2>
        <p><a href={progressHref(hideLabeled)}>See source coverage and preview checks</a>. Use Report on any find to flag a problem for review.</p>

        <h2>Open source</h2>
        <p>
          The code is MIT licensed and lives on <a href={sourceCodeHref}>GitHub</a>. The {brand.name} name and
          wordmark aren't covered by that licence. Type is set in Shantell Sans and Atkinson Hyperlegible Next,
          both under the SIL Open Font License. Icons are from Lucide, under the ISC License.
        </p>
      </div>
    </Layout>
  );
}
