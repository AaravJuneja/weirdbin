import { Layout } from "../layout";
import { flashingHref } from "../urls";

export function FlashingPage({ hideLabeled, next, choice }: {
  hideLabeled: boolean;
  next: string;
  choice?: "on" | "off";
}) {
  return (
    <Layout title="Flashing images" hideLabeled={hideLabeled} noindex>
      <section class="flashing-choice">
        <h1>Show flashing images?</h1>
        <p>Some finds contain flashing or strobing visuals. These can trigger seizures in people with photosensitive epilepsy.</p>
        {choice ? <p>Flashing images are currently {choice === "on" ? "shown" : "hidden"}.</p> : null}
        <form class="actions" action={flashingHref} method="post">
          <input type="hidden" name="next" value={next} />
          <button class="button button-ink" type="submit" name="flashing" value="off">Hide flashing images</button>
          <button class="button button-quiet" type="submit" name="flashing" value="on">Show flashing images</button>
        </form>
        <p>You can change this from About.</p>
      </section>
    </Layout>
  );
}
