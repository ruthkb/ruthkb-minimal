"""Research page prototype in the "fio condutor" layout (assets/fio.css + assets/fio.js).

Rewrites <main> of research/index.html and pt/research/index.html, swaps the hand line
(thread.js) for fio.js, and sets <body class="fio">. Idempotent; run from the site root,
then `python tools/i18n.py`.
"""
import re

ARROW = ('<span class="arrow-slide" aria-hidden="true"><span class="arrow-out">{s}</span>'
         '<span class="arrow-in">{s}</span></span>').format(
    s='<svg viewBox="0 0 16 16" fill="none"><path d="M4.5 11.5l7-7M5.5 4.5h6v6" stroke="currentColor" '
      'stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>')
TO = ('<span class="to" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" '
      'stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span>')
MARK = '''<svg class="t-mark" viewBox="12 14 52.6 36" role="img" aria-label="Ruth Keglevich">
              <g class="fill"><path class="r" fill-rule="evenodd" d="M14 46V18h11.5c6.2 0 9.8 3.1 9.8 8.3 0 3.8-2 6.5-5.4 7.6L36.6 46h-6.9l-6.1-11.4h-3.4V46H14Zm6.2-16.6h4.9c2.6 0 4-1.2 4-3.3s-1.4-3.2-4-3.2h-4.9v6.5Z"/><path class="k" d="M39 46V18h6.2v11.6L54.6 18H62L51.8 30.3 62.6 46h-7.4l-7.6-11.6-2.4 2.9V46H39Z"/></g>
              <path class="draw" d="M14 18h11.5c6.2 0 9.8 3.1 9.8 8.3 0 3.8-2 6.5-5.4 7.6L36.6 46h-6.9l-6.1-11.4h-3.4V46H14V18Z"/>
              <path class="draw" d="M20.2 29.4h4.9c2.6 0 4-1.2 4-3.3s-1.4-3.2-4-3.2h-4.9v6.5Z"/>
              <path class="draw" d="M39 18h6.2v11.6L54.6 18H62L51.8 30.3 62.6 46h-7.4l-7.6-11.6-2.4 2.9V46H39V18Z"/>
            </svg>'''

T = {
    "en": dict(
        kicker="Computer vision · machine learning", cue="Scroll",
        h1=[("Research,", None), ("then", "then"), ("and", None), ("now", "now")],
        open_label="Open the project", try_label="Try it",
        moments=[
            dict(kind="fact", side="left", label="Origin", tag="UFMG · 2013–2015",
                 say='Before SAP architecture, I did <em>computer vision</em> and machine learning.',
                 src="Most of that code and data did not survive. I rebuild each project from what did, and run the original method next to today’s tools on the same data."),
            dict(kind="voice", side="left", label="Libras", sketch="hand|handV", href="libras-action-recognition/",
                 tag="2015 · Undergraduate thesis", title="Translating Brazilian Sign Language",
                 by="A live prototype from 2015, built for controlled recordings. Its classifier is reproduced on the surviving trajectories; a modern pipeline reads 3-D hand landmarks from any video.",
                 nums=[("then", "89.2%", "2015 · as published"), ("now", "85.6%", "2026 · same trajectories, rebuilt"), ("now", "94.8%", "2026 · modern pipeline, public video")],
                 media=dict(video="libras/feliz", w=520, h=540, ratio="4 / 3", alt="")),
            dict(kind="voice", side="right", label="Live demo", sketch="eye|laptop", href="libras-action-recognition/live/", link="try",
                 tag="2026 · Live demo", title="Sign to your webcam",
                 by="The 2026 pipeline, MediaPipe landmarks and a GRU with 219k parameters, reads ten Libras signs in your browser. Your video never leaves your device.",
                 media=dict(video="libras/webcam-2026-office-short", w=640, h=360, ratio="16 / 9", alt="")),
            dict(kind="voice", side="right", label="Art", sketch="frame|palette", href="art-movement-recognition/",
                 tag="2015 · Machine learning + data visualization", title="Research, feature extraction and analysis in fine arts",
                 by="Colour and texture descriptors, an SVM ensemble across 25 movements, and a visualization of colour through art history. Rebuilt on licence-clear images and compared with SigLIP 2 on the same split.",
                 nums=[("then", "66.4%", "2015 · as reported, 25 movements"), ("now", "37.4%", "2026 · 2015 method rebuilt, 18 movements"), ("now", "78.9%", "2026 · SigLIP 2 + linear probe")],
                 media=dict(img="art/scatter-2015", w=1800, h=870, ratio="1800 / 870", contain=True,
                            alt="2015 scatterplot of thousands of painting thumbnails by luminance and red")),
            dict(kind="voice", side="left", label="Pets", sketch="cat|catface", href="pet-action-recognition/",
                 tag="2013 · Workshop de Visão Computacional", title="Action recognition in pets",
                 by="The original C++ code turned up in an old email. It now runs on OpenCV 4, next to vision-language models that need no training videos.",
                 nums=[("then", "92.3%", "2013 · as published, own test videos"), ("now", "54%", "2026 · 2013 code, same clips"), ("now", "78%", "2026 · SigLIP 2 zero-shot, same clips")],
                 media=dict(video="pets/replay-2013", w=720, h=480, ratio="3 / 2", alt="")),
            dict(kind="voice", side="left", label="Social network", sketch="graph|people", href="slashdot-zoo-signs/",
                 tag="2014 · Bioinformatics + machine learning", title="Friend or foe in a social network",
                 by="In 2014 I treated each user as a gene-like sequence and aligned them. The rebuild models the network as a signed graph, which my 2014 report had already suggested.",
                 nums=[("then", "76.8%", "2014 · accuracy, friend vs. foe"), ("now", "0.72", "2026 · foe AUC, 2014 models"), ("now", "0.918", "2026 · foe AUC, triads and signed GCN")],
                 media=dict(img="slashdot/mds", w=780, h=650, ratio="780 / 650",
                            alt="Classical MDS of 2,762 users’ relationship sequences: a dense core and a few outliers")),
            dict(kind="fact", side="right", label="The rule", tag="The rule",
                 say='<em class="then">The published number</em> always stays next to the re-run.',
                 src="Every page shows the original method with its own figures, the rebuild, a modern method on the same data, and why the numbers differ."),
        ],
        close="New research will be published here as well.", close_sub="The code is on GitHub.",
        links=[("GitHub", "https://github.com/ruthkb", True), ("Tools and client work", "../work/", False)],
    ),
    "pt": dict(
        kicker="Visão computacional · aprendizado de máquina", cue="Role",
        h1=[("Pesquisa,", None), ("antes", "then"), ("e", None), ("agora", "now")],
        open_label="Abrir o projeto", try_label="Experimentar",
        moments=[
            dict(kind="fact", side="left", label="Origem", tag="UFMG · 2013–2015",
                 say='Antes da arquitetura SAP, eu trabalhei com <em>visão computacional</em> e aprendizado de máquina.',
                 src="Quase todo aquele código e aqueles dados se perderam. Reconstruo cada projeto a partir do que sobrou e rodo o método original ao lado das ferramentas de hoje, nos mesmos dados."),
            dict(kind="voice", side="left", label="Libras", sketch="hand|handV", href="libras-action-recognition/",
                 tag="2015 · Trabalho de conclusão de curso", title="Traduzindo a Língua Brasileira de Sinais",
                 by="Um protótipo ao vivo de 2015, feito para gravações controladas. O classificador foi reproduzido nas trajetórias que sobreviveram; um pipeline moderno lê pontos 3D das mãos em qualquer vídeo.",
                 nums=[("then", "89,2%", "2015 · como publicado"), ("now", "85,6%", "2026 · mesmas trajetórias, reconstruído"), ("now", "94,8%", "2026 · pipeline moderno, vídeo público")],
                 media=dict(video="libras/feliz", w=520, h=540, ratio="4 / 3", alt="")),
            dict(kind="voice", side="right", label="Demo ao vivo", sketch="eye|laptop", href="libras-action-recognition/live/", link="try",
                 tag="2026 · Demo ao vivo", title="Sinalize para a sua webcam",
                 by="O pipeline de 2026, pontos do MediaPipe e uma GRU com 219 mil parâmetros, reconhece dez sinais de Libras no seu navegador. O seu vídeo nunca sai do seu dispositivo.",
                 media=dict(video="libras/webcam-2026-office-short", w=640, h=360, ratio="16 / 9", alt="")),
            dict(kind="voice", side="right", label="Arte", sketch="frame|palette", href="art-movement-recognition/",
                 tag="2015 · Aprendizado de máquina + visualização de dados", title="Pesquisa, extração de características e análise em Artes Plásticas",
                 by="Descritores de cor e textura, um conjunto de SVMs para 25 movimentos e uma visualização da cor ao longo da história da arte. Reconstruído com imagens de licença livre e comparado com o SigLIP 2 na mesma divisão.",
                 nums=[("then", "66,4%", "2015 · como relatado, 25 movimentos"), ("now", "37,4%", "2026 · método de 2015 reconstruído, 18 movimentos"), ("now", "78,9%", "2026 · SigLIP 2 + linear probe")],
                 media=dict(img="art/scatter-2015", w=1800, h=870, ratio="1800 / 870", contain=True,
                            alt="Gráfico de dispersão de 2015 com milhares de miniaturas de pinturas, por luminância e vermelho")),
            dict(kind="voice", side="left", label="Pets", sketch="cat|catface", href="pet-action-recognition/",
                 tag="2013 · Workshop de Visão Computacional", title="Reconhecimento de ações em pets",
                 by="O código C++ original apareceu num e-mail antigo. Agora ele roda no OpenCV 4, ao lado de modelos de visão e linguagem que não precisam de vídeos de treino.",
                 nums=[("then", "92,3%", "2013 · como publicado, vídeos de teste próprios"), ("now", "54%", "2026 · código de 2013, mesmos clipes"), ("now", "78%", "2026 · SigLIP 2 zero-shot, mesmos clipes")],
                 media=dict(video="pets/replay-2013", w=720, h=480, ratio="3 / 2", alt="")),
            dict(kind="voice", side="left", label="Rede social", sketch="graph|people", href="slashdot-zoo-signs/",
                 tag="2014 · Bioinformática + aprendizado de máquina", title="Amigo ou inimigo numa rede social",
                 by="Em 2014 eu tratei cada usuário como uma sequência parecida com um gene e alinhei as sequências. A reconstrução modela a rede como um grafo com sinais, o que meu relatório de 2014 já sugeria.",
                 nums=[("then", "76,8%", "2014 · acurácia, amigo vs. inimigo"), ("now", "0,72", "2026 · AUC de inimigo, modelos de 2014"), ("now", "0,918", "2026 · AUC de inimigo, tríades e GCN com sinais")],
                 media=dict(img="slashdot/mds", w=780, h=650, ratio="780 / 650",
                            alt="MDS clássico das sequências de relacionamento de 2.762 usuários: um núcleo denso e alguns pontos afastados")),
            dict(kind="fact", side="right", label="A regra", tag="A regra",
                 say='<em class="then">O número publicado</em> fica sempre ao lado da nova execução.',
                 src="Cada página mostra o método original com os números dele, a reconstrução, um método moderno nos mesmos dados e por que os números diferem."),
        ],
        close="Novas pesquisas também serão publicadas aqui.", close_sub="O código está no GitHub.",
        links=[("GitHub", "https://github.com/ruthkb", True), ("Ferramentas e trabalho com clientes", "../work/", False)],
    ),
}


def esc(s):
    return s.replace("&", "&amp;").replace('"', "&quot;")


def media_html(m, A):
    style = f' style="aspect-ratio:{m["ratio"]}"'
    cls = "t-media contain" if m.get("contain") else "t-media"
    if "video" in m:
        d, n = m["video"].split("/")
        inner = (f'<video src="{A}video/{d}/{n}.mp4" poster="{A}img/{d}/video/{n}.webp" width="{m["w"]}" height="{m["h"]}" '
                 f'muted loop playsinline preload="none" aria-hidden="true"></video>')
    else:
        inner = (f'<picture><source srcset="{A}img/{m["img"]}.avif" type="image/avif"><img src="{A}img/{m["img"]}.webp" '
                 f'width="{m["w"]}" height="{m["h"]}" alt="{esc(m["alt"])}" loading="lazy" decoding="async"></picture>')
    return f'<div class="{cls}"{style}>{inner}</div>'


def main_html(t, A):
    h1 = []
    for i, (w, em) in enumerate(t["h1"]):
        span = f'<span class="wm"><span class="w" style="--i:{i}">{w}</span></span>'
        h1.append(f'<em class="{em}">{span}</em>' if em else span)
    out = [f'''<main id="main">
<section class="thread" aria-labelledby="title">

  <div class="t-intro"><div class="t-sticky">
    <p class="t-kicker">{t["kicker"]}</p>
    <h1 class="t-lit" id="title">{" ".join(h1)}</h1>
    <p class="t-cue" aria-hidden="true"><span>{t["cue"]}</span><i><b></b></i></p>
  </div></div>

  <div class="t-body">''']
    for m in t["moments"]:
        attrs = f'class="t-m {m["side"]} {m["kind"]}" data-label="{esc(m["label"])}"'
        if m["kind"] == "fact":
            out.append(f'''
    <article {attrs}>
      <div class="t-copy">
        <p class="t-label">{m["tag"]}</p>
        <p class="t-say">{m["say"]}</p>
        <p class="t-src">{m["src"]}</p>
      </div>
    </article>''')
            continue
        nums = ""
        if m.get("nums"):
            parts = []
            for k, (cls, val, lab) in enumerate(m["nums"]):
                if k == 1: parts.append(TO)
                parts.append(f'<div class="t-num {cls}"><b>{val}</b><small>{lab}</small></div>')
            nums = f'\n        <div class="t-nums">{"".join(parts)}</div>'
        label = t["try_label"] if m.get("link") == "try" else t["open_label"]
        out.append(f'''
    <article {attrs} data-sketch="{m["sketch"]}">
      <div class="t-art"></div>
      <div class="t-copy">
        <p class="t-label">{m["tag"]}</p>
        <h2 class="t-title">{m["title"]}</h2>
        <p class="t-by">{m["by"]}</p>{nums}
        {media_html(m["media"], A)}
        <p class="t-meta"><a class="vlink" href="{m["href"]}">{label}{ARROW}</a></p>
      </div>
    </article>''')
    rel = ' rel="me"'
    links = "".join(f'<a class="vlink" href="{h}"{rel if ext else ""}>{l}{ARROW}</a>' for l, h, ext in t["links"])
    out.append(f'''

    <div class="t-end">
      {MARK}
      <p class="t-close">{t["close"]}</p>
      <p class="t-close-sub">{t["close_sub"]}</p>
      <p class="t-meta">{links}</p>
    </div>
  </div>

</section>
</main>''')
    return "".join(out)


def one(fp, lang, A):
    s = open(fp, encoding="utf-8").read()
    s = re.sub(r"<main id=\"main\">.*?</main>", lambda _: main_html(T[lang], A), s, count=1, flags=re.S)
    s = re.sub(r'<body class="[^"]*">|<body>', '<body class="fio">', s, count=1)
    s = re.sub(r'\n<script defer src="[^"]*thread-data\.js"></script>', "", s)
    s = re.sub(r'\n<script defer src="[^"]*thread\.js"></script>', "", s)
    if "fio.js" not in s:
        s = s.replace(f'<script defer src="{A}menu.js"></script>', f'<script defer src="{A}menu.js"></script>\n<script defer src="{A}fio.js"></script>', 1)
    if "fio.css" not in s:
        s = s.replace(f'<link rel="stylesheet" href="{A}min.css">', f'<link rel="stylesheet" href="{A}min.css">\n<link rel="stylesheet" href="{A}fio.css">', 1)
    assert "fio.js" in s and "fio.css" in s, fp
    open(fp, "w", encoding="utf-8", newline="\n").write(s)
    print("fio", fp)


if __name__ == "__main__":
    one("research/index.html", "en", "../assets/")
    one("pt/research/index.html", "pt", "../../assets/")
