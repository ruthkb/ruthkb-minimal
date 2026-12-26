"""Writes the section "how much of the world painting shows" into the two art pages.

Numbers: ../art-movement-recognition/data/atlas/time/abstraction.json (scripts/atlas/time/abstraction.py).
Pictures: three public domain works by Kandinsky, from the same project's folder.

    ../art-movement-recognition/.venv/Scripts/python.exe tools/art_things.py
"""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ART = ROOT.parent / "art-movement-recognition"
R = json.loads((ART / "data/atlas/time/abstraction.json").read_text(encoding="utf8"))
WORKS = {"things": ("base", "c3fd28df3825b"), "partly": ("open", "c940643270c75"), "nothing": ("open", "cede22b8de3ff")}
MARKS = (1874, 1914, 1945, 1989)
D = [d for d in R["decades"] if d["from"] <= 2000]
SPAN = D[-1]["from"] + 10 - D[0]["from"]

dec = {d["from"]: d for d in D}
none = lambda y: dec[y]["nothing"]  # noqa: E731
seen = lambda y: 1 - dec[y]["at most partly"][0]  # noqa: E731
pc = lambda v: f"{100 * v:.0f}"  # noqa: E731
per = {p["from"]: p for p in R["periods"]}
right = [R["test"][k]["right"] for k in ("nothing", "at most partly")]
genre = R["checks"]["genre in the source"]

EN = dict(
    page="research/art-movement-recognition/index.html", up="../../", yr="Figurative and abstract", h="When painting stopped obeying reality",
    lead=f"Until 1900, people, places and objects are recognised at once in almost every painting here. In the 1950s, in {pc(seen(1950))}% of them.",
    kinds=(("things", "Depicts reality", "Things are seen at once.", "Akhtyrka. Nina and Tatiana on the Veranda, 1917"),
           ("partly", "Depicts it in part", "Things are broken up, or only hinted at.", "Improvisation No. 30 (Cannons), 1913"),
           ("nothing", "Nothing recognisable", "Lines, shapes and colours, or lettering alone.", "Colored Sticks, 1928")),
    one="All three are by Wassily Kandinsky. The one that depicts reality is not the oldest: a painter can move between the three.",
    chart="Share of paintings by decade, every artist with the same weight",
    say="{y}s: {t}% depict reality, {p}% depict it in part, {n}% show nothing recognisable (between {lo}% and {hi}%). {w} works by {a} artists.",
    marks=("Impressionists", "First World War", "End of the Second", "Berlin Wall"), dot=",",
    facts=(("The largest change comes after the Second World War.", f"Between the 1940s and the 1950s, works that depict reality go from {pc(seen(1940))}% to {pc(seen(1950))}%. Around 1914 the change has begun, but it is smaller."),
           ("Reality comes back.", f"In the 2000s, paintings begin to depict reality more often again, from {pc(seen(1990))}% to {pc(seen(2000))}%, and those with nothing recognisable fall from {pc(none(1990)[0])}% to {pc(none(2000)[0])}%.")),
    how=f"How it was measured: Opus 5.6 sorted {R['sample']} works by eye, without seeing date or movement. A classifier learned from them and read all {R['works']:,} dated paintings. On artists it had not seen, from 1900 on, it agrees with that sorting in {100 * right[0]:.0f}% of the works for “nothing recognisable” and {100 * right[1]:.0f}% for “depicts reality”. The thin lines are 95% intervals. WikiArt’s own label “abstract”, given by other people, draws a similar curve: {pc(genre['1925'])}% in 1925–1949, {pc(genre['1950'])}%, {pc(genre['1975'])}% and {pc(genre['2000'])}% in 2000–2013.")
PT = dict(
    page="pt/research/art-movement-recognition/index.html", up="../../../", yr="Figurativo e abstrato", h="Quando a pintura deixou de obedecer à realidade",
    lead=f"Até 1900, pessoas, lugares e objetos são reconhecidos na hora em quase todas as pinturas daqui. Nos anos 1950, em {pc(seen(1950))}% delas.",
    kinds=(("things", "Retrata a realidade", "As coisas são vistas na hora.", "Akhtyrka. Nina e Tatiana na varanda, 1917"),
           ("partly", "Retrata em parte", "As coisas estão em pedaços, ou só sugeridas.", "Improvisação n.º 30 (Canhões), 1913"),
           ("nothing", "Nada reconhecível", "Linhas, formas e cores, ou só letras.", "Bastões coloridos, 1928")),
    one="As três são de Wassily Kandinsky. A que retrata a realidade não é a mais antiga: um pintor pode ir e voltar entre as três.",
    chart="Parte das pinturas por década, com o mesmo peso para cada artista",
    say="Anos {y}: {t}% retratam a realidade, {p}% retratam em parte, {n}% não têm nada reconhecível (entre {lo}% e {hi}%). {w} obras de {a} artistas.",
    marks=("Impressionistas", "Primeira Guerra", "Fim da Segunda", "Muro de Berlim"), dot=".",
    facts=(("A maior mudança vem depois da Segunda Guerra.", f"Entre os anos 1940 e 1950, as obras que retratam a realidade vão de {pc(seen(1940))}% para {pc(seen(1950))}%. Em torno de 1914 a mudança já começou, mas é menor."),
           ("A retomada da realidade.", f"Nos anos 2000, as pinturas voltam a retratar mais a realidade, de {pc(seen(1990))}% para {pc(seen(2000))}%, e as que não têm nada reconhecível caem de {pc(none(1990)[0])}% para {pc(none(2000)[0])}%.")),
    how=f"Como foi medido: o Opus 5.6 separou {R['sample']} obras a olho, sem ver data nem movimento. Um classificador aprendeu com elas e leu todas as {R['works']:,} pinturas com data. Em artistas que ele não tinha visto, de 1900 em diante, concorda com essa separação em {100 * right[0]:.0f}% das obras para “nada reconhecível” e em {100 * right[1]:.0f}% para “retrata a realidade”. As linhas finas são intervalos de 95%. A etiqueta “abstrato” do próprio WikiArt, dada por outras pessoas, desenha uma curva parecida: {pc(genre['1925'])}% em 1925–1949, {pc(genre['1950'])}%, {pc(genre['1975'])}% e {pc(genre['2000'])}% em 2000–2013.")


def pictures():
    from PIL import Image
    out = {}
    for k, (src, i) in WORKS.items():
        im = Image.open(ART / ("data/images" if src == "base" else "data/atlas/images") / f"{i}.jpg").convert("RGB")
        im.thumbnail((440, 440))
        im.save(ROOT / f"assets/img/art/things-{k}.webp", quality=82)
        out[k] = im.size
    return out


def section(x, size):
    bars = ""
    for d in D:
        n, p = d["nothing"], d["at most partly"]
        text = x["say"].format(y=d["from"], t=pc(1 - p[0]), p=100 - round(100 * (1 - p[0])) - round(100 * n[0]), n=pc(n[0]), lo=pc(n[1]), hi=pc(n[2]), w=f"{d['works']:,}".replace(",", x["dot"]), a=d["artists"])
        v = ";".join(f"--{k}:{100 * q:.1f}" for k, q in zip(("n", "n0", "n1", "m", "m0", "m1"), (*n, *p)))
        bars += f'\n          <li tabindex="0" style="{v}"><i></i><b>{d["from"]}</b><span>{text}</span></li>'
    marks = "".join(f'<li style="--at:{100 * (y - D[0]["from"]) / SPAN:.2f}"><b>{y}</b> <span>{t}</span></li>' for y, t in zip(MARKS, x["marks"]))
    figs = "".join(f'''
      <figure class="{k}"><img src="{x["up"]}assets/img/art/things-{k}.webp" width="{size[k][0]}" height="{size[k][1]}" alt="{cap}" loading="lazy"><figcaption><b>{name}</b> {what} <em>{cap}</em></figcaption></figure>''' for k, name, what, cap in x["kinds"])
    facts = "".join(f"\n      <li><b>{a}</b> {b}</li>" for a, b in x["facts"])
    how = x["how"] if x["dot"] == "," else re.sub(r"(\d),(\d{3})\b", r"\1.\2", x["how"])
    return f'''<!-- things -->
<section class="block" id="things" aria-labelledby="things-title">
  <div class="wrap">
    <div class="how-head">
      <h2 id="things-title"><span class="yr now">{x["yr"]}</span>{x["h"]}</h2>
      <p>{x["lead"]}</p>
    </div>
    <div class="kinds">{figs}
    </div>
    <p class="note kinds-note">{x["one"]}</p>
    <div class="decades" data-decades>
      <h3>{x["chart"]}</h3>
      <p class="decades-say" aria-hidden="true">{x["say"] and bars.split("<span>")[11].split("</span>")[0]}</p>
      <div class="decades-plot">
        <ul class="decades-marks">{marks}</ul>
        <ol class="decades-bars">{bars}
        </ol>
      </div>
    </div>
    <ul class="things-facts">{facts}
    </ul>
    <p class="note">{how}</p>
  </div>
</section>
<!-- /things -->

'''


def main():
    size = pictures()
    for x in (EN, PT):
        f = ROOT / x["page"]
        s = re.sub(r"<!-- things -->.*?<!-- /things -->\n\n", "", f.read_text(encoding="utf8"), flags=re.S)
        assert s.count('<section class="block" id="atlas"') == 1
        s = s.replace('<section class="block" id="atlas"', section(x, size) + '<section class="block" id="atlas"')
        f.write_text(s, encoding="utf8", newline="\n")


if __name__ == "__main__":
    main()
