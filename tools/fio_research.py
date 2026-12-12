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
MARK = '''<svg class="t-mark t-sig" viewBox="6 0 134 72" role="img" aria-label="Ruth">
              <g class="fill"><path d="M26 12 C24 28 22 44 18 62 C16 67 11 64 15 58 C21 46 29 26 34 13 C39 4 58 6 56 19 C54 31 41 36 30 36 C38 38 42 48 46 58 C48 63 53 62 56 56 C58 50 59 45 60 41 C59 50 59 60 66 60 C72 60 75 50 76 41 C75 50 76 60 82 60 C86 55 89 34 92 18 C90 34 88 50 90 58 C92 63 97 62 100 56 C104 44 110 24 112 13 C113 5 104 5 104 15 C103 30 102 46 100 61 C104 47 110 41 116 41 C122 41 122 50 122 57 C122 63 129 62 133 56"/><path d="M83 30 C90 28 97 28 104 30"/></g>
              <path class="draw" d="M26 12 C24 28 22 44 18 62 C16 67 11 64 15 58 C21 46 29 26 34 13 C39 4 58 6 56 19 C54 31 41 36 30 36 C38 38 42 48 46 58 C48 63 53 62 56 56 C58 50 59 45 60 41 C59 50 59 60 66 60 C72 60 75 50 76 41 C75 50 76 60 82 60 C86 55 89 34 92 18 C90 34 88 50 90 58 C92 63 97 62 100 56 C104 44 110 24 112 13 C113 5 104 5 104 15 C103 30 102 46 100 61 C104 47 110 41 116 41 C122 41 122 50 122 57 C122 63 129 62 133 56"/>
              <path class="draw" d="M83 30 C90 28 97 28 104 30"/>
            </svg>'''

SCRIB = '<svg class="t-pen" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path pathLength="1" d="M107 146C118 139 146 116 170 104C194 92 220 82 253 75C286 67 310 62 370 58C430 54 552 50 612 51C672 51 697 55 732 61C766 66 792 74 818 85C844 95 865 107 885 122C905 137 922 154 937 175C952 195 964 216 974 243C985 269 992 290 998 334C1003 378 1006 449 1007 507C1008 565 1006 636 1002 680C998 724 991 744 982 770C973 796 961 818 947 838C933 858 917 874 898 889C879 904 857 916 832 926C807 937 781 944 747 950C713 956 689 959 629 960C568 962 445 960 385 957C325 953 301 948 267 941C234 934 209 924 184 913C160 901 139 888 121 872C102 856 86 838 73 818C60 797 49 775 41 749C32 723 26 703 23 660C19 617 18 547 19 491C21 436 24 367 30 325C35 282 43 264 53 238C62 213 74 193 88 174C102 156 119 140 137 126C156 112 177 101 201 91C225 82 250 75 283 70C315 65 338 61 396 61C453 60 570 62 627 66C684 69 707 73 738 80C769 87 793 95 815 106C838 116 857 128 874 143C891 157 905 173 917 192C929 210 938 230 946 255C953 279 959 297 962 337C965 377 965 441 964 493C963 545 959 610 954 649C949 688 942 706 933 729C924 752 912 771 899 788C886 806 871 820 853 833C835 846 815 857 792 866C769 875 745 882 714 887C683 892 661 895 606 897C550 898 437 898 381 896C326 894 304 891 273 885C242 880 219 872 196 863C173 854 154 843 136 830C119 817 104 802 90 785C77 767 67 749 58 726C49 703 42 686 37 647C32 609 29 546 27 495C26 444 27 381 30 343C33 304 38 287 46 264C53 240 63 221 75 204C86 186 100 171 117 157C134 143 153 132 175 122C197 112 221 104 252 97C283 90 305 86 361 82C417 78 533 74 590 73C647 73 670 75 703 80C735 84 760 90 784 98C808 106 829 117 848 129C867 142 883 156 898 173C913 190 925 209 936 232C946 255 954 273 962 312C969 352 975 417 979 470C983 523 985 589 984 629C983 670 978 689 971 714C965 739 956 761 944 780C933 800 919 817 902 833C885 849 866 863 843 875C820 887 797 897 764 906C732 915 670 925 651 928"/></svg>'

T = {
    "en": dict(
        kicker="Computer vision · machine learning", cue="Scroll",
        h1=[("Research,", None), ("then", "then"), ("and", None), ("now", "now")],
        open_label="Open the project", try_label="Try it",
        moments=[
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
    <h1 class="t-lit" id="title">{" ".join(h1)}{SCRIB}</h1>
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
