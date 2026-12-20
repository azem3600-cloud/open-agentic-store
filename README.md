# وكيل متجر مفتوح — Open Store Agent

A multi-branch store website that **is itself a network of five agents**.
Orders in Arabic or English are matched against the real catalog only,
routed to the nearest branch that stocks the **full cart**, and every
routing decision is explained on a live animated map. Zero servers,
zero API keys, zero dependencies — the whole network runs in the browser.

**Live:** https://azem3600-cloud.github.io/open-agentic-store/

## The five agents

| Agent | Role |
|---|---|
| 👋 reception | Greets, detects Arabic/English, routes each message |
| 📚 catalog | Matches items against the real catalog; **refuses unknown items instead of inventing items or prices** |
| 🛒 cart | Builds/merges the cart, live totals with delivery fee |
| 🧭 branch-router | Nearest branch with full coverage; **explains reroutes**, blocks uncovered carts instead of silently splitting |
| 🛵 delivery | Fee + ETA quote, order confirmation with number, human handoff with cart summary |

The network is declared in [`agent-network.json`](agent-network.json) and
executed by [`agent-runtime.js`](agent-runtime.js). The UI lights up each
agent as it works — the network is visible, not a black box.

## What makes it different

- **Explainable routing:** "Routed to Dammam instead of nearer Al Thuqbah,
  which lacks eggs (out of stock). ETA 46 min, fee 18 SAR."
- **Honest stock:** when no single branch covers the cart, confirmation is
  blocked with a clear reason — never a hallucinated availability.
- **Arabic-native parsing:** Arabic-Indic digits (٢ حليب), Arabic number
  words (ثلاثة تمر), district in the same message, plus English.
- **Live operations view:** animated branch map with courier motion, branch
  verdict cards, stock bars, decision panel, session metrics.
- **Real catalog UI:** 12 products with per-branch stock, click-to-add,
  quantity steppers, live totals.

## Try it

- `٢ حليب وبيض وخبز، حي الثقبة` — eggs out of stock nearby → explained reroute
- `عسل وحليب، حي الثقبة` — honey only in Jubail → long reroute, explained
- `عسل وبيض، حي الثقبة` — no single branch covers both → blocked, honestly
- `two coffee and dates, Jubail` — English, word quantities
- `أبغى سوشي` — refused, not invented
- `أكد` — confirm with order number · `أبغى موظف` — human handoff

## Run / test

```bash
python3 -m http.server 8000   # then open http://localhost:8000
node test.js                  # 24 checks: parsing, routing, reroute,
                              # blocking, refusal, handoff, totals
```

## Honest scope

Catalog (12 items) and branches (3) are demo data proving the agent flow;
no customer or revenue claims. Next step: connect the same declared agent
network to a real store backend (catalog/stock APIs, WhatsApp ordering,
courier dispatch) — the runtime API (`handle(session, text)`) is already
UI-agnostic and runs in Node unchanged.
