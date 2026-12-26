"""Writes the "which movement does this painting look like" page, in English and Portuguese.

The head, the header and the footer come from the art page; the model's data and the pictures come
from ../art-movement-recognition/data/atlas/photo/ (scripts/atlas/photo/build.py there).

    ../art-movement-recognition/.venv/Scripts/python.exe tools/art_photo.py
"""
import re
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT.parent / "art-movement-recognition/data"
PAGE, HERE = "research/art-movement-recognition/", "research/art-movement-recognition/photo/"
SAMPLES = {"musicians": "c12c38a7f0c3a", "olive": "c013474f077ef", "suprematism": "c098f419860cc"}  # learned from, like every work; not among the works shown

EN = dict(file="", up="../../../", me="", title="Which movement does this painting look like?", desc="Take a photo of a painting and see which of 29 art movements it resembles, and the nearest works in the public domain. It runs in your browser: the photo never leaves your device.",
    back="Measuring painting", sub="Take a photo of a painting, or choose one you have. A model that learned from 110,000 works shows the three movements it looks most like. <strong>The photo never leaves your device.</strong>",
    pick="Choose a photo", drop="or drag it here", sample="Or try one of these:", names=("The Musicians, Caravaggio", "Olive Orchard, Vincent van Gogh", "Dynamic Suprematism No. 38, Kazimir Malevich"),
    crop="Drag the corners to the edges of the painting, leaving the frame and the wall out.", go="Analyse", other="Another photo", view="The chosen photo", frame="The part of the photo to analyse",
    size="The first time, it downloads 75 MB: the model from Hugging Face and the program that runs it from jsDelivr. It then stays in this browser.",
    ask="What the result shows", askt="The three movements it looks most like, whether it depicts reality and the nearest works of each movement.",
    like="It looks most like", kind="Figurative or abstract:", expect="What to expect",
    facts=(("Three guesses, not one", "In tests with artists the model knows, the right movement was among the three in 91% of the works, and the first one in 72%. With artists it had never seen, 84% and 57%."),
           ("The crop matters", "In simulated phone photos of artists it knows, it was among the three in 87% of the cropped ones and in 74% of those with frame and wall. It has not been measured on real photos."),
           ("It always answers", "Even for a photo of a cat. And in movements with next to nothing in the public domain, such as Pop Art, the nearest works show only their name and their mean colour.")),
    note="Model: SigLIP 2 base (Google, Apache 2.0), in the 4-bit version by onnx-community, run by ONNX Runtime Web. In 150 works it did as well as the full model.")
PT = dict(file="pt/", up="../../../../", me="../../../../" + HERE, title="Com que movimento esta pintura se parece?", desc="Fotografe uma pintura e veja com quais dos 29 movimentos ela se parece, e as obras mais próximas em domínio público. Roda no seu navegador: a foto não sai do seu aparelho.",
    back="Medindo a pintura", sub="Fotografe uma pintura, ou escolha uma foto que você já tem. Um modelo que aprendeu com 110 mil obras mostra os três movimentos com que ela mais se parece. <strong>A foto não sai do seu aparelho.</strong>",
    pick="Escolher uma foto", drop="ou arraste para cá", sample="Ou experimente com uma destas:", names=("Os músicos, Caravaggio", "Olival, Vincent van Gogh", "Suprematismo dinâmico n.º 38, Kazimir Malevich"),
    crop="Arraste os cantos até as bordas da pintura, deixando a moldura e a parede de fora.", go="Analisar", other="Outra foto", view="A foto escolhida", frame="A parte da foto que será analisada",
    size="Na primeira vez, baixa 75 MB: o modelo, do Hugging Face, e o programa que o roda, do jsDelivr. Depois fica guardado neste navegador.",
    ask="O que o resultado mostra", askt="Os três movimentos com que ela mais se parece, se ela retrata a realidade e as obras mais próximas de cada movimento.",
    like="Parece mais com", kind="Figurativa ou abstrata:", expect="O que esperar",
    facts=(("Três palpites, não um", "Em testes com artistas que o modelo conhece, o movimento certo estava entre os três em 91% das obras, e era o primeiro em 72%. Com artistas que ele nunca viu, 84% e 57%."),
           ("O recorte faz diferença", "Em fotos de celular simuladas, de artistas que ele conhece, estava entre os três em 87% das recortadas e em 74% das que mostravam moldura e parede. Ainda não foi medido em fotos reais."),
           ("Ele sempre responde", "Até para a foto de um gato. E em movimentos com quase nada em domínio público, como a Pop Art, as obras próximas aparecem só com o nome e a cor média.")),
    note="Modelo: SigLIP 2 base (Google, Apache 2.0), na versão de 4 bits da onnx-community, rodado pelo ONNX Runtime Web. Em 150 obras, foi tão bem quanto o modelo completo.")
ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 18l-6-6 6-6"/></svg>'


def main_part(x):
    samples = "".join(f'<button type="button" data-sample aria-label="{n}" title="{n}"><img src="{x["me"]}sample/{k}.webp" width="400" height="400" alt=""></button>' for k, n in zip(SAMPLES, x["names"]))
    facts = "".join(f"\n      <li><b>{a}</b> {b}</li>" for a, b in x["facts"])
    return f'''<main id="main">
<section class="p-hero plate" aria-labelledby="title">
  <div class="wrap">
    <a class="crumb" href="../">{ARROW}{x["back"]}</a>
    <h1 id="title">{x["title"]}</h1>
    <p class="sub" data-whole>{x["sub"]}</p>
    <div class="try">
      <div id="stage" data-state="empty">
        <div class="pick">
          <label class="btn solid file">{x["pick"]}<input type="file" accept="image/*"></label>
          <p class="drop">{x["drop"]}</p>
          <p>{x["sample"]}</p>
          <div class="samples">{samples}</div>
        </div>
        <div class="cutter"><canvas id="view" role="img" aria-label="{x["view"]}"></canvas><div id="frame" role="group" aria-label="{x["frame"]}"></div></div>
        <div class="act">
          <p class="hint">{x["crop"]}</p>
          <div class="row"><button id="go" class="btn solid" type="button" data-first="{x["go"]}">{x["go"]}</button><label class="btn ghost file">{x["other"]}<input type="file" accept="image/*"></label></div>
          <p id="size" class="hint" data-whole>{x["size"]}</p>
        </div>
        <progress id="bar" max="1" value="0" hidden></progress>
        <p id="say" class="hint" role="status"></p>
      </div>
      <div id="result" hidden>
        <h2>{x["like"]}</h2>
        <ol id="top3"></ol>
        <p class="kind">{x["kind"]} <b id="kind"></b></p>
      </div>
      <div class="aside">
        <h2>{x["ask"]}</h2>
        <p class="hint">{x["askt"]}</p>
      </div>
    </div>
  </div>
</section>

<section class="block expect" aria-labelledby="expect-title">
  <div class="wrap">
    <h2 id="expect-title">{x["expect"]}</h2>
    <ul>{facts}
    </ul>
    <p class="note">{x["note"]}</p>
  </div>
</section>
'''


def page(x):
    s = (ROOT / x["file"] / PAGE / "index.html").read_text(encoding="utf8")
    head, foot = s[:s.index('<main id="main">')], s[s.index("</main>"):]
    head = re.sub(r"<link rel=\"stylesheet\" href=\"[^\"]*art-top\.css[^>]*>\n|<script defer src=\"[^\"]*(?:art-top|art-galaxy|streamgraph-2015/data)\.js[^>]*></script>\n", "", head)
    deeper = lambda t: re.sub(r'((?:href|src)=")(\.\./)', r"\1../\2", t)  # noqa: E731
    head, foot = deeper(head), deeper(foot)
    head = re.sub(r'(<a class="lang-switch" href="[^"]*art-movement-recognition/)', r"\1photo/", head)
    head = re.sub(r"(https://ruthkb\.github\.io/(?:pt/)?research/art-movement-recognition/)", r"\1photo/", head)
    head = re.sub(r"<title>.*?</title>", f"<title>{x['title']} · Ruth Keglevich</title>", head)
    head = re.sub(r'(<meta (?:property="og:title"|property="og:image:alt") content=")[^"]*', rf"\g<1>{x['title']}", head)
    head = re.sub(r'(<meta (?:name="description"|property="og:description") content=")[^"]*', rf"\g<1>{x['desc']}", head)
    head = re.sub(r'<script type="application/ld\+json">.*?</script>\n?', "", head, flags=re.S)
    head = head.replace("</head>", f'<link rel="stylesheet" href="{x["me"]}photo.css">\n</head>')
    foot = foot.replace("</body>", f'<script type="module" src="{x["me"]}photo.js"></script>\n</body>')
    out = ROOT / x["file"] / HERE / "index.html"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(head + main_part(x) + foot, encoding="utf8", newline="\n")


def main():
    from PIL import Image
    here = ROOT / HERE
    for f in ("model.bin", "near.bin", "photo.json"):
        shutil.copy(DATA / "atlas/photo" / f, here / f)
    shutil.rmtree(here / "im", ignore_errors=True)
    shutil.copytree(DATA / "atlas/photo/im", here / "im")
    (here / "sample").mkdir(exist_ok=True)
    for k, i in SAMPLES.items():
        f = next(p for p in (DATA / f"images/{i}.jpg", DATA / f"atlas/images/{i}.jpg") if p.exists())
        im = Image.open(f).convert("RGB")
        im.thumbnail((640, 640))
        im.save(here / f"sample/{k}.webp", quality=84)
    page(EN)
    page(PT)


if __name__ == "__main__":
    main()
