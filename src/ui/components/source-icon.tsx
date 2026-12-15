// Icon shapes from Lucide (https://lucide.dev), ISC License. See LUCIDE-LICENSE.txt next to this file.
import type { SourceKind } from "../../types";

type Shape =
  | { path: string }
  | { rect: { x: number; y: number; width: number; height: number; rx: number } }
  | { circle: { cx: number; cy: number; r: number } };

type IconKind = SourceKind | "flag" | "list-checks";

const SHAPES: Record<IconKind, Shape[]> = {
  "personal-site": [
    { path: "M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8" },
    { path: "M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" },
  ],
  forum: [
    { path: "M16 10a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 14.286V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" },
    { path: "M20 9a2 2 0 0 1 2 2v10.286a.71.71 0 0 1-1.212.502l-2.202-2.202A2 2 0 0 0 17.172 19H10a2 2 0 0 1-2-2v-1" },
  ],
  wiki: [
    { path: "M12 5v16" },
    { path: "M20.001 19A2 2 0 0 0 22 17V5a2 2 0 0 0-1.999-2L16 3.002A5 5 0 0 0 12 5a5 5 0 0 0-4-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 1.999 2H8a5 5 0 0 1 4 2 5 5 0 0 1 4-2z" },
  ],
  blog: [
    { path: "M13 21h8" },
    { path: "M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z" },
  ],
  flash: [
    { path: "M15.914 4a1.5 1.5 0 0 0-2.474-1.561l-9 9A1.5 1.5 0 0 0 5.5 14h4.002a.5.5 0 0 1 .471.666L8.086 20a1.5 1.5 0 0 0 2.475 1.56l9-9A1.5 1.5 0 0 0 18.5 10h-3.997a.5.5 0 0 1-.472-.667z" },
  ],
  gallery: [
    { rect: { x: 3, y: 3, width: 18, height: 18, rx: 2 } },
    { circle: { cx: 9, cy: 9, r: 2 } },
    { path: "m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" },
  ],
  project: [
    { path: "M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.106-3.105c.32-.322.863-.22.983.218a6 6 0 0 1-8.259 7.057l-7.91 7.91a1 1 0 0 1-2.999-3l7.91-7.91a6 6 0 0 1 7.057-8.259c.438.12.54.662.219.984z" },
  ],
  video: [
    { path: "m12.296 3.464 3.02 3.956" },
    { path: "M20.2 6 3 11l-.9-2.4c-.3-1.1.3-2.2 1.3-2.5l13.5-4c1.1-.3 2.2.3 2.5 1.3z" },
    { path: "M3 11h18v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" },
    { path: "m6.18 5.276 3.1 3.899" },
  ],
  other: [
    { path: "M8.3 10a.7.7 0 0 1-.626-1.079L11.4 3a.7.7 0 0 1 1.198-.043L16.3 8.9a.7.7 0 0 1-.572 1.1Z" },
    { rect: { x: 3, y: 14, width: 7, height: 7, rx: 1 } },
    { circle: { cx: 17.5, cy: 17.5, r: 3.5 } },
  ],
  flag: [
    { path: "M4 22V4a1 1 0 0 1 .4-.8A6 6 0 0 1 8 2c3 0 5 2 7.333 2q2 0 3.067-.8A1 1 0 0 1 20 4v10a1 1 0 0 1-.4.8A6 6 0 0 1 16 16c-3 0-5-2-8-2a6 6 0 0 0-4 1.528" },
  ],
  "list-checks": [
    { path: "M13 5h8m-8 7h8m-8 7h8M3 17l2 2 4-4M3 7l2 2 4-4" },
  ],
};

export function SourceIcon({ kind }: { kind: IconKind }) {
  return (
    <svg
      class="source-icon"
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      {(SHAPES[kind] ?? SHAPES.other).map((shape) =>
        "path" in shape ? <path d={shape.path} /> : "rect" in shape ? <rect {...shape.rect} /> : <circle {...shape.circle} />,
      )}
    </svg>
  );
}
