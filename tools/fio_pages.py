"""The Research and Work index pages in the "fio condutor" layout (assets/fio.css + assets/fio.js).

Rewrites <main> of research/index.html, work/index.html and their pt/ copies, adds fio.css and
fio.js, and sets <body class="fio">. Idempotent; run from the site root, then `python tools/i18n.py`.
"""
import os
import re

ARROW = ('<span class="arrow-slide" aria-hidden="true"><span class="arrow-out">{s}</span>'
         '<span class="arrow-in">{s}</span></span>').format(
    s='<svg viewBox="0 0 16 16" fill="none"><path d="M4.5 11.5l7-7M5.5 4.5h6v6" stroke="currentColor" '
      'stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>')
TO = ('<span class="to" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" '
      'stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span>')
MARK = '''<svg class="t-mark t-sig" viewBox="6 0 166 72" role="img" aria-label="Ruth K.">
              <path class="draw" d="M26 12 C24 28 22 44 18 62 C16 67 11 64 15 58 C21 46 29 26 34 13 C39 4 58 6 56 19 C54 31 41 36 30 36 C38 38 42 48 46 58 C48 63 53 62 56 56 C58 50 59 45 60 41 C59 50 59 60 66 60 C72 60 75 50 76 41 C75 50 76 60 82 60 C86 55 89 34 92 18 C90 34 88 50 90 58 C92 63 97 62 100 56 C104 44 110 24 112 13 C113 5 104 5 104 15 C103 30 102 46 100 61 C104 47 110 41 116 41 C122 41 122 50 122 57 C122 63 129 62 133 56 C137 46 141 26 143 13 C144 6 138 6 138 14 C138 30 137 46 136 62"/>
              <path class="draw" d="M83 30 C90 28 97 28 104 30"/>
              <path class="draw" d="M160 15 C153 25 146 33 138 38 C148 40 153 50 157 58 C159 63 164 62 167 57"/>
            </svg>'''

SCRIB = '<svg class="t-pen" aria-hidden="true" focusable="false"><path pathLength="1"/></svg>'

RESEARCH = {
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
                 by="Colour and texture descriptors, an SVM ensemble across 25 movements, and a visualization of colour through art history. Rebuilt on licence-clear images and compared with SigLIP 2 on the same split. New: an interactive atlas of colour in 92,000 works.",
                 nums=[("then", "66.4%", "2015 · as reported, 25 movements"), ("now", "37.4%", "2026 · 2015 method rebuilt, 18 movements"), ("now", "78.9%", "2026 · SigLIP 2 + linear probe")],
                 media=dict(img="art/scatter-2015-dark", w=720, h=816, ratio="720 / 816", contain=True,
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
                 media=dict(img="slashdot/mds-dark", w=780, h=650, ratio="780 / 650",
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
                 by="Descritores de cor e textura, um conjunto de SVMs para 25 movimentos e uma visualização da cor ao longo da história da arte. Reconstruído com imagens de licença livre e comparado com o SigLIP 2 na mesma divisão. Novo: um atlas interativo da cor em 92 mil obras.",
                 nums=[("then", "66,4%", "2015 · como relatado, 25 movimentos"), ("now", "37,4%", "2026 · método de 2015 reconstruído, 18 movimentos"), ("now", "78,9%", "2026 · SigLIP 2 + linear probe")],
                 media=dict(img="art/scatter-2015-dark", w=720, h=816, ratio="720 / 816", contain=True,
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
                 media=dict(img="slashdot/mds-dark", w=780, h=650, ratio="780 / 650",
                            alt="MDS clássico das sequências de relacionamento de 2.762 usuários: um núcleo denso e alguns pontos afastados")),
            dict(kind="fact", side="right", label="A regra", tag="A regra",
                 say='<em class="then">O número publicado</em> fica sempre ao lado da nova execução.',
                 src="Cada página mostra o método original com os números dele, a reconstrução, um método moderno nos mesmos dados e por que os números diferem."),
        ],
        close="Novas pesquisas também serão publicadas aqui.", close_sub="O código está no GitHub.",
        links=[("GitHub", "https://github.com/ruthkb", True), ("Ferramentas e trabalho com clientes", "../work/", False)],
    ),
}

WORK_TERM = {'cap': ('POST …/Loans', '<span class="c">// a second open loan</span>\n{"error":{\n "message":"This member\n  already has 1 open loans…",\n "code":<span class="k">"LOAN_LIMIT_REACHED"</span>}}'), 'mcp': ('npm run smoke', '<span class="c">odata_query</span>\n{"select":["ShipCountri"]}\n<span class="e">Invalid query for Orders:</span>\n- Unknown field "ShipCountri".\n  Did you mean <mark>"ShipCountry"</mark>?'), 'evals': ('baseline check', 'field_accuracy       <span class="k">✓</span>\nout_of_list_rate     <span class="k">✓</span>\ninvented_value_rate  <span class="k">✓</span>\ncost_usd.per_case    <span class="k">✓</span>\n<span class="k">Baseline check: PASSED</span>'), 'notes': ('tree-preconditions', '<span class="w">Note D</span>  <span class="c">← target</span>\n└─ Note C\n   ├─ Note A\n   └─ Note B\n<span class="k">order: A B C D</span>')}

WORK = {
    "en": dict(
        kicker="SAP BTP · Business AI", cue="Scroll",
        h1=[("Work,", None), ("SAP", "then"), ("and", None), ("AI agents", "now")],
        open_label="Open the tool", try_label="Try it",
        moments=[
            dict(kind="fact", side="left", label="About", id="about", tag="About · Belo Horizonte, Brazil (UTC−3) · open to remote work",
                 say='AI agents for ERP that you can <em>measure</em> and trust.',
                 src="I design Clean Core extensions and integrations for SAP S/4HANA, and I bring AI agents into business processes with the evals and observability to prove they work. 18+ years in SAP, 20+ in software, from pre-sales to delivery.",
                 path=[("then", "2002", "First software job"), ("then", "2008", "SAP ABAP development"), ("then", "2015", "BSc Information Systems, UFMG"), ("now", "Today", "SAP BTP &amp; Business AI architect and tech lead")]),
            dict(kind="voice", side="right", label="CAP harness", sketch="code|cube", href="sap-cap-agent-harness/",
                 tag="Open source · SAP CAP", title="A harness that makes coding agents reliable on SAP CAP",
                 by="Rules, skills, a spec-driven workflow and quality gates for Claude Code and any agent that reads <code>AGENTS.md</code>. Every edit is compiled and linted as it happens.",
                 media=dict(term="cap")),
            dict(kind="voice", side="right", label="MCP for OData", sketch="shield|plug", href="mcp-sap-odata/",
                 tag="Open source · MCP", title="An MCP server that lets agents query SAP OData safely",
                 by="Read-only by default, checks every query against <code>$metadata</code> before it reaches SAP, and caps results to fit the agent’s context. V2 and V4.",
                 media=dict(term="mcp")),
            dict(kind="voice", side="left", label="Evals", sketch="check|bars", href="sap-ai-evals-starter/",
                 tag="Open source · Evals", title="Evals for AI that fills SAP document fields",
                 by="A golden set, metrics written as code, an offline mode that runs in CI for free, and a baseline that fails the build when a metric gets worse.",
                 media=dict(term="evals")),
            dict(kind="voice", side="left", label="SAP Notes", sketch="tree|doc", href="sap-notes-api/",
                 tag="Open source · SAP Notes", title="SAP Notes as a REST API, with prerequisite trees",
                 by="Gives agents the full content of an SAP Note, its attachments and references, and every note it depends on, in the order to implement them.",
                 media=dict(term="notes")),
            dict(kind="voice", side="right", label="Client work", id="clients", sketch="briefcase|bars",
                 tag="Client work · by industry", title="Selected client work",
                 by="Client names stay private. Here is the kind of work, by industry, with the numbers I can share.",
                 items=[("Manufacturing", "AI fills SAP PM maintenance notifications from historical data. A mobile app on SAP BTP lets operators create one in two taps. In production."),
                        ("Education", "Architect and development lead of a CAP automation that reassigns student contracts after corporate restructurings: up to 1M contracts per run, built with AI-assisted development."),
                        ("Payments", "End-to-end architecture and spec-driven specification of a settlement engine on SAP CAP and SAP HANA Cloud, sized for about 1.5M messages a day."),
                        ("Airport", "Technical lead of an 11-developer team that replaced a legacy billing system with CAP, SAPUI5, SAP HANA Cloud and SAP Cloud Integration."),
                        ("Gas distribution", "Android app for field deliveries and invoicing, on the SAP BTP SDK for Android and SAP Mobile Services.")]),
            dict(kind="voice", side="right", label="Talks and awards", sketch="trophy|chat",
                 tag="Talks, awards and certifications", title="Talks, awards and writing",
                 items=[("2025 · SAP BTP Experience", "Unlock SAP S/4HANA Cloud extensibility with SAP Build"),
                        ("2025 · SAP BTP Experience", "Artificial Intelligence that creates real-world results"),
                        ("2024 · Award", "Winner, SAP Hack2Build"),
                        ("2013 · Paper", '<a href="https://homepages.dcc.ufmg.br/~william/papers/paper_2013_WVC_action.pdf">Action Recognition Applied to Monitor Domestic Animals</a>, with William R. Schwartz'),
                        ("SAP Certified Associate", "SAP Generative AI Developer"),
                        ("SAP Certified Associate", "Back-End Developer – ABAP Cloud")]),
        ],
        close="Client code stays private; these open-source tools come out of the same problems.", close_sub="The code is on GitHub.",
        links=[("GitHub", "https://github.com/ruthkb", True), ("Research, then and now", "../research/", False)],
    ),
    "pt": dict(
        kicker="SAP BTP · Business AI", cue="Role",
        h1=[("Trabalho,", None), ("SAP", "then"), ("e", None), ("agentes de IA", "now")],
        open_label="Abrir a ferramenta", try_label="Experimentar",
        moments=[
            dict(kind="fact", side="left", label="Sobre", id="about", tag="Sobre · Belo Horizonte, Brasil (UTC−3) · aberta a trabalho remoto",
                 say='Agentes de IA para ERP, <em>mensuráveis</em> e confiáveis.',
                 src="Desenho extensões Clean Core e integrações para o SAP S/4HANA, e levo agentes de IA para os processos de negócio com as avaliações (evals) e a observabilidade que provam que eles funcionam. Mais de 18 anos em SAP e mais de 20 em software, da pré-venda à entrega.",
                 path=[("then", "2002", "Primeiro emprego em software"), ("then", "2008", "Início no SAP ABAP"), ("then", "2015", "Bacharelado em Sistemas de Informação, UFMG"), ("now", "Hoje", "Arquiteta e tech lead de SAP BTP &amp; Business AI")]),
            dict(kind="voice", side="right", label="Harness CAP", sketch="code|cube", href="sap-cap-agent-harness/",
                 tag="Open source · SAP CAP", title="Um harness que torna agentes de código confiáveis no SAP CAP",
                 by="Regras, skills, um fluxo guiado por especificação e quality gates para o Claude Code e qualquer agente que leia o <code>AGENTS.md</code>. Cada edição é compilada e passa pelo linter na hora.",
                 media=dict(term="cap")),
            dict(kind="voice", side="right", label="MCP para OData", sketch="shield|plug", href="mcp-sap-odata/",
                 tag="Open source · MCP", title="Um servidor MCP que deixa agentes consultarem OData do SAP com segurança",
                 by="Somente leitura por padrão, confere cada consulta contra o <code>$metadata</code> antes que ela chegue ao SAP e limita os resultados para caberem no contexto do agente. V2 e V4.",
                 media=dict(term="mcp")),
            dict(kind="voice", side="left", label="Evals", sketch="check|bars", href="sap-ai-evals-starter/",
                 tag="Open source · Evals", title="Evals para IA que preenche campos de documentos SAP",
                 by="Um golden set, métricas escritas como código, um modo offline que roda no CI de graça e uma baseline que quebra o build quando uma métrica piora.",
                 media=dict(term="evals")),
            dict(kind="voice", side="left", label="SAP Notes", sketch="tree|doc", href="sap-notes-api/",
                 tag="Open source · SAP Notes", title="SAP Notes como API REST, com árvores de pré-requisitos",
                 by="Entrega aos agentes o conteúdo completo de uma SAP Note, seus anexos e referências, e cada nota de que ela depende, na ordem de implementação.",
                 media=dict(term="notes")),
            dict(kind="voice", side="right", label="Clientes", id="clients", sketch="briefcase|bars",
                 tag="Trabalho com clientes · por setor", title="Trabalhos selecionados com clientes",
                 by="Os nomes dos clientes ficam em sigilo. Aqui está o tipo de trabalho, por setor, com os números que posso compartilhar.",
                 items=[("Manufatura", "IA preenche notas de manutenção do SAP PM a partir de dados históricos. Um app móvel no SAP BTP permite que operadores criem uma nota em dois toques. Em produção."),
                        ("Educação", "Arquiteta e líder de desenvolvimento de uma automação em CAP que redistribui contratos de alunos após reestruturações societárias: até 1 milhão de contratos por execução, construída com desenvolvimento assistido por IA."),
                        ("Pagamentos", "Arquitetura de ponta a ponta e especificação guiada por spec de um motor de liquidação em SAP CAP e SAP HANA Cloud, dimensionado para cerca de 1,5 milhão de mensagens por dia."),
                        ("Aeroporto", "Líder técnica de uma equipe de 11 desenvolvedores que substituiu um sistema legado de faturamento por CAP, SAPUI5, SAP HANA Cloud e SAP Cloud Integration."),
                        ("Distribuição de gás", "App Android para entregas em campo e faturamento, com o SAP BTP SDK for Android e o SAP Mobile Services.")]),
            dict(kind="voice", side="right", label="Palestras e prêmios", sketch="trophy|chat",
                 tag="Palestras, prêmios e certificações", title="Palestras, prêmios e publicações",
                 items=[("2025 · SAP BTP Experience", "Unlock SAP S/4HANA Cloud extensibility with SAP Build"),
                        ("2025 · SAP BTP Experience", "Artificial Intelligence that creates real-world results"),
                        ("2024 · Prêmio", "Vencedora, SAP Hack2Build"),
                        ("2013 · Artigo", '<a href="https://homepages.dcc.ufmg.br/~william/papers/paper_2013_WVC_action.pdf">Action Recognition Applied to Monitor Domestic Animals</a>, com William R. Schwartz'),
                        ("SAP Certified Associate", "SAP Generative AI Developer"),
                        ("SAP Certified Associate", "Back-End Developer – ABAP Cloud")]),
        ],
        close="O código dos clientes fica em sigilo; estas ferramentas open source nascem dos mesmos problemas.", close_sub="O código está no GitHub.",
        links=[("GitHub", "https://github.com/ruthkb", True), ("Pesquisa, antes e agora", "../research/", False)],
    ),
}


def esc(s):
    return s.replace("&", "&amp;").replace('"', "&quot;")


def media_html(m, A):
    if "term" in m:
        bar, body = WORK_TERM[m["term"]]
        lines = "\n".join(f'<span class="ln">{l}</span>' for l in body.split("\n"))
        return (f'<div class="t-media t-term"><div class="term" aria-hidden="true"><div class="bar-top"><i></i><i></i><i></i>{bar}</div>'
                f'<pre>{lines}</pre></div></div>')
    style = f' style="aspect-ratio:{m["ratio"]}"'
    cls = "t-media contain" if m.get("contain") else "t-media"
    if "video" in m:
        d, n = m["video"].split("/")
        inner = (f'<video src="{A}video/{d}/{n}.mp4" poster="{A}img/{d}/video/{n}.webp" width="{m["w"]}" height="{m["h"]}" '
                 f'muted loop playsinline preload="none" aria-hidden="true"></video>')
    else:
        avif = f'<source srcset="{A}img/{m["img"]}.avif" type="image/avif">' if os.path.exists(f'assets/img/{m["img"]}.avif') else ""
        inner = (f'<picture>{avif}<img src="{A}img/{m["img"]}.webp" '
                 f'width="{m["w"]}" height="{m["h"]}" alt="{esc(m["alt"])}" loading="lazy" decoding="async"></picture>')
    return f'<div class="{cls}"{style}>{inner}</div>'


def path_html(path):
    if not path:
        return ""
    return "\n        <div class=\"t-nums path\">" + "".join(f'<div class="t-num {c}"><b>{y}</b><small>{l}</small></div>' for c, y, l in path) + "</div>"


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
    {SCRIB}
    <p class="t-cue" aria-hidden="true"><span>{t["cue"]}</span><i><b></b></i></p>
  </div></div>

  <div class="t-body">''']
    for m in t["moments"]:
        attrs = f'class="t-m {m["side"]} {m["kind"]}" data-label="{esc(m["label"])}"' + (f' id="{m["id"]}"' if m.get("id") else "")
        if m["kind"] == "fact":
            out.append(f'''
    <article {attrs}>
      <div class="t-copy">
        <p class="t-label">{m["tag"]}</p>
        <p class="t-say">{m["say"]}</p>
        <p class="t-src">{m["src"]}</p>{path_html(m.get("path"))}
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
        by = f'\n        <p class="t-by">{m["by"]}</p>' if m.get("by") else ""
        media = f'\n        {media_html(m["media"], A)}' if m.get("media") else ""
        items = ""
        if m.get("items"):
            items = "\n        <ul class=\"t-items\">" + "".join(f"<li><span>{a}</span>{b}</li>" for a, b in m["items"]) + "</ul>"
        link = f'\n        <p class="t-meta"><a class="vlink" href="{m["href"]}">{label}{ARROW}</a></p>' if m.get("href") else ""
        out.append(f'''
    <article {attrs} data-sketch="{m["sketch"]}">
      <div class="t-art"></div>
      <div class="t-copy">
        <p class="t-label">{m["tag"]}</p>
        <h2 class="t-title">{m["title"]}</h2>{by}{nums}{media}{items}{link}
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


def one(fp, T, lang, A):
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
    one("research/index.html", RESEARCH, "en", "../assets/")
    one("pt/research/index.html", RESEARCH, "pt", "../../assets/")
    one("work/index.html", WORK, "en", "../assets/")
    one("pt/work/index.html", WORK, "pt", "../../assets/")
