"""English and Portuguese (pt-BR) pages: wiring and checks.

English pages live at their usual paths; each has a hand-translated twin under pt/ with the same path.
This script does the mechanical part, so the translations only have to carry the words:

  * in pt/ pages, relative links to files that only exist once (assets, scripts, models, data) are
    pointed back out of pt/; links to pages that have a twin stay inside pt/
  * both twins get hreflang alternates, og:locale and a language switch in the header
  * sitemap.xml is rewritten with both languages
  * every relative href/src in both languages must resolve to a file in the repo

Run from the site root:  python tools/i18n.py          (fix + check)
                         python tools/i18n.py --check  (check only; exits 1 on problems)
"""
import os, re, sys, posixpath

SITE = "https://ruthkb.github.io/"
PAGES = [
    "index.html",
    "research/index.html",
    "research/pet-action-recognition/index.html",
    "research/libras-action-recognition/index.html",
    "research/libras-action-recognition/live/index.html",
    "research/slashdot-zoo-signs/index.html",
    "research/art-movement-recognition/index.html",
    "research/art-movement-recognition/photo/index.html",
    "research/art-movement-recognition/colour/index.html",
    "research/art-movement-recognition/colour/compare.html",
    "research/art-movement-recognition/colour/streamgraph-2015/index.html",
    "work/index.html",
    "work/sap-cap-agent-harness/index.html",
    "work/mcp-sap-odata/index.html",
    "work/sap-ai-evals-starter/index.html",
    "work/sap-notes-api/index.html",
]
# pages listed in the sitemap (the colour pages are embeds and tools, reached from the art page)
SITEMAP = [p for p in PAGES if "/colour/" not in p]

ATTR = re.compile(r'''(\s(?:href|src|poster|data-src)=")([^"]*)(")''')
SRCSET = re.compile(r'''(\ssrcset=")([^"]*)(")''')


def url_of(path):
    return SITE + (path[:-len("index.html")] if path.endswith("index.html") else path)


def is_relative(u):
    return u and not re.match(r"^([a-z][a-z0-9+.-]*:|#|/|\?)", u, re.I) and not u.startswith("${")


def target(from_file, u):
    """repo path a relative URL points to, from a file at repo path from_file"""
    path = u.split("#")[0].split("?")[0]
    t = posixpath.normpath(posixpath.join(posixpath.dirname(from_file), path))
    if path.endswith("/") or path in ("", ".", "./") or os.path.isdir(t):
        t = posixpath.join(t, "index.html") if t != "." else "index.html"
    return t


def rel(from_file, to_path, keep):
    """relative URL from from_file to to_path, keeping the original's trailing-slash/index form and fragment"""
    r = posixpath.relpath(to_path, posixpath.dirname(from_file) or ".")
    frag = keep[len(keep.split("#")[0]):]
    orig = keep.split("#")[0]
    if r.endswith("index.html") and not orig.endswith("index.html"):
        r = r[:-len("index.html")] or "./"
        if r != "./" and not r.endswith("/"):
            r += "/"
    if r == "index.html" and orig in ("./", ""):
        r = "./"
    return r + frag


def fix_pt_links(pt_path, en_path, html):
    """point links in a pt/ page at the twin page if there is one, otherwise back at the single shared file"""
    def one(u):
        if not is_relative(u):
            return u
        here = target(pt_path, u)
        if os.path.exists(here):
            return u                       # already resolves (a pt page, or an already-fixed shared file)
        there = target(en_path, u)         # what the English page means by it
        twin = "pt/" + there
        if os.path.exists(twin) or there in PAGES:
            return rel(pt_path, twin, u)
        return rel(pt_path, there, u)
    html = ATTR.sub(lambda m: m.group(1) + one(m.group(2)) + m.group(3), html)
    html = SRCSET.sub(lambda m: m.group(1) + ", ".join(
        " ".join([one(part.strip().split(" ")[0])] + part.strip().split(" ")[1:]) for part in m.group(2).split(",")) + m.group(3), html)
    return html


def head_block(path, lang):
    en, pt = url_of(path), url_of("pt/" + path)
    loc, alt = ("en_US", "pt_BR") if lang == "en" else ("pt_BR", "en_US")
    return ("<!-- i18n -->\n"
            f'<link rel="alternate" hreflang="en" href="{en}">\n'
            f'<link rel="alternate" hreflang="pt-BR" href="{pt}">\n'
            f'<link rel="alternate" hreflang="x-default" href="{en}">\n'
            f'<meta property="og:locale" content="{loc}">\n'
            f'<meta property="og:locale:alternate" content="{alt}">\n'
            "<!-- /i18n -->")


def switch(path, lang, file_path):
    """the header link to the same page in the other language"""
    other = "pt/" + path if lang == "en" else path
    href = rel(file_path, other, "x/" if other.endswith("index.html") else other.rsplit("/", 1)[-1])
    if lang == "en":
        return f'<a class="lang-switch" href="{href}" hreflang="pt-BR" lang="pt-BR" aria-label="Ler em português">PT</a>'
    return f'<a class="lang-switch" href="{href}" hreflang="en" lang="en" aria-label="Read in English">EN</a>'


def wire(file_path, path, lang, html):
    block = head_block(path, lang)
    if "<!-- i18n -->" in html:
        html = re.sub(r"<!-- i18n -->.*?<!-- /i18n -->", block, html, flags=re.S)
    elif re.search(r'<link rel="canonical"[^>]*>', html):
        html = re.sub(r'(<link rel="canonical"[^>]*>)', lambda m: m.group(1) + "\n" + block, html, count=1)
    else:
        html = html.replace("</title>", "</title>\n" + block, 1)
    sw = switch(path, lang, file_path)
    if 'class="lang-switch"' in html:
        html = re.sub(r'<a class="lang-switch"[^>]*>[^<]*</a>', sw, html)
    elif '<button class="theme-toggle"' in html:
        html = html.replace('<button class="theme-toggle"', sw + '\n    <button class="theme-toggle"', 1)
    return html


def check(file_path, html):
    problems = []
    for m in list(ATTR.finditer(html)) + [None]:
        if m is None:
            break
        u = m.group(2)
        if is_relative(u) and not os.path.exists(target(file_path, u)):
            problems.append(f"{file_path}: {u} -> {target(file_path, u)} missing")
    for m in SRCSET.finditer(html):
        for part in m.group(2).split(","):
            u = part.strip().split(" ")[0]
            if is_relative(u) and not os.path.exists(target(file_path, u)):
                problems.append(f"{file_path}: srcset {u} missing")
    return problems


def sitemap():
    out = ['<?xml version="1.0" encoding="UTF-8"?>',
           '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">']
    for path in SITEMAP:
        for loc in (url_of(path), url_of("pt/" + path)):
            out.append(f"  <url><loc>{loc}</loc>"
                       f'<xhtml:link rel="alternate" hreflang="en" href="{url_of(path)}"/>'
                       f'<xhtml:link rel="alternate" hreflang="pt-BR" href="{url_of("pt/" + path)}"/></url>')
    out.append("</urlset>\n")
    return "\n".join(out)


def main():
    only_check = "--check" in sys.argv
    problems, missing = [], []
    for path in PAGES:
        for lang, fp in (("en", path), ("pt", "pt/" + path)):
            if not os.path.exists(fp):
                missing.append(fp)
                continue
            html = open(fp, encoding="utf-8").read()
            new = html
            if not only_check:
                if lang == "pt":
                    new = fix_pt_links(fp, path, new)
                new = wire(fp, path, lang, new)
                if new != html:
                    open(fp, "w", encoding="utf-8", newline="\n").write(new)
                    print("wired", fp)
            want = 'lang="en"' if lang == "en" else 'lang="pt-BR"'
            if want not in new.split("<head>")[0]:
                problems.append(f"{fp}: <html> should have {want}")
            if lang == "pt" and 'hreflang="en"' not in new:
                problems.append(f"{fp}: not wired")
            problems += check(fp, new)
    if not only_check and not missing:
        open("sitemap.xml", "w", encoding="utf-8", newline="\n").write(sitemap())
    for m in missing:
        print("no translation yet:", m)
    for p in problems:
        print("PROBLEM", p)
    return 1 if problems or (only_check and missing) else 0


if __name__ == "__main__":
    sys.exit(main())
