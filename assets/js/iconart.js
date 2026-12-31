/* One picture per destination, keyed by the route it opens, not by the icon glyph:
   the same glyph is reused for several entries (#/read, #/stories and #/sources all
   draw the book), so a picture keyed by glyph would put the wrong drawing on two of
   them. The route is unique, so this cannot drift.

   Files are 112x112 WebP (2x a 56px display), 842-1988 bytes each, drawn in the site's
   own palette: navy #0A1730 ground, one gold #C99B2E light from the upper right, warm
   off-white #F7F4EC line work, no text, no faces, one centred object.
   They sit next to a label that already names the thing, so the alt text is short and
   repeats the label rather than describing the drawing. */
export const ICON_ART = {
  '#/listen':    {src:'../assets/img/icons/hoeren.webp',    alt:'صورة قسم السمع'},
  '#/read':      {src:'../assets/img/icons/lesen.webp',     alt:'صورة قسم القراءة'},
  '#/write':     {src:'../assets/img/icons/schreiben.webp', alt:'صورة قسم الكتابة'},
  '#/speak':     {src:'../assets/img/icons/sprechen.webp',  alt:'صورة قسم النطق'},
  '#/dict':      {src:'../assets/img/icons/dict.webp',      alt:'صورة القاموس'},
  '#/stories':   {src:'../assets/img/icons/stories.webp',   alt:'صورة القصص'},
  '#/play':      {src:'../assets/img/icons/games.webp',     alt:'صورة الألعاب'},
  '#/placement': {src:'../assets/img/icons/placement.webp', alt:'صورة اختبار المستوى'},
  '#/download':  {src:'../assets/img/icons/download.webp',  alt:'صورة تثبيت التطبيق'},
  '#/plan':      {src:'../assets/img/icons/plan.webp',      alt:'صورة خطة الدراسة'}
};

export const iconArt = href => ICON_ART[String(href || '')] || null;

/* the <img> for a tile: lazy, async, fixed box so nothing shifts while it loads */
export const iconImg = (href, cls = 'ic-art') => {
  const a = iconArt(href);
  if (!a) return '';
  return `<img class="${cls}" src="${a.src}" alt="${a.alt}" width="56" height="56" loading="lazy" decoding="async">`;
};
