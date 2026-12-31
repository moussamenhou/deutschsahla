# Licences — DeutschSahla stories & films

## Story, narration text, translation, vocabulary

All four stories — "Der Schlüssel im Mantel", "Der letzte Zug", "Das Paket für Frau Weber",
"Der Hund vor der Bäckerei" — were written for DeutschSahla for this pack. They are original:
no plot, character, sentence or translation is taken from a book, a film, a course or a
website. The Arabic translation and the vocabulary entries were written for DeutschSahla too.

## Illustrations

Every still in the films and every cover was generated for DeutschSahla with an image model from
prompts written for this pack (scene, framing, palette). No stock photo, no scraped image, no
third-party artwork, no watermark. They carry no attribution obligation and no restriction on
commercial use by DeutschSahla.

## Narration

Speech synthesis of DeutschSahla's own German text with the Microsoft neural voice
`de-DE-KatjaNeural`, rate −8 %, mono 24 kHz — the same voice, rate and settings as the audio
already in `assets/audio/v/` (see `build/audio.py` in the repo). Nothing is sampled from a
recording.

## Music

The quiet bed under each film is synthesised for this pack (three-note pads, slow attack, low
in the mix). It is DeutschSahla's own, with no sample library and no third-party track.

## Fonts

The burned-in Arabic subtitles, titles and covers use **Cairo**, taken from the site's own
`assets/fonts/cairo-*.woff2` (SIL Open Font License 1.1, already shipped with the site). No new
font is added by this pack.

## Runtime

Films are H.264/AAC in MP4, encoded with ffmpeg. No third-party player is bundled; the page
uses the browser's own `<video>` element.
