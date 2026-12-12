"""ruthkb-minimal: wire the quieter layer into every page (idempotent; run from the site root).

  * assets/min.css after assets/site.css (small header, light heroes, "+" folds, the fio condutor)
  * no hand line (thread.js) on any page for now: the Research and Work index pages use the fio
    layout (tools/fio_pages.py) and the project pages have no line
  * assets/menu.js after assets/site.js (the lists under Research, Work and Contact)
  * the "About" nav item goes (its text now lives on the Work page)
  * one theme: no theme toggle, <html data-theme="light">, color-scheme light (the home paints itself black)

The home page (index.html, pt/index.html) has its own markup and is not touched here.
Run `python tools/i18n.py` and then `python tools/bust.py` afterwards.
"""
import os, re, sys
sys.path.insert(0, os.path.dirname(__file__))
from i18n import PAGES  # noqa: E402

SKIP = {"index.html"}


def one(fp):
    html = open(fp, encoding="utf-8").read()
    new = html
    m = re.search(r'<link rel="stylesheet" href="([^"]*)site\.css(?:\?v=[0-9a-f]+)?">', new)
    if not m:
        return False
    up = m.group(1)
    if "min.css" not in new:
        new = new.replace(m.group(0), m.group(0) + f'\n<link rel="stylesheet" href="{up}min.css">', 1)
    if "menu.js" not in new and f'<script defer src="{up}site.js"></script>' in new:
        s = f'<script defer src="{up}site.js"></script>'
        new = new.replace(s, s + f'\n<script defer src="{up}menu.js"></script>', 1)
    new = re.sub(r'\n<script defer src="[^"]*thread-data\.js"></script>', "", new)
    new = re.sub(r'\n<script defer src="[^"]*thread\.js"></script>', "", new)
    new = new.replace('<body class="threaded">', "<body>")
    new = re.sub(r'\n\s*<li class="opt"><a href="[^"]*#about">[^<]*</a></li>', "", new)
    new = re.sub(r'\n?[ \t]*<button class="theme-toggle"[^>]*>.*?</button>', "", new, flags=re.S)
    new = new.replace('try{var t=localStorage.getItem("theme");if(t)document.documentElement.dataset.theme=t}catch(e){}', "")
    new = new.replace('<meta name="color-scheme" content="light dark">', '<meta name="color-scheme" content="light">')
    new = re.sub(r'<html lang="([^"]+)"(?![^>]*data-theme)', r'<html lang="\1" data-theme="light"', new, count=1)
    if new != html:
        open(fp, "w", encoding="utf-8", newline="\n").write(new)
        print("minimal", fp)
    return True


def main():
    for path in PAGES:
        if path in SKIP or "/colour/" in path:
            continue
        for fp in (path, "pt/" + path):
            if os.path.exists(fp):
                one(fp)
    one("404.html")


if __name__ == "__main__":
    main()
