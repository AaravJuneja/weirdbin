import type { Label } from "../../types";
import { LabelExplanations } from "../components/labels";
import { brand } from "../copy";
import { Layout } from "../layout";
import { sourceCodeHref } from "../urls";

const ALL_LABELS: Label[] = ["adult", "shock", "flashing"];

export function AboutPage({ hideLabeled = false }: { hideLabeled?: boolean } = {}) {
  return (
    <Layout title="About" description={brand.description} hideLabeled={hideLabeled}>
      <div class="prose">
        <h1>About {brand.name}</h1>
        <p>
          {brand.name} is a search engine for the weird, human-made internet: old forums, personal sites, fan
          pages, abandoned projects and earnest things nobody asked for. Search for penguin and you should get
          penguins, not just memes about penguins.
        </p>

        <h2>How a find gets in</h2>
        <p>
          Right now every find is suggested by a person. Scheduled crawling is planned to turn up more leads,
          and those will go through the same check. Before anything is listed, a person checks
          evidence that a human made it, like an archived copy from before AI generators were common, a known
          author, or a community that remembers it. Each find shows that evidence under “Why we think a person
          made this”.
        </p>
        <p>AI-generated content isn't allowed in the index. We can still get one wrong.</p>

        <h2>Labels</h2>
        <p>
          Some finds are for adults or hard to look at. They stay searchable, with a label, and opening one asks
          you to confirm first. Tick “Hide results labeled adult, shock or flashing” next to search to leave them
          out.
        </p>
        <LabelExplanations labels={ALL_LABELS} />

        <h2>AI and this site</h2>
        <p>
          Every result is made by a person and checked by a person, and no result text is generated. The site
          itself, including its code and some of its interface copy, was built with AI help.
        </p>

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
