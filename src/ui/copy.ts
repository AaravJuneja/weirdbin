import type { Label, SourceKind } from "../types";

export const brand = {
  name: "weirdbin",
  description: "Search the weird internet.",
  pitch: "Viral clips, browser toys, reaction images and sites that probably shouldn't exist.",
};

export const homeCopy = {
  label: "Search memes, old jokes and the weird internet",
  tryHeading: "Try searching",
  suggestions: ["bing chilling", "smurf cat", "penguin", "badger badger", "crying cat", "flash"],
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
  sources: "Sources",
  foundBy: (who: string) => `Found by ${who}`,
  link: "Link to this find",
  open: "Open the site",
  openArchive: "Open the archived copy",
  archivedOnly: "The original is gone. This opens an archived copy.",
  archiveLink: "Archived copy",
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

export const footerCopy = {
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
