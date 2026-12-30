/* One picture per level, and nothing about a level's picture lives in the markup.
   A card reads its image path from here; drop the file at that path and the card
   picks it up, no other edit. If a file is missing the card paints its navy ground
   and the scrim, so it is never a grey box and never a broken image.

   What the files need to be, and why:
   - the file is loaded as a real <img> inside the card, so the path resolves against
     the page (/de/, /de/learn/, /de/exam/ are all one directory deep, so
     'assets/img/level/x.webp' finds it from each). It is decorative (alt="") because
     the card itself is a link with an aria-label, and an empty alt means a missing
     file paints nothing at all instead of a broken-image icon.
   - 800x500 px WebP, quality ~70, under 45 KB. The card is ~360x190 CSS px at 390,
     so 800x500 covers it at 2x; the treatment blurs the field, so more pixels buy
     nothing and cost the visitor.
   - no text in the image: the card puts the level code, its name and the counts on
     top, and text under text is unreadable at any scrim.
   - one centred subject with generous margin: the field is scaled and blurred past
     the card edges, so anything near the edge turns into smear.
   - navy ground (#0A1730) with one warm gold light (#C99B2E), so the card and the
     site share one palette and the scrim does not have to fight a bright photo. */
export const LEVEL_ART = {
  a1: {src:'../assets/img/level/a1.webp'},
  a2: {src:'../assets/img/level/a2.webp'},
  b1: {src:'../assets/img/level/b1.webp'},
  b2: {src:'../assets/img/level/b2.webp'},
  c1: {src:'../assets/img/level/c1.webp'}
};

/* keyed by level name (A1, A2, B1, B2, C1): de names its levels a1..c1, en uses en-a1,
   fr fr-a1, and the same five pictures serve all three sites */
export const levelArt = name => LEVEL_ART[String(name || '').trim().toLowerCase()] || null;
