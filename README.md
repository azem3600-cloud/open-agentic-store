# وكيل متجر مفتوح — Open Store Agent v2.0

A multi-branch store website that **is itself a network of five agents** —
and in v2 it **interoperates with other stores' agent networks**: when its
own branches can't cover a cart, its router negotiates with a partner
store's declared network, shows the negotiation step by step, and places
the order on that other store **only after an explicit consent window**.
Zero servers, zero API keys, zero dependencies — everything runs in the
browser. Arabic/English UI toggle included.

**Live:** https://azem3600-cloud.github.io/open-agentic-store/

## Why this is hard to copy

1. **Cross-store agent interop, for real.** A second store declares its own
   network in [`partner-network.json`](partner-network.json) (its own
   branches, stock and prices). Our `branch-router` sends it a
   `cross-store-quote`, its catalog/router agents verify and quote or
   decline honestly, and the full transcript is shown to the customer.
2. **Consent gate for irreversible external actions.** Declared in
   [`actions.json`](actions.json): `cross-store-order` has
   `consent_required: true, irreversible: true`. A generic "confirm" for a
   local order never triggers it; the runtime returns
   `{ok:false, error:"consent-required"}` without explicit approval, and
   declining executes nothing.
3. **Import any store.** Paste any store's `agent-network.json` URL and it
   becomes the negotiating partner — validated honestly (branches + stock
   + prices required), with CORS failures reported as failures, not faked.
   Our own `agent-network.json` declares branches/prices too, so other
   stores can import *us*. That's the community-reusable tool: copy
   `agent-runtime.js` + `actions.json`, declare your data, become
   negotiable.
4. **Impact simulation from the engine.** One click runs 100 realistic
   carts through the actual routing + negotiation engine and compares
   against manual WhatsApp handling under explicitly stated assumptions
   (minutes saved, automatic reroutes, partner rescues, honestly blocked
   orders, staff cost). Labeled as simulation — not customer results.
5. **A production sibling.** The same routing logic runs live in
   [Msar Pro](https://msarpro.com) — multi-branch order routing, AI
   WhatsApp ordering, courier app, published in the Zid app market. The
   page says so, without customer/revenue claims.

## The five agents

| Agent | Role |
|---|---|
| 👋 reception | Greets, detects Arabic/English, routes each message |
| 📚 catalog | Matches items against the real catalog; **refuses unknown items instead of inventing items or prices** |
| 🛒 cart | Builds/merges the cart, live totals with delivery fee |
| 🧭 branch-router | Nearest branch with full coverage; **explains reroutes**, blocks uncovered carts, **negotiates with partner networks**, gates cross-store execution behind consent |
| 🛵 delivery | Fee + ETA quote, order confirmation, human handoff with cart summary |

Declared in [`agent-network.json`](agent-network.json), actions in
[`actions.json`](actions.json), executed by
[`agent-runtime.js`](agent-runtime.js). Optional BYO LLM key field stores
the key in `localStorage` only and never sends it anywhere; the core
agents are deterministic and work without it.

## Try it

- `٢ حليب وبيض وخبز، حي الثقبة` — eggs out of stock nearby → explained reroute
- `عسل وبيض، حي الثقبة` — no branch of ours covers both → **negotiation with the partner network → consent window → approve or decline**
- `عسل وحليب، حي الثقبة` — honey only in Jubail → long reroute, explained
- `two coffee and dates, Jubail` — English, word quantities
- `أبغى سوشي` — refused, not invented
- Import box: paste this site's own `partner-network.json` URL (or any
  store's `agent-network.json`) and negotiate with it
- 📊 Run the 100-order simulation; 🌐 toggle Arabic/English (top corner)

## Run / test

```bash
python3 -m http.server 8000   # then open http://localhost:8000
node test.js                  # 57 checks: parsing, routing, reroute,
                              # blocking, refusal, handoff, negotiation,
                              # consent gate, network import, actions.json,
                              # simulation determinism + assumptions
```

## Honest scope

Catalog (12 items), branches (3 + 2 partner) and prices are demo data
proving the agent flow; the simulation is a simulation; no customer or
revenue claims. The production system this models is Msar Pro
(msarpro.com). Next step: connect the same declared network + actions to
real store backends so partner negotiation settles against live stock.
