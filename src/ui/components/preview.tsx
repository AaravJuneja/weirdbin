import type { Child } from "hono/jsx";
import type { Result } from "../../types";

export function Preview({ result, className, children }: { result: Result; className: string; children?: Child }) {
  const { previewImageUrl, previewPlayback } = result;

  return (
    <div
      class={previewPlayback ? `${className} preview-player` : className}
      data-preview-kind={previewPlayback?.kind}
      data-preview-src={previewPlayback?.url}
      data-preview-title={previewPlayback?.kind === "embed" ? result.title : undefined}
    >
      {previewImageUrl ? <img src={previewImageUrl} alt="" loading="lazy" decoding="async" /> : children}
      {previewPlayback ? <button class="preview-toggle" type="button" hidden>Play preview</button> : null}
    </div>
  );
}
