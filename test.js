const A = require("./agent-runtime.js");
let pass = 0, fail = 0;
function check(name, cond, extra) {
  if (cond) { pass++; console.log("PASS", name); }
  else { fail++; console.log("FAIL", name, extra || ""); }
}
// Arabic-Indic digits + district, eggs out of stock at nearest → reroute Dammam
let s = A.createSession();
let r = A.handle(s, "٢ حليب وبيض وخبز، حي الثقبة");
check("ar order 3 items", s.cart.length === 3, JSON.stringify(s.cart));
check("milk qty 2", s.cart.find(c => c.id === "milk").qty === 2);
check("district detected", s.district === "الثقبة");
check("rerouted to Dammam", r.route && r.route.rerouted && r.route.best.branch.id === "dammam");
check("reroute explained (eggs)", r.replies.join(" ").includes("بيض"));
check("agents lit", ["reception","catalog","cart","branch-router"].every(a => r.agents.includes(a)));
check("total 37.00", A.cartTotals(s.cart).subtotal === 37);
// Confirm
r = A.handle(s, "أكد");
check("order confirmed with number", s.confirmed && /^MSR-\d+$/.test(s.orderNo), s.orderNo);
check("delivery agent ran", r.agents.includes("delivery"));
// English word quantities
s = A.createSession(); r = A.handle(s, "two coffee and dates, Jubail");
check("en coffee qty 2", s.cart.find(c => c.id === "coffee").qty === 2);
check("en routed Jubail full", r.route.best.branch.id === "jubail" && !r.route.blocked);
// Honey only in Jubail → reroute from Thuqbah
s = A.createSession(); r = A.handle(s, "عسل وحليب، حي الثقبة");
check("honey reroutes to Jubail", r.route.rerouted && r.route.best.branch.id === "jubail");
// Honey + eggs: no single branch → blocked, confirm refused
s = A.createSession(); r = A.handle(s, "عسل وبيض، حي الثقبة");
check("uncovered cart blocked", r.route.blocked === true);
r = A.handle(s, "أكد");
check("blocked confirm refused", !s.confirmed);
// Unknown item refused, never invented
s = A.createSession(); r = A.handle(s, "أبغى سوشي");
check("sushi refused", r.refused === true && s.cart.length === 0);
// Human handoff with summary
s = A.createSession(); A.handle(s, "حليب، الثقبة"); r = A.handle(s, "أبغى موظف");
check("human handoff", r.handoff === true && r.replies.join(" ").includes("موظف"));
// Merge repeated items
s = A.createSession(); A.handle(s, "حليب، الثقبة"); A.handle(s, "٢ حليب، الثقبة");
check("merge repeats qty 3", s.cart.length === 1 && s.cart[0].qty === 3);
// Nearest full coverage, no reroute
s = A.createSession(); r = A.handle(s, "خبز وماء، حي الثقبة");
check("nearest full no reroute", !r.route.rerouted && r.route.best.branch.id === "thuqbab");
check("fee 10 eta set", r.route.best.fee === 10 && r.route.best.etaMin > 0);
// Arabic number words
s = A.createSession(); A.handle(s, "ثلاثة تمر، الدمام");
check("arabic word qty 3", s.cart.find(c => c.id === "dates").qty === 3);
// Coverage low-stock flag
let cov = A.coverage(A.branchById("thuqbab"), [{id:"oliveoil",qty:4}]);
check("low stock flagged", cov.full && cov.low.includes("oliveoil"));
// Empty confirm safe
s = A.createSession(); r = A.handle(s, "أكد");
check("empty confirm safe", !s.confirmed && r.replies.length > 0);
// Catalog/branches sanity
check("12 products", A.CATALOG.length === 12);
check("3 branches with stock", A.BRANCHES.every(b => Object.keys(b.stock).length === 12));


// ===== v2: cross-store negotiation + consent gate =====
const fs = require("fs");
// Blocked cart triggers negotiation with an offer, steps transcript present
s = A.createSession(); r = A.handle(s, "عسل وبيض، حي الثقبة");
check("v2 negotiation runs when blocked", !!r.negotiation && r.negotiation.steps.length >= 4);
check("v2 partner offer covers cart", !!r.negotiation.offer && r.negotiation.offer.total === 155, JSON.stringify(r.negotiation.offer));
check("v2 offer requires consent", r.negotiation.offer.consent_required === true && r.negotiation.offer.irreversible === true);
check("v2 pending consent set, not executed", !!s.pendingConsent && !s.confirmed && !s.partnerOrder);
// Generic confirm must NOT execute the cross-store order
r = A.handle(s, "أكد");
check("v2 confirm alone does not execute partner order", !s.confirmed && !s.partnerOrder && !!s.pendingConsent);
// Runtime gate: no consent flag -> refused
check("v2 execute without consent refused", A.executeCrossStore(s, {}).error === "consent-required");
check("v2 execute with consent:false refused", A.executeCrossStore(s, {consent:false}).ok === false);
// Explicit consent executes exactly once
r = A.handle(s, "أوافق على التنفيذ عند الشريك");
check("v2 consent executes partner order", s.confirmed && /^XSA-\d+$/.test(s.orderNo) && !!s.partnerOrder);
check("v2 consent consumed (no double execute)", A.executeCrossStore(s, {consent:true}).error === "no-pending-offer");
// Decline cancels, executes nothing
s = A.createSession(); A.handle(s, "عسل وبيض، حي الثقبة");
r = A.handle(s, "أرفض عرض الشريك");
check("v2 decline cancels offer", r.consentDeclined === true && !s.pendingConsent && !s.confirmed);
// English consent path
s = A.createSession(); r = A.handle(s, "honey and eggs, khobar");
check("v2 en negotiation offer", !!r.negotiation.offer);
r = A.handle(s, "approve partner");
check("v2 en consent executes", s.confirmed && /^XSA-/.test(s.orderNo));
// Partner also uncovered -> honest failure, no offer (honey qty 3 > partner stock 2, eggs force block)
let neg = A.negotiateCrossStore([{id:"honey",qty:3},{id:"eggs",qty:1}], "الثقبة");
check("v2 partner-uncovered honest, no offer", neg.offer === null && neg.reason === "partner-uncovered");
check("v2 negotiation transcript explains decline", neg.steps.some(st => st.status === "declined"));
// Unknown item to partner -> declined, no invented price
neg = A.negotiateCrossStore([{id:"sushi",qty:1}], "الثقبة");
check("v2 unknown item declined by partner", neg.offer === null && neg.reason === "unknown-items");
// Price delta is real partner pricing, not ours
neg = A.negotiateCrossStore([{id:"honey",qty:1},{id:"eggs",qty:1}], "الثقبة");
check("v2 partner subtotal uses partner prices", neg.offer.subtotal === 126 + 19);
check("v2 price delta vs ours", neg.offer.priceDeltaVsOurs === (145 - 138));
// ===== v2: import any store network =====
let partnerDoc = JSON.parse(fs.readFileSync(__dirname + "/partner-network.json", "utf8"));
let imp = A.importPartnerNetwork(partnerDoc);
check("v2 partner-network.json importable", !!imp.partner && imp.partner.branches.length === 2);
let ownDoc = JSON.parse(fs.readFileSync(__dirname + "/agent-network.json", "utf8"));
check("v2 our agent-network.json importable by others", !!A.importPartnerNetwork(ownDoc).partner);
check("v2 import rejects no-branches", A.importPartnerNetwork({name:"x",prices:{milk:1}}).error === "no-branches");
check("v2 import rejects no-prices", A.importPartnerNetwork({branches:[{stock:{milk:1}}]}).error === "no-prices");
check("v2 import rejects branch without stock",
  A.importPartnerNetwork({prices:{milk:1},branches:[{id:"b1"}]}).error === "branch-without-stock");
check("v2 imported partner negotiates", (() => {
  const n = A.negotiateCrossStore([{id:"honey",qty:1},{id:"eggs",qty:1}], "الثقبة", imp.partner);
  return !!n.offer && n.offer.total === 155; })());
// ===== v2: actions.json declaration =====
let actions = JSON.parse(fs.readFileSync(__dirname + "/actions.json", "utf8"));
let ids = actions.actions.map(a => a.id);
check("v2 actions.json declares 5 actions",
  ["order","quote","handoff","cross-store-quote","cross-store-order"].every(i => ids.includes(i)));
let xso = actions.actions.find(a => a.id === "cross-store-order");
check("v2 cross-store-order consent_required+irreversible", xso.consent_required === true && xso.irreversible === true);
check("v2 local actions need no consent",
  actions.actions.filter(a => a.id !== "cross-store-order").every(a => a.consent_required === false));
// ===== v2: simulation from the engine =====
let sim = A.simulate(100, 42);
check("v2 sim counts sum to 100", sim.direct + sim.rerouted + sim.partnerRescued + sim.blockedHonest === 100);
check("v2 sim deterministic per seed", JSON.stringify(A.simulate(100, 42).direct) === JSON.stringify(sim.direct)
  && A.simulate(100, 42).minutesSaved === sim.minutesSaved);
check("v2 sim minutes saved positive & consistent",
  sim.minutesSaved > 0 && Math.abs(sim.manualMinutes - sim.agentMinutes - sim.minutesSaved) < 0.11);
check("v2 sim cost from stated assumptions",
  Math.abs(sim.costSavedSAR - sim.minutesSaved * A.SIM_ASSUMPTIONS.staffCostPerMinSAR) < 0.02);
check("v2 sim has reroutes and honest blocks/rescues", sim.rerouted > 0 && (sim.partnerRescued + sim.blockedHonest) > 0);
check("v2 sim completed = direct+rerouted+rescued",
  sim.completedByAgents === sim.direct + sim.rerouted + sim.partnerRescued);
check("v2 version is 3.0.0", A.VERSION === "3.0.0" && ownDoc.version === "3.0.0" && actions.version === "3.0.0");

console.log("\n" + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
