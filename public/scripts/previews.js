const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const previews = new Map();
const observer = new IntersectionObserver(entries => {
  for (const entry of entries) previews.get(entry.target)(entry.intersectionRatio >= 0.5);
}, { threshold: 0.5 });

for (const poster of document.querySelectorAll(".preview-poster")) {
  function showFallback() {
    const preview = poster.parentElement;
    const fallback = preview.querySelector(".preview-fallback");
    poster.remove();
    if (fallback) fallback.hidden = false;
    else if (!preview.hasAttribute("data-preview-src")) preview.remove();
  }

  if (poster.complete && poster.naturalWidth === 0) showFallback();
  else poster.addEventListener("error", showFallback, { once: true });
}

for (const preview of document.querySelectorAll("[data-preview-src]")) {
  const { previewKind, previewSrc, previewTitle } = preview.dataset;
  const button = preview.querySelector(".preview-toggle");
  let media;
  let requested = false;
  let automatic = previewKind !== "embed";
  let inView = false;

  function stop() {
    requested = false;
    preview.classList.remove("is-playing");
    button.textContent = "Play preview";

    if (media instanceof HTMLVideoElement) {
      media.pause();
    } else {
      media?.remove();
      media = undefined;
    }
  }

  function start() {
    if (requested || button.hidden) return;
    requested = true;
    button.textContent = previewKind === "embed" ? "Close preview" : "Pause preview";

    if (!media) {
      const tag = previewKind === "video" ? "video" : previewKind === "gif" ? "img" : "iframe";
      const element = document.createElement(tag);
      element.className = "preview-media";
      if (element instanceof HTMLVideoElement) {
        element.muted = true;
        element.loop = true;
        element.playsInline = true;
      } else if (element instanceof HTMLImageElement) {
        element.alt = "";
      } else {
        element.title = `${previewTitle} video preview`;
        element.referrerPolicy = "strict-origin-when-cross-origin";
        element.allow = "autoplay; encrypted-media; fullscreen; picture-in-picture";
      }

      element.addEventListener(tag === "video" ? "playing" : "load", () => {
        if (requested && media === element) preview.classList.add("is-playing");
      });
      element.addEventListener("error", () => {
        if (media !== element) return;
        stop();
        element.remove();
        media = undefined;
        button.hidden = true;
      });
      media = element;
      element.src = previewSrc;
      preview.append(element);
    }

    if (media instanceof HTMLVideoElement) {
      media.play().catch(error => {
        if (error.name !== "AbortError") stop();
      });
    }
  }

  function sync(visible = inView) {
    inView = visible;
    if (!automatic) return;
    if (inView && !document.hidden && !reducedMotion.matches) start();
    else if (requested) stop();
  }

  button.hidden = false;
  button.addEventListener("click", () => {
    automatic = false;
    if (requested) stop();
    else start();
  });

  if (automatic) {
    previews.set(preview, sync);
    observer.observe(preview);
  }
}

function syncPreviews() {
  for (const sync of previews.values()) sync();
}

document.addEventListener("visibilitychange", syncPreviews);
reducedMotion.addEventListener("change", syncPreviews);
