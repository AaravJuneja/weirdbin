import type { Child } from "hono/jsx";
import type { Result } from "../../types";

export function Preview({ result, className, children }: { result: Result; className: string; children?: Child }) {
  const { previewImageUrl, previewPlayback } = result;

  const hasMedia = !!(previewImageUrl || previewPlayback);
  const frame = (
    <div
      class={previewPlayback ? `${className} preview-player` : className}
      data-preview={hasMedia ? "" : undefined}
      data-preview-kind={previewPlayback?.kind}
      data-preview-src={previewPlayback?.url}
      data-preview-title={previewPlayback?.kind === "embed" ? result.title : undefined}
    >
      {previewImageUrl ? <>
        <img class="preview-poster" src={previewImageUrl} alt="" loading="lazy" decoding="async" />
        {children ? <div class="preview-fallback" hidden>{children}</div> : null}
      </> : children}
      {previewPlayback ? <button class="preview-toggle" type="button" hidden>Play preview</button> : null}
    </div>
  );

  if (!hasMedia || !result.labels.includes("adult")) return frame;

  return (
    <details class="preview-disclosure">
      <summary>Show adult preview</summary>
      <template>{frame}</template>
      <noscript>Enable JavaScript to load this preview.</noscript>
    </details>
  );
}
