# ruthkb-minimal

A quieter, experimental version of [ruthkb.github.io](https://ruthkb.github.io), Ruth Keglevich's portfolio, published at [ruthkb.github.io/ruthkb-minimal](https://ruthkb.github.io/ruthkb-minimal/). Same content: open-source tools for SAP and AI agents, and UFMG research from 2013–2015, rebuilt and run next to today's methods. The pages are `noindex`; the main site stays the one search engines show.

What changes here: a black home whose two 2015 clips cross-fade; the Research and Work pages in a "fio condutor" layout (`assets/fio.css`, `assets/fio.js`, built by `tools/fio_pages.py`), where a pen circles the title and one line draws a sketch for each topic and ends by writing "RuthK"; grey project pages with long text folded behind "+" (`assets/min.css`, wired in by `tools/minimal.py`).

After changing pages run `python tools/fio_pages.py`, `python tools/minimal.py`, `python tools/i18n.py` and, last, `python tools/bust.py` (it versions the CSS and JS links so browsers fetch changed files).

`research/art-movement-recognition/atlas/` is the built Atlas, copied from [art-movement-recognition](https://github.com/ruthkb/art-movement-recognition) (`atlas/`, `npm run build`): change it there and copy `dist/` again, then run `python tools/art_galaxy.py` (the moving picture on the research page).

The rest is plain HTML, CSS and JavaScript, no build step. `DESIGN.md` documents the design system. `tools/` holds the scripts that made the images, videos and social cards.

## English and Portuguese

Every page exists twice: in English at its usual path, and in Brazilian Portuguese under `pt/` at the same path (`work/` and `pt/work/`). The translations are written by hand, with Brazilian number formats (`66,4%`, `16.894`). Images, videos, scripts and data exist once and both languages point to them.

After adding or changing a page, update its twin and run:

```
python tools/i18n.py
```

It points the `pt/` pages' links at the shared files, adds the hreflang alternates, `og:locale` and the EN/PT switch in the header, rewrites `sitemap.xml`, and fails if any relative link in either language is broken. New pages go in its `PAGES` list. `python tools/make_og.py --pt` renders the Portuguese social cards into `assets/og/pt/`.

The site never redirects by language. A reader whose browser prefers the other language sees a small "also in Portuguese / English" hint once; clicking it, closing it or using the EN/PT switch is remembered in `localStorage` (`lang`) and the hint does not return.

To view it locally:

```
python -m http.server 8765
```
