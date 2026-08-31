export type RevealShape = {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  rotate?: number;
};

export type FieldNoteReveal = {
  id: string;
  region: string;
  copy: string;
  shapes: RevealShape[];
};

export const fieldNotesArtwork = {
  src: "/nyc-field-notes-original.jpg",
  width: 1290,
  height: 1520,
  alt: "Original pencil sketch of New York memories including the skyline, Brooklyn Bridge, brownstones, pizza, bagel, cheesecake, pasta and wine.",
};

// Coordinates are intentionally soft and overlapping. They locate memories in the
// source artwork without tracing, modifying, or generating any part of it.
export const fieldNoteReveals: FieldNoteReveal[] = [
  {
    id: "chelsea",
    region: "glasses",
    copy: "The city is starting to look familiar.",
    shapes: [
      { cx: 300, cy: 1320, rx: 245, ry: 170, rotate: -8 },
      { cx: 420, cy: 1265, rx: 145, ry: 110, rotate: -12 },
    ],
  },
  {
    id: "popup-bagels",
    region: "bagel",
    copy: "Okay. That one was worth it.",
    shapes: [
      { cx: 690, cy: 285, rx: 205, ry: 175, rotate: 4 },
      { cx: 620, cy: 340, rx: 135, ry: 100, rotate: -10 },
    ],
  },
  {
    id: "high-line",
    region: "elevated path and trees",
    copy: "One more piece of New York.",
    shapes: [
      { cx: 510, cy: 855, rx: 170, ry: 280, rotate: -13 },
      { cx: 575, cy: 970, rx: 125, ry: 210, rotate: 8 },
    ],
  },
  {
    id: "chelsea-market",
    region: "upper market details",
    copy: "Another piece found.",
    shapes: [
      { cx: 390, cy: 310, rx: 225, ry: 205, rotate: 12 },
      { cx: 515, cy: 365, rx: 125, ry: 105, rotate: -8 },
    ],
  },
  {
    id: "mango-sticky-rice",
    region: "food-paper details",
    copy: "Keep this one.",
    shapes: [
      { cx: 625, cy: 405, rx: 180, ry: 100, rotate: -5 },
      { cx: 760, cy: 355, rx: 120, ry: 115, rotate: 18 },
    ],
  },
  {
    id: "west-village",
    region: "brownstones",
    copy: "No seashells but concrete footprints.",
    shapes: [
      { cx: 295, cy: 790, rx: 255, ry: 340, rotate: -7 },
      { cx: 415, cy: 930, rx: 210, ry: 255, rotate: 11 },
    ],
  },
  {
    id: "joes-pizza",
    region: "pizza",
    copy: "Okay. That one was worth it.",
    shapes: [
      { cx: 315, cy: 245, rx: 260, ry: 220, rotate: -14 },
      { cx: 420, cy: 330, rx: 175, ry: 155, rotate: 18 },
    ],
  },
  {
    id: "nypl",
    region: "midtown skyline",
    copy: "One less thing left imagined.",
    shapes: [
      { cx: 1025, cy: 270, rx: 250, ry: 250, rotate: 7 },
      { cx: 1125, cy: 360, rx: 150, ry: 150, rotate: -12 },
    ],
  },
  {
    id: "dumbo",
    region: "Brooklyn waterfront",
    copy: "The city is starting to look familiar.",
    shapes: [
      { cx: 920, cy: 850, rx: 300, ry: 150, rotate: -8 },
      { cx: 1080, cy: 845, rx: 165, ry: 120, rotate: 10 },
    ],
  },
  {
    id: "brooklyn-bridge",
    region: "Brooklyn Bridge",
    copy: "One more piece of New York.",
    shapes: [
      { cx: 980, cy: 745, rx: 325, ry: 220, rotate: 5 },
      { cx: 835, cy: 765, rx: 180, ry: 130, rotate: -12 },
    ],
  },
  {
    id: "seaglass",
    region: "harbor and sailboat",
    copy: "Another piece found.",
    shapes: [
      { cx: 940, cy: 480, rx: 310, ry: 115, rotate: 2 },
      { cx: 955, cy: 505, rx: 105, ry: 125, rotate: -8 },
    ],
  },
  {
    id: "mercer-labs",
    region: "One World Trade and skyline",
    copy: "New York, developing.",
    shapes: [
      { cx: 855, cy: 250, rx: 135, ry: 260, rotate: 3 },
      { cx: 820, cy: 375, rx: 135, ry: 120, rotate: -11 },
    ],
  },
  {
    id: "soho",
    region: "downtown street",
    copy: "No seashells but concrete footprints.",
    shapes: [
      { cx: 445, cy: 980, rx: 245, ry: 255, rotate: 17 },
      { cx: 575, cy: 1080, rx: 135, ry: 170, rotate: -9 },
    ],
  },
  {
    id: "soho-shopping",
    region: "street and storefront details",
    copy: "Being ‘free’ with you.",
    shapes: [
      { cx: 235, cy: 1030, rx: 165, ry: 210, rotate: -9 },
      { cx: 355, cy: 1110, rx: 145, ry: 125, rotate: 12 },
    ],
  },
  {
    id: "nolita",
    region: "heart and connective street lines",
    copy: "Keep this one.",
    shapes: [
      { cx: 630, cy: 1040, rx: 150, ry: 165, rotate: -4 },
      { cx: 680, cy: 930, rx: 110, ry: 175, rotate: 12 },
    ],
  },
  {
    id: "eileens",
    region: "cheesecake",
    copy: "Okay. That one was worth it.",
    shapes: [
      { cx: 930, cy: 1020, rx: 220, ry: 145, rotate: -3 },
      { cx: 835, cy: 1055, rx: 120, ry: 90, rotate: 11 },
    ],
  },
  {
    id: "da-andrea",
    region: "pasta and wine",
    copy: "One less thing left imagined.",
    shapes: [
      { cx: 900, cy: 1310, rx: 330, ry: 245, rotate: 3 },
      { cx: 1160, cy: 1090, rx: 125, ry: 265, rotate: -3 },
    ],
  },
  {
    id: "nyfw",
    region: "central eyes",
    copy: "New York, developing.",
    shapes: [
      { cx: 685, cy: 650, rx: 245, ry: 130, rotate: 1 },
      { cx: 690, cy: 610, rx: 180, ry: 95, rotate: -4 },
    ],
  },
];

export const fieldNoteIds = fieldNoteReveals.map((reveal) => reveal.id);

export function fieldNoteFor(id: string) {
  return fieldNoteReveals.find((reveal) => reveal.id === id);
}
