import type { Evidence, Label, SourceKind } from "../types";

export const brand = {
  name: "weirdbin",
  description: "Search the weird, human-made internet.",
  pitch: "Old forums, personal sites, fan pages and earnest projects nobody asked for.",
};

export const searchCopy = {
  placeholder: "penguin, probably",
  submit: "Search",
  hideLabeled: "Hide results labeled adult, shock or flashing",
  years: "Years",
  anyYear: "Any year",
  exactYears: "Pick exact years",
  from: "From",
  to: "To",
  applyYears: "Search these years",
  emptyQuery: "Type something. Or don't, and hit Rummage.",
  noResults: "nothing in the bin for that. try fewer words, or hit Rummage.",
  noResultsInYears: "Nothing in those years. Try any year instead.",
  previous: "Previous page",
  next: "Next page",
};

export const rummageCopy = {
  action: "Rummage",
  hint: "Open one random find",
  again: "Rummage again",
  emptyTitle: "The bin is empty",
  emptyBody: "Nothing has made it through review yet, so there's nothing to pull out. Check back later.",
  emptyHidden: "No unlabeled finds are available right now, and you're hiding labeled results.",
  showLabeled: "Show labeled results",
};

export const findCopy = {
  why: "Why we think a person made this",
  checkedUndated: "Checked by a person.",
  foundBy: (who: string) => `Found by ${who}`,
  link: "Link to this find",
  open: "Open the site",
  openArchive: "Open the archived copy",
  archivedOnly: "The original is gone. This opens an archived copy.",
  archiveLink: "Archived copy",
  archiveText: (url: string) => `Archived copy at ${url}`,
  confirmFirst: "Labeled. You'll be asked to confirm before it opens.",
  yearUnknown: "Year unknown",
};

export const sourceKindNames: Record<SourceKind, string> = {
  "personal-site": "Personal site",
  forum: "Forum",
  wiki: "Wiki",
  blog: "Blog",
  flash: "Flash",
  gallery: "Gallery",
  project: "Project",
  video: "Video",
  other: "Other",
};

export const evidenceKindNames: Record<Evidence["kind"], string> = {
  "archive-predates": "Early archived copy",
  "known-author": "Known author",
  "community-history": "Community history",
  other: "Other evidence",
};

export const labelNames: Record<Label, string> = {
  adult: "Adult",
  shock: "Shock",
  flashing: "Flashing images",
};

export const labelMeanings: Record<Label, string> = {
  adult: "Sexual or explicit material for adults only.",
  shock: "Graphic or disturbing material, such as gore.",
  flashing:
    "Flashing or strobing visuals. These can trigger seizures in people with photosensitive epilepsy.",
};

export const confirmCopy = {
  title: "Before you open this",
  intro: "A person who reviewed this page gave it these labels.",
  open: "Open the site",
  openArchive: "Open the archived copy",
  back: "Back to the find",
  instead: "Rummage something else",
};

export const footerCopy = {
  ai: "Every result is made by a person and checked by a person. The site itself was built with AI help.",
  about: "About",
  source: "Source code",
};

export const errorCopy = {
  400: {
    title: "That request didn't make sense",
    body: "Something in the address can't be read. Check it, or start a new search.",
  },
  404: {
    title: "Nothing in the bin here",
    body: "This find may have been taken out, or the address is off. Search again or Rummage.",
  },
  500: {
    title: "Something broke on our side",
    body: "Try again in a minute.",
  },
} as const;
