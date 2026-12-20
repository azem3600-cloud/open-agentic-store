# Open Store Agent — وكيل متجر مفتوح

An agentic website for a multi-branch store. Five cooperating agents run
entirely in the visitor's browser — no server, no API keys — and take a real
order in Arabic or English, then route it to the nearest branch that stocks
the full cart.

Built for the **Open Agentic Web Challenge** (Devpost). Submission deadline:
11 Jan 2027, 19:00 Asia/Riyadh. Prizes $5,000 / $3,000 / $2,000.

## The agent network

Declared in [`agent-network.json`](agent-network.json), executed by
[`agent-runtime.js`](agent-runtime.js), presented in [`index.html`](index.html).
The UI highlights which agents handled each message.

| Agent | Job |
|---|---|
| `reception` | Greets in Arabic/English, detects language, routes each message |
| `catalog` | Matches items against the real catalog only — refuses unknown items instead of inventing items or prices |
| `cart` | Builds the cart, merges repeats, confirms line totals |
| `branch-router` | Picks the nearest branch stocking the **full** cart; explains reroutes; flags items no single branch covers |
| `delivery` | Quotes fee + ETA, confirms with an order number, hands off to a human with the cart summary on request |

## Try it

Open `index.html` from any static host (or `python3 -m http.server` here):

- `٢ حليب وبيض وخبز، حي الثقبة` — Arabic order, Arabic-Indic digits, district in one message
- `two coffee and dates, Jubail` — English order, word quantities
- `عسل وحليب، حي الثقبة` — honey is stocked only in Jubail, so the router reroutes and says why
- `عسل وبيض، حي الثقبة` — no single branch covers both: warned, confirmation blocked
- `أبغى موظف` — human handoff with cart summary
- then `أكد` / `confirm` to place the order

## Tests

`node test.js` — 16 checks over parsing (Arabic/English, digits and number
words), totals, routing, reroute, missing-stock blocking, handoff. All passing
as of 2026-12-19.

## Honest scope

Catalog (10 items) and branches (3) are demo data to prove the agent flow.
The same agent network maps onto a real multi-branch store backend
(catalog/stock APIs, WhatsApp ordering) — that production system is what
inspired this entry. No customer or revenue claims are made.

## Still needed before submission

1. Publish the folder on a public static URL (GitHub Pages) and verify
   `agent-network.json` is reachable there.
2. Record the <2-minute YouTube demo with voiceover (script below).
3. Screenshots for Devpost.
4. Team: add the second team member as the prize recipient representative
   (with his consent) and prepare W-8BEN.

## 2-minute demo script (voiceover)

1. (0:00) "This is Open Store Agent — a store website that is itself a
   network of five agents, declared in one JSON file and running entirely
   in your browser."
2. (0:20) Type the Arabic order. "I order in Arabic, with Arabic numerals
   and my district in one message. Watch the agents light up: reception,
   catalog, cart, branch-router, delivery."
3. (0:50) "The catalog agent only answers from the real catalog — ask for
   sushi and it refuses rather than inventing a price."
4. (1:10) Honey reroute. "Honey is stocked only in Jubail. My district
   branch can't cover the cart, so the router reroutes — and explains why."
5. (1:35) Confirm. "One word confirms: order number, branch, fee, total,
   ETA. And any time, 'I want a human' hands off with the cart summary."
6. (1:55) "Five agents, two languages, zero servers. That's an open
   agentic store."
