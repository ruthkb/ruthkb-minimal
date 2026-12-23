"""Cache-busting: every local .css/.js link (and the tab icon) in the HTML gets ?v=<first 8 hex of its md5>.

Browsers (and GitHub Pages, max-age 600) keep old copies of assets; with the version in the URL a
changed file is fetched again at once, an unchanged one stays cached. Idempotent; run from the site
root as the last step, after `python tools/i18n.py`.
"""
import hashlib
import os
import re

ROOT = os.path.abspath(".")
BASE = "/ruthkb-minimal/"
REF = re.compile(r'((?:src|href)=")([^"#?]+(?:\.css|\.js|favicon\.svg))(?:\?v=[0-9a-f]+)?(")')


def digest(path, cache={}):
    if path not in cache:
        with open(path, "rb") as f:
            cache[path] = hashlib.md5(f.read()).hexdigest()[:8]
    return cache[path]


def one(fp):
    html = open(fp, encoding="utf-8").read()
    base = os.path.dirname(os.path.abspath(fp))

    def sub(m):
        url = m.group(2)
        if re.match(r"^[a-z]+:|^//", url):
            return m.group(0)
        if url.startswith(BASE):  # 404.html: the published site lives in /ruthkb-minimal/
            path = os.path.join(ROOT, url[len(BASE):])
        elif url.startswith("/"):
            path = os.path.join(ROOT, url.lstrip("/"))
        else:
            path = os.path.join(base, url)
        if not os.path.exists(path):
            return m.group(0)
        return f"{m.group(1)}{url}?v={digest(os.path.normpath(path))}{m.group(3)}"

    new = REF.sub(sub, html)
    if new != html:
        open(fp, "w", encoding="utf-8", newline="\n").write(new)
        print("bust", os.path.relpath(fp))


if __name__ == "__main__":
    for d, dirs, files in os.walk("."):
        dirs[:] = [x for x in dirs if not x.startswith(".") and x not in ("node_modules", "tools")]
        for f in files:
            # the atlas is a built app: its file names already carry a hash, and its parts import the
            # main file by that exact name, so a "?v=" would load it twice
            if f.endswith(".html") and os.path.basename(d) != "atlas":
                one(os.path.join(d, f))
