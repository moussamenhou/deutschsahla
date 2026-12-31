/* DeutschSahla — word matching for the film subtitles.
   One job: given a tapped surface form from a German subtitle line, find the
   dictionary entry it belongs to, or say plainly that there is none.

   Sources are the site's own content, never a new word list:
     - data/vocab.json  (the 994 headwords the cards review uses)
     - the film's own vocabulary rows in data/stories.json
   Nothing here writes a meaning. It only maps a form ("Mantel", "Mänteln",
   "kaufte", "gegangen") onto an entry that already exists.
*/
import {norm} from './core.js';

const ART = /^(der|die|das)\s+/i;
export const bare = de => String(de || '').replace(ART, '').trim();
export const article = de => { const m = ART.exec(String(de || '')); return m ? m[1].toLowerCase() : ''; };

/* Inflection suffixes, longest first. Stripping one of these from a token and
   landing on a headword is a weak but real signal; the confidence score keeps
   the longest strip (the smallest guess) on top. */
const SUF = ['innen', 'ungen', 'heiten', 'keiten', 'nissen', 'schaften',
  'test', 'ten', 'tet', 'est', 'et', 'en', 'er', 'em', 'es', 'e', 'n', 's', 't', 'te'];
const unumlaut = w => w.replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u');

/* Strong and irregular verbs: the forms the suffix rules cannot reach because
   the stem itself changes. Each maps a surface form to an infinitive; the
   infinitive must exist in the index or the mapping is simply ignored. */
const STRONG = {
  ging: 'gehen', gehst: 'gehen', geht: 'gehen', gegangen: 'gehen',
  sah: 'sehen', siehst: 'sehen', sieht: 'sehen', gesehen: 'sehen',
  fuhr: 'fahren', fährst: 'fahren', fährt: 'fahren', gefahren: 'fahren',
  hieß: 'heißen', heißt: 'heißen', geheißen: 'heißen',
  lag: 'liegen', liegt: 'liegen', gelegen: 'liegen',
  saß: 'sitzen', sitzt: 'sitzen', gesessen: 'sitzen',
  kam: 'kommen', kommt: 'kommen', kommst: 'kommen', kamen: 'kommen', gekommen: 'kommen',
  fand: 'finden', findet: 'finden', findest: 'finden', fanden: 'finden', gefunden: 'finden',
  gab: 'geben', gibt: 'geben', gibst: 'geben', gaben: 'geben', gegeben: 'geben',
  nahm: 'nehmen', nimmt: 'nehmen', nimmst: 'nehmen', nahmen: 'nehmen', genommen: 'nehmen',
  rief: 'rufen', ruft: 'rufen', rufst: 'rufen', gerufen: 'rufen',
  hielt: 'halten', hält: 'halten', hältst: 'halten', hielten: 'halten', gehalten: 'halten',
  stand: 'stehen', steht: 'stehen', stehst: 'stehen', standen: 'stehen', gestanden: 'stehen',
  trug: 'tragen', trägt: 'tragen', trägst: 'tragen', getragen: 'tragen',
  lief: 'laufen', läuft: 'laufen', läufst: 'laufen', gelaufen: 'laufen',
  fiel: 'fallen', fällt: 'fallen', fällst: 'fallen', fielen: 'fallen', gefallen: 'fallen',
  fing: 'fangen', fängt: 'fangen', fingen: 'fangen', gefangen: 'fangen',
  wusste: 'wissen', weiß: 'wissen', weißt: 'wissen', wussten: 'wissen', gewusst: 'wissen',
  bekam: 'bekommen', bekommt: 'bekommen', bekamen: 'bekommen', bekommen: 'bekommen',
  blieb: 'bleiben', bleibt: 'bleiben', bliebst: 'bleiben', geblieben: 'bleiben',
  roch: 'riechen', riecht: 'riechen', gerochen: 'riechen',
  schloss: 'schließen', schließt: 'schließen', geschlossen: 'schließen',
  schnitt: 'schneiden', schneidet: 'schneiden', geschnitten: 'schneiden',
  brachte: 'bringen', bringt: 'bringen', bringst: 'bringen', gebracht: 'bringen',
  begann: 'beginnen', beginnt: 'beginnen', beginnst: 'beginnen', begonnen: 'beginnen',
  aß: 'essen', isst: 'essen', esst: 'essen', aßen: 'essen', gegessen: 'essen',
  trank: 'trinken', trinkt: 'trinken', tranken: 'trinken', getrunken: 'trinken',
  sprach: 'sprechen', spricht: 'sprechen', sprichst: 'sprechen', gesprochen: 'sprechen',
  half: 'helfen', hilft: 'helfen', hilfst: 'helfen', geholfen: 'helfen',
  schrieb: 'schreiben', schreibt: 'schreiben', schriebst: 'schreiben', geschrieben: 'schreiben',
  las: 'lesen', liest: 'lesen', lest: 'lesen', gelesen: 'lesen',
  galt: 'gelten', gilt: 'gelten', gegolten: 'gelten',
  empfahl: 'empfehlen', empfiehlt: 'empfehlen', empfohlen: 'empfehlen',
  verlor: 'verlieren', verliert: 'verlieren', verlierst: 'verlieren', verloren: 'verlieren',
  gewann: 'gewinnen', gewinnt: 'gewinnen', gewonnen: 'gewinnen',
  vergaß: 'vergessen', vergisst: 'vergessen', vergessen: 'vergessen',
  lud: 'laden', lädt: 'laden', geladen: 'laden',
  hob: 'heben', hebt: 'heben', gehoben: 'heben',
  wuchs: 'wachsen', wächst: 'wachsen', gewachsen: 'wachsen',
  flog: 'fliegen', fliegt: 'fliegen', geflogen: 'fliegen',
  zog: 'ziehen', zieht: 'ziehen', gezogen: 'ziehen',
  traf: 'treffen', trifft: 'treffen', getroffen: 'treffen',
  schlief: 'schlafen', schläft: 'schlafen', geschlafen: 'schlafen',
  ließ: 'lassen', lässt: 'lassen', gelassen: 'lassen',
  stieg: 'steigen', steigt: 'steigen', gestiegen: 'steigen',
  schien: 'scheinen', scheint: 'scheinen', geschienen: 'scheinen',
  wurde: 'werden', wird: 'werden', wirst: 'werden', wurden: 'werden', geworden: 'werden',
  würde: 'werden', würden: 'werden', würdest: 'werden',
  war: 'sein', waren: 'sein', warst: 'sein', wart: 'sein',
  ist: 'sein', sind: 'sein', bist: 'sein', seid: 'sein', bin: 'sein',
  wäre: 'sein', wären: 'sein', wärst: 'sein',
  hat: 'haben', habt: 'haben',
  tut: 'tun', tust: 'tun', getan: 'tun',
  fror: 'frieren', froren: 'frieren', gefroren: 'frieren',
  hing: 'hängen', hingen: 'hängen', gehangen: 'hängen',
  starb: 'sterben', starben: 'sterben', gestorben: 'sterben',
  rannte: 'rennen', rannten: 'rennen',
  brannte: 'brennen', brannten: 'brennen',
  schaut: 'schauen', schaute: 'schauen', schauten: 'schauen', geschaut: 'schauen',
  hatte: 'haben', hast: 'haben', hatte: 'haben', hattest: 'haben', hatten: 'haben', gehabt: 'haben',
  konnte: 'können', kann: 'können', kannst: 'können', könnt: 'können', gekonnt: 'können',
  musste: 'müssen', muss: 'müssen', musst: 'müssen', müsst: 'müssen', gemusst: 'müssen',
  durfte: 'dürfen', darf: 'dürfen', darfst: 'dürfen', gedurft: 'dürfen',
  wollte: 'wollen', will: 'wollen', willst: 'wollen', gewollt: 'wollen',
  sollte: 'sollen', soll: 'sollen', sollst: 'sollen', gesollt: 'sollen',
  mochte: 'mögen', mag: 'mögen', magst: 'mögen', gemocht: 'mögen',
  dachte: 'denken', denkt: 'denken', gedacht: 'denken',
  verstand: 'verstehen', versteht: 'verstehen', verstanden: 'verstehen',
  anfing: 'anfangen', aufstand: 'aufstehen', aufgestanden: 'aufstehen',
  einlud: 'einladen', eingeladen: 'einladen',
  wegging: 'weggehen', weggegangen: 'weggehen',
  vorbei: '', zurückkam: 'zurückkommen', zurückgekommen: 'zurückkommen'
};

/* Past-tense plurals ("ging" -> "gingen") follow from the same stem, so they
   are derived instead of listed twice. */
for (const [form, inf] of Object.entries(STRONG)) {
  if (!inf || form.endsWith('en')) continue;
  if (/[bdghklmnprsfz]$|e$/.test(form)) STRONG[form + 'en'] = inf;
}

/* Separable prefixes, longest first. Only used to re-attach a prefix whose
   base verb is in the index. */
const PREF = ['zurück', 'zusammen', 'gegenüber', 'vorbei', 'weiter', 'herein', 'hinaus',
  'hinunter', 'hinüber', 'entlang', 'zurecht', 'davon', 'dazu', 'daran', 'darin',
  'auf', 'aus', 'ein', 'mit', 'nach', 'weg', 'her', 'hin', 'los', 'vor', 'zu', 'ab',
  'an', 'bei', 'fest', 'frei', 'um', 'durch', 'über', 'unter', 'wieder', 'zurück'];

/* Forms whose nearest headword is a different word. Every pair here was read
   by hand against the dictionary: a blocked form says "not in the dictionary"
   instead of showing a meaning that belongs to another word. Add to this list
   rather than loosening a rule. */
const AMBIG = {
  seite: ['seit'], wien: ['wie'], bist: ['bis'], den: ['denn'], neun: ['neu'],
  war: ['ware'], wäre: ['ware'], wartet: ['ware'], wartete: ['ware'],
  stellt: ['stelle'], nichts: ['nicht'],
  seine: ['sein'], seinem: ['sein'], seinen: ['sein'], seiner: ['sein'], seines: ['sein'],
  ihre: ['ihr'], ihrem: ['ihr'], ihren: ['ihr'], ihrer: ['ihr']
};
const blocked = (tok, e) => !!e && !!(AMBIG[tok] && AMBIG[tok].includes(norm(bare(e.de))));

const capOf = (e) => /^[A-ZÄÖÜ]/.test(bare(e.de));

export function buildIndex(words, extra = []){
  const byKey = new Map();     // bare headword -> entry
  const byPlural = new Map();  // plural bare -> entry
  const byPhrase = new Map();  // multiword bare -> entry
  const alt = new Map();       // key -> the other entry that shares it, when the two spellings differ in case
  const all = [...(words || []), ...(extra || [])];

  /* plurals, phrases and the reflexive form of a verb ("sich entschuldigen" is
     reachable from "entschuldigt"). Runs for every entry, multiword ones included. */
  const reflexive = [];
  const side = (e) => {
    const b = norm(bare(e.de));
    if (!b) return;
    if (b.includes(' ')) { if (!byPhrase.has(b)) byPhrase.set(b, e); return; }
    if (e.pl) {
      const p = norm(bare(e.pl));
      if (p && !p.includes(' ') && !byPlural.has(p)) byPlural.set(p, e);
    }
    if (/^sich\s+/i.test(e.de)) {
      const v = norm(e.de.replace(/^sich\s+/i, ''));
      if (v && !v.includes(' ')) reflexive.push([v, e]);
    }
  };

  /* two passes: an entry whose own spelling is the key ("morgen", "schreiben")
     must beat one that only matches once the article is stripped ("der Morgen",
     "das Schreiben"), whatever order the deck happens to be in. The entry that
     loses is kept as the alternative for the other capitalisation, because German
     capitalises its nouns: "Morgen" is the noun, "morgen" the adverb. */
  const exact = [], stripped = [], seen = new Map();
  for (const e of all) {
    const b = norm(bare(e.de));
    if (!b) continue;
    side(e);
    if (b.includes(' ')) continue;
    const list = seen.get(b) || (seen.set(b, []), seen.get(b));
    if (!list.includes(e)) list.push(e);
    (norm(e.de) === b ? exact : stripped).push([b, e]);
  }
  for (const [b, e] of exact) if (!byKey.has(b)) byKey.set(b, e);
  for (const [b, e] of stripped) if (!byKey.has(b)) byKey.set(b, e);
  /* "sich entschuldigen" answers "entschuldigt", but never in front of a real headword */
  for (const [v, e] of reflexive) if (!byKey.has(v)) byKey.set(v, e);
  for (const [b, list] of seen) {
    const first = byKey.get(b);
    const other = list.find(x => x !== first && capOf(x) !== capOf(first));
    if (other) alt.set(b, other);
  }
  return {byKey, byPlural, byPhrase, alt, size: byKey.size};
}

/* Candidate headwords for one surface form, most confident first. */
function candidates(tok){
  const out = [], seen = new Set();
  const add = (w, s) => { if (w && w.length >= 3 && !seen.has(w)) { seen.add(w); out.push({w, s}); } };
  add(tok, 100);
  for (const suf of SUF) {
    if (tok.length - suf.length >= 3 && tok.endsWith(suf)) {
      const base = tok.slice(0, -suf.length);
      add(base, 92 - suf.length);
      add(unumlaut(base), 88 - suf.length);
    }
  }
  if (tok.length >= 5) add(unumlaut(tok), 84);
  if (tok.startsWith('ge') && tok.length > 5) {
    const r = tok.slice(2);
    add(r, 70);
    add(r.replace(/t$/, ''), 74);
    add(r.replace(/en$/, ''), 74);
    add(unumlaut(r.replace(/t$/, '')), 68);
  }
  /* grow a stripped stem back into an infinitive ("sag" -> "sagen"); the pairs
     where that lands on a different word are named in AMBIG below */
  const base = out.filter(o => o.w !== tok && o.w.length >= 3 && /[bdghklmnprsfz]$|e$/.test(o.w)).map(o => o.w);
  for (const b of base) { add(b + 'en', 60); add(b + 'e', 58); add(b + 'n', 56); add(b + 't', 54); }
  return out.sort((a, b) => b.s - a.s);
}

function hit(ix, w, how, score, up){
  if (ix.byKey.has(w)) {
    let e = ix.byKey.get(w);
    const o = ix.alt && ix.alt.get(w);
    if (o && up !== undefined && capOf(o) === up && capOf(e) !== up) e = o;
    /* "arbeitet" strips to "arbeit", which is only the bare key of "die Arbeit";
       that guess must lose to the real infinitive "arbeiten" (score 60), and a
       form entry (pos 'form') only answers its own spelling */
    const guess = how !== 'exact' && (norm(e.de) !== w || e.pos === 'form');
    return {e, how, via: w, score: guess ? Math.min(score, 40) : score};
  }
  if (ix.byPlural.has(w)) return {e: ix.byPlural.get(w), how: how === 'exact' ? 'plural' : how, via: w, score: score - 2};
  return null;
}

/* lookup(ix, token, prevToken, nextToken)
   prev/next are the neighbouring surface forms, so a two-word entry such as
   "halb fertig" is reachable from either half. */
export function lookup(ix, token, prev, next){
  const raw = String(token || '').trim();
  const up = /^[A-ZÄÖÜ]/.test(raw);
  const t = norm(raw);
  if (!t) return null;
  if (next) { const p = t + ' ' + norm(next); if (ix.byPhrase.has(p)) return {e: ix.byPhrase.get(p), how: 'phrase', score: 100}; }
  if (prev) { const p = norm(prev) + ' ' + t; if (ix.byPhrase.has(p)) return {e: ix.byPhrase.get(p), how: 'phrase', score: 99}; }
  const exact = hit(ix, t, 'exact', 100, up);
  /* "würde" is a form of werden, but "Würde" is the noun: only a lowercase tap
     takes the strong form when the exact entry is a different capitalisation */
  const strongForm = !!STRONG[t] && !!exact && norm(exact.e.de) !== t && capOf(exact.e) !== up;
  if (exact && !strongForm) return exact;
  if (STRONG[t]) {
    const h = hit(ix, STRONG[t], 'strong', 90, up);
    if (h && !blocked(t, h.e)) return h;
  }
  if (exact) return exact;
  /* separable verb: aufgestanden, eingeladen, wegging */
  for (const p of PREF) {
    if (t.length - p.length >= 3 && t.startsWith(p)) {
      const rest = t.slice(p.length);
      const base = STRONG[rest] || rest;
      const h = hit(ix, p + base, 'separable', 86, up) || (STRONG[rest] ? hit(ix, p + STRONG[rest], 'separable', 86, up) : null);
      if (h && !blocked(t, h.e)) return h;
    }
  }
  let best = null;
  for (const c of candidates(t)) {
    const h = hit(ix, c.w, c.w === t ? 'exact' : 'stem', c.s, up);
    if (h && !blocked(t, h.e) && (!best || h.score > best.score)) best = h;
  }
  return best;
}
