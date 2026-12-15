export type Label = "adult" | "shock" | "flashing";

export type ReportReason = "ai-generated" | "wrong-listing" | "duplicate" | "broken-preview";

export type SourceKind =
  | "personal-site"
  | "forum"
  | "wiki"
  | "blog"
  | "flash"
  | "gallery"
  | "project"
  | "video"
  | "other";

export interface Evidence {
  kind: "archive-predates" | "known-author" | "community-history" | "other";
  detail: string;
  url?: string;
}

export interface PreviewPlayback {
  kind: "gif" | "video" | "embed";
  url: string;
}

export interface Result {
  id: string;
  url: string;
  title: string;
  curatorNote: string | null;
  previewImageUrl: string | null;
  previewPlayback: PreviewPlayback | null;
  previewText: string | null;
  foundBy: string | null;
  year: number | null;
  sourceKind: SourceKind;
  labels: Label[];
  evidence: Evidence[];
  reviewedAt: string | null;
  archiveUrl: string | null;
  linkStatus: "live" | "archived-only";
}

export interface SearchView {
  query: string;
  from?: number;
  to?: number;
  hideLabeled: boolean;
  results: Result[];
  total: number;
  page: number;
  pageSize: number;
  rummageEmpty?: boolean;
}

export interface SourceTotal {
  total: number;
  scope: string;
  url: string;
  checkedAt?: string;
}

export interface ProgressSource {
  id: string;
  indexed: number;
  available: number | null;
  configured: number;
  playable: number;
  checked: number;
  working: number;
  playbackChecked: number;
  playbackWorking: number;
  upstream?: SourceTotal;
}

export interface CatalogProgress {
  checkedAt: string;
  sources: ProgressSource[];
  history: { date: string; indexed: number; configured: number; checked: number; working: number }[];
}
