import snapshot from "../../data/progress.json";
import type { CatalogProgress } from "../../types";
import { SourceIcon } from "../components/source-icon";
import { formatCount } from "../format";
import { Layout } from "../layout";

const sourceNames: Record<string, string> = {
  curated: "Individual finds",
  flashpoint: "Flashpoint Archive",
  "meme-generator": "Meme Generator",
  kym: "Know Your Meme",
  giphy: "GIPHY",
  jaup: "Just Another Useless Page",
  vistar: "Vistar’s Weird Site of the Day",
  b95: "The Bottom 95% of All Websites",
  strange: "Pretty Strange Sites",
  monkeon: "90s Web Humor Button",
  curlie: "Curlie Humor",
};

const dateFormat = new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" });
const percent = new Intl.NumberFormat("en-US", { style: "percent", maximumFractionDigits: 1 });
const progress: CatalogProgress = snapshot;
const sources = [...progress.sources].sort((a, b) => Number(b.id === "curated") - Number(a.id === "curated") || b.indexed - a.indexed);
const summary = progress.history.at(-1)!;
const playable = sources.reduce((total, row) => total + row.playable, 0);
const direct = sources.reduce((total, row) => total + row.playbackChecked, 0);
const directWorking = sources.reduce((total, row) => total + row.playbackWorking, 0);

export function ProgressPage({ hideLabeled }: { hideLabeled: boolean }) {
  return (
    <Layout title="Catalog progress" description="Weirdbin's source coverage and preview checks." hideLabeled={hideLabeled}>
      <div class="progress-page prose">
        <h1 class="icon-link"><SourceIcon kind="list-checks" /> Catalog progress</h1>
        <p>What’s in the bin, what has a preview, and what loaded in the latest check.</p>
        <p class="progress-date">Snapshot checked <time datetime={progress.checkedAt}>{dateFormat.format(new Date(progress.checkedAt))}</time></p>

        <dl class="progress-summary">
          <div>
            <dt>Finds indexed</dt>
            <dd>{formatCount(summary.indexed)}</dd>
          </div>
          <div>
            <dt>With a preview</dt>
            <dd>{formatCount(summary.configured)} <small>of {formatCount(summary.indexed)}</small></dd>
            <meter min={0} max={summary.indexed || 1} value={summary.configured} aria-label="Share of finds with a preview" />
          </div>
          <div>
            <dt>Previews reachable in sample</dt>
            <dd>{formatCount(summary.working)} <small>of {formatCount(summary.checked)}</small></dd>
          </div>
        </dl>

        <h2>By source</h2>
        <table class="progress-table">
          <thead><tr><th scope="col">Source</th><th scope="col">Indexed</th><th scope="col">Previews</th><th scope="col">Sample</th></tr></thead>
          <tbody>
            {sources.map(row => (
              <tr>
                <th scope="row">{sourceNames[row.id] ?? row.id}</th>
                <td>{formatCount(row.indexed)}{row.upstream
                  ? <small>of <a href={row.upstream.url} title={row.upstream.scope}>{formatCount(row.upstream.total)}</a></small>
                  : row.available !== null && <small>of {formatCount(row.available)}</small>}</td>
                <td>{formatCount(row.configured)} <small>{row.indexed ? percent.format(row.configured / row.indexed) : "0%"}</small></td>
                <td>{row.checked ? <>{formatCount(row.working)} <small>of {formatCount(row.checked)}</small></> : <small>No checks</small>}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <h2>GIFs and videos</h2>
        <p>{formatCount(playable)} finds have a GIF or video player. {formatCount(directWorking)} of {formatCount(direct)} sampled GIF and video files responded. YouTube thumbnails count as stills in the sample; the check doesn’t measure YouTube playback.</p>

        {progress.history.length > 1 && <>
          <h2>Recent snapshots</h2>
          <table class="progress-table">
            <thead><tr><th scope="col">Date</th><th scope="col">Indexed</th><th scope="col">Previews</th><th scope="col">Sample</th></tr></thead>
            <tbody>{[...progress.history].reverse().map(row => <tr>
              <th scope="row"><time datetime={row.date}>{dateFormat.format(new Date(row.date))}</time></th>
              <td>{formatCount(row.indexed)}</td><td>{formatCount(row.configured)}</td><td>{row.working} of {row.checked}</td>
            </tr>)}</tbody>
          </table>
        </>}

        <h2>How it’s counted</h2>
        <p><strong>Indexed</strong> shows Weirdbin’s count alongside the linked source total. Each source’s last successful check is in the JSON. An unlinked total counts records prepared for import.</p>
        <p>Know Your Meme compares the 2020 import with all encyclopedia entries. Flashpoint compares the older games and animations in Weirdbin with the full archive. Curlie totals cover its English Humor branch. The vintage directories use their published link lists, and GIPHY and Meme Generator use their 2018 Library of Congress datasets. These counts don’t measure exact overlap.</p>
        <p><strong>Previews</strong> counts finds set up to show a real still, GIF or clip. <strong>Sample</strong> tests up to 24 configured previews per source for a reachable media file.</p>
        <p><a href="/api/progress">Download the counts as JSON</a></p>
      </div>
    </Layout>
  );
}
