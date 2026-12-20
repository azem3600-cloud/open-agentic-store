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
check("order confirmed with number", s.confirmed && /^OSA-\d+$/.test(s.orderNo), s.orderNo);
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

console.log("\n" + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
