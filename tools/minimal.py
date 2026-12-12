"""ruthkb-minimal: wire the quieter layer into every page (idempotent; run from the site root).

  * assets/min.css after assets/site.css (small header, light heroes, "+" folds, the fio condutor)
  * assets/thread-data.js + assets/thread.js and <body class="threaded"> on the detail and index pages
  * assets/menu.js after assets/site.js (the lists under Research, Work and Contact)
  * the "About" nav item goes (its text now lives on the Work page)
  * one theme: no theme toggle, <html data-theme="light">, color-scheme light (the home paints itself black)

The home page (index.html, pt/index.html) has its own markup and is not touched here.
Run `python tools/i18n.py` afterwards.
"""
import os, re, sys
sys.path.insert(0, os.path.dirname(__file__))
from i18n import PAGES  # noqa: E402

SKIP = {"index.html"}
NO_THREAD = {"research/libras-action-recognition/live/index.html",
             "research/index.html"}   # the Research page uses the fio layout (tools/fio_research.py)


def one(fp, thread):
    html = open(fp, encoding="utf-8").read()
    new = html
    m = re.search(r'<link rel="stylesheet" href="([^"]*)site\.css">', new)
    if not m:
        return False
    up = m.group(1)
    if "min.css" not in new:
        new = new.replace(m.group(0), m.group(0) + f'\n<link rel="stylesheet" href="{up}min.css">', 1)
    if "menu.js" not in new and f'<script defer src="{up}site.js"></script>' in new:
        s = f'<script defer src="{up}site.js"></script>'
        new = new.replace(s, s + f'\n<script defer src="{up}menu.js"></script>', 1)
    if thread and "thread.js" not in new:
        s = f'<script defer src="{up}site.js"></script>'
        assert s in new, fp
        new = new.replace(s, s + f'\n<script defer src="{up}thread-data.js"></script>\n<script defer src="{up}thread.js"></script>', 1)
    if thread:
        new = re.sub(r"<body>", '<body class="threaded">', new, count=1)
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
                one(fp, path not in NO_THREAD)
    one("404.html", False)


if __name__ == "__main__":
    main()
