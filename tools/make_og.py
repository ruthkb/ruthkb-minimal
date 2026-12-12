"""Render the 1200x630 social-preview cards into assets/og/ with headless Chrome.

Run from the site root while `python -m http.server 8765 --bind 127.0.0.1` is serving it:
    python tools/make_og.py [--en | --pt] [slug ...]
English cards go to assets/og/<slug>.jpg, Portuguese ones (CARDS_PT) to assets/og/pt/<slug>.jpg.
"""
import json, os, subprocess, sys, tempfile, urllib.parse
from PIL import Image

CHROME = os.environ.get("CHROME", r"C:\Program Files\Google\Chrome\Application\chrome.exe")
BASE = "http://127.0.0.1:8765"
T = lambda cls, text: f'<span class="{cls}">{text}</span>'

CARDS = {
    "home": dict(kicker="SAP BTP · AI agents · evals", title="AI agents for ERP that you can measure and trust.",
                 grid=[{"src": "/assets/img/pets/thumb.webp"}, {"src": "/assets/img/libras/thumb.webp"},
                       {"src": "/assets/img/slashdot/thumb.webp", "contain": True}, {"src": "/assets/img/art/thumb.webp", "contain": True}]),
    "work": dict(kicker="SAP BTP · open source · client work", title="Tools and client work for SAP and AI agents",
                 term=[T("c", "# open-source tools"), T("k", "sap-cap-agent-harness") + "  agents on CAP", T("k", "mcp-sap-odata") + "          safe OData", T("k", "sap-ai-evals-starter") + "   evals in CI", T("k", "sap-notes-api") + "          note trees", "", T("c", "# client work, by industry"), "manufacturing · education · payments", "airport · gas distribution"]),
    "research": dict(kicker="Research · then and now", title="Computer vision and ML from UFMG, rebuilt next to today's methods",
                 grid=[{"src": "/assets/img/pets/thumb.webp"}, {"src": "/assets/img/libras/thumb.webp"},
                       {"src": "/assets/img/slashdot/thumb.webp", "contain": True}, {"src": "/assets/img/art/thumb.webp", "contain": True}]),
    "sap-cap-agent-harness": dict(kicker="Open source · SAP CAP + SAPUI5", title="A harness that makes coding agents reliable on SAP CAP",
                 term=[T("c", "# every edit, then before you commit"), T("k", "npm run gates"), "  check:model   " + T("k", "ok"), "  lint:cds      " + T("k", "ok"), "  lint:ui5      " + T("k", "ok"), "  test          " + T("k", "ok"), "  test:ui       " + T("k", "ok"), "", T("w", '"code":"LOAN_LIMIT_REACHED"')]),
    "mcp-sap-odata": dict(kicker="Open source · MCP · OData V2/V4", title="An MCP server that lets agents query SAP OData safely",
                 term=[T("c", "### odata_query"), '{"select":["ShipCountri"]}', T("e", "Invalid query for Orders:"), '- Unknown field "ShipCountri".', '  Did you mean ' + T("k", '"ShipCountry"') + '?', "", T("c", "read-only by default"), T("c", "checked against $metadata")]),
    "sap-ai-evals-starter": dict(kicker="Open source · evals for SAP AI", title="Evals for AI that fills SAP document fields",
                 term=[T("k", "Baseline check: PASSED"), "", "field_accuracy      " + T("k", "≤ 2.0 pts ✓"), "out_of_list_rate    " + T("k", "≤ 0.0% ✓"), "invented_value_rate " + T("k", "≤ 3.0 pts ✓"), "cost_usd.per_case   " + T("k", "≤ 25% ✓"), "", T("c", "synthetic sample run")]),
    "sap-notes-api": dict(kicker="Open source · SAP Notes · REST", title="SAP Notes as a REST API, with prerequisite trees",
                 term=[T("c", "GET /api/note/{id}/tree-preconditions"), "", T("w", "Note F") + "  the note you want", "├─ " + T("w", "Note D"), "│  ├─ Note A", "│  └─ Note B", "└─ " + T("w", "Note E"), "   └─ Note C", "", T("k", "order: A B C D E F")]),
    "pet-action-recognition": dict(kicker="Research · 2013 → 2026", title="Recognising what a pet is doing",
                 then="92.3%", thenLabel="2013 · published", now="54% → 78%", nowLabel="2026 · re-run", img="/assets/img/pets/block-burying.webp"),
    "libras-action-recognition": dict(kicker="Research · 2015 → 2026", title="Translating Brazilian Sign Language",
                 then="89.2%", thenLabel="2015 · published", now="85.6%", nowLabel="2026 · same data, re-run", img="/assets/img/libras/thumb.webp"),
    "slashdot-zoo-signs": dict(kicker="Research · 2014 → 2026", title="Friend or foe in a social network",
                 then="76.8%", thenLabel="2014 · reported", now="0.72 → 0.918", nowLabel="2026 · foe AUC", img="/assets/img/slashdot/thumb.webp", contain=True),
    "art-movement-recognition": dict(kicker="Research · 2015 → 2026", title="Which art movement is this painting?",
                 then="66.4%", thenLabel="2015 · reported", now="37% → 79%", nowLabel="2026 · rebuilt → SigLIP 2", img="/assets/img/art/thumb.webp", contain=True),
}

PT = dict(site="ruthkb.github.io/pt", lang="pt-BR")
CARDS_PT = {
    "home": dict(CARDS["home"], kicker="SAP BTP · agentes de IA · evals", title="Agentes de IA para ERP, mensuráveis e confiáveis.", **PT),
    "work": dict(kicker="SAP BTP · open source · clientes", title="Ferramentas e trabalho com clientes em SAP e agentes de IA",
                 term=[T("c", "# ferramentas open source"), T("k", "sap-cap-agent-harness") + "  agentes no CAP", T("k", "mcp-sap-odata") + "          OData seguro", T("k", "sap-ai-evals-starter") + "   evals no CI", T("k", "sap-notes-api") + "          árvore de notas", "", T("c", "# clientes, por setor"), "manufatura · educação · pagamentos", "aeroporto · distribuição de gás"], **PT),
    "research": dict(CARDS["research"], kicker="Pesquisa · antes e agora", title="Pesquisas da UFMG, reconstruídas ao lado dos métodos de hoje", **PT),
    "sap-cap-agent-harness": dict(CARDS["sap-cap-agent-harness"], kicker="Open source · SAP CAP + SAPUI5", title="Um harness que torna agentes de código confiáveis no SAP CAP",
                 term=[T("c", "# a cada edição e antes do commit")] + CARDS["sap-cap-agent-harness"]["term"][1:], **PT),
    "mcp-sap-odata": dict(CARDS["mcp-sap-odata"], kicker="Open source · MCP · OData V2/V4", title="Agentes consultando OData do SAP com segurança",
                 term=CARDS["mcp-sap-odata"]["term"][:6] + [T("c", "só leitura por padrão"), T("c", "conferido no $metadata")], **PT),
    "sap-ai-evals-starter": dict(kicker="Open source · evals para IA no SAP", title="Evals para IA que preenche campos de documentos SAP",
                 term=[T("k", "Baseline check: PASSED"), "", "field_accuracy      " + T("k", "≤ 2,0 pts ✓"), "out_of_list_rate    " + T("k", "≤ 0,0% ✓"), "invented_value_rate " + T("k", "≤ 3,0 pts ✓"), "cost_usd.per_case   " + T("k", "≤ 25% ✓"), "", T("c", "execução sintética de exemplo")], **PT),
    "sap-notes-api": dict(kicker="Open source · SAP Notes · REST", title="SAP Notes como API REST, com árvores de pré-requisitos",
                 term=[T("c", "GET /api/note/{id}/tree-preconditions"), "", T("w", "Note F") + "  a nota que você quer", "├─ " + T("w", "Note D"), "│  ├─ Note A", "│  └─ Note B", "└─ " + T("w", "Note E"), "   └─ Note C", "", T("k", "ordem: A B C D E F")], **PT),
    "pet-action-recognition": dict(CARDS["pet-action-recognition"], kicker="Pesquisa · 2013 → 2026", title="Reconhecendo o que um pet está fazendo",
                 then="92,3%", thenLabel="2013 · publicado", nowLabel="2026 · nova execução", **PT),
    "libras-action-recognition": dict(CARDS["libras-action-recognition"], kicker="Pesquisa · 2015 → 2026", title="Traduzindo a Língua Brasileira de Sinais",
                 then="89,2%", thenLabel="2015 · publicado", now="85,6%", nowLabel="2026 · mesmos dados, de novo", **PT),
    "slashdot-zoo-signs": dict(CARDS["slashdot-zoo-signs"], kicker="Pesquisa · 2014 → 2026", title="Amigo ou inimigo numa rede social",
                 then="76,8%", thenLabel="2014 · relatado", now="0,72 → 0,918", nowLabel="2026 · AUC de inimigo", **PT),
    "art-movement-recognition": dict(CARDS["art-movement-recognition"], kicker="Pesquisa · 2015 → 2026", title="De que movimento artístico é esta pintura?",
                 then="66,4%", thenLabel="2015 · relatado", nowLabel="2026 · reconstruído → SigLIP 2", **PT),
}


def main():
    only = [a for a in sys.argv[1:] if not a.startswith("--")]
    langs = [("assets/og", CARDS), ("assets/og/pt", CARDS_PT)]
    if "--en" in sys.argv: langs = langs[:1]
    if "--pt" in sys.argv: langs = langs[1:]
    with tempfile.TemporaryDirectory() as tmp:
        for folder, cards in langs:
            os.makedirs(folder, exist_ok=True)
            for slug, card in cards.items():
                if only and slug not in only:
                    continue
                png = os.path.join(tmp, slug + ".png")
                url = f"{BASE}/tools/og-card.html#" + urllib.parse.quote(json.dumps(card))
                subprocess.run([CHROME, "--headless=new", f"--user-data-dir={os.path.join(tmp, 'prof')}", "--hide-scrollbars",
                                "--window-size=1200,630", "--force-device-scale-factor=1", "--virtual-time-budget=4000",
                                f"--screenshot={png}", url], check=True, capture_output=True)
                out = f"{folder}/{slug}.jpg"
                Image.open(png).convert("RGB").crop((0, 0, 1200, 630)).save(out, quality=86, optimize=True, progressive=True)
                print(out, os.path.getsize(out) // 1024, "KB")

if __name__ == "__main__":
    sys.exit(main())
