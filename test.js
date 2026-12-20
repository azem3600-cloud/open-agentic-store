const A = require("./agent-runtime.js");
let pass = 0, fail = 0;
function check(name, cond, extra) {
  if (cond) { pass++; console.log("PASS", name); }
  else { fail++; console.log("FAIL", name, extra || ""); }
}

// 1. Arabic order with Arabic-Indic digit + district in one message
let s = A.createSession();
let r = A.handle(s, "٢ حليب وبيض وخبز، حي الثقبة");
check("ar order parsed 3 items", s.cart.length === 3, JSON.stringify(s.cart.map(c=>c.item.id)));
check("milk qty 2", s.cart.find(c=>c.item.id==="milk-1l").qty === 2);
check("routed khobar-north", r.reply.includes("الخبر الشمالي"), r.reply);
check("total 15+18.95+2+12=47.95", r.reply.includes("47.95"), r.reply);

// 2. Confirm places order and clears cart
r = A.handle(s, "أكد");
check("order confirmed", !!r.order && r.order.branch === "khobar-north", r.reply);
check("cart cleared", s.cart.length === 0);

// 3. English order, word quantity
s = A.createSession();
r = A.handle(s, "two coffee and dates, Jubail");
check("en parsed", s.cart.length === 2 && s.cart[0].qty === 2, r.reply);
check("jubail branch", r.reply.includes("Jubail"), r.reply);

// 4. No invented items
s = A.createSession();
r = A.handle(s, "أبغى سوشي وبيتزا");
check("unknown items refused", s.cart.length === 0 && r.reply.includes("ما أخترع"), r.reply);

// 5. Reroute: honey only in Jubail, customer in Thuqb -> rerouted with note
s = A.createSession();
r = A.handle(s, "عسل وحليب، حي الثقبة");
check("rerouted to jubail", r.reply.includes("الجبيل") && r.reply.includes("وجّهت"), r.reply);

// 6. Missing everywhere single-branch: honey(jubail)+eggs(khobar/dammam) from Thuqb
s = A.createSession();
r = A.handle(s, "عسل وبيض، حي الثقبة");
check("missing warned", r.reply.includes("غير متوفر"), r.reply);
r = A.handle(s, "أكد");
check("confirm blocked when missing", !r.order && r.reply.includes("ما أقدر أكد"), r.reply);

// 7. Human handoff
r = A.handle(s, "أبغى موظف");
check("handoff", r.handoff === true, r.reply);

// 8. Greeting lists catalog, no cart
s = A.createSession();
r = A.handle(s, "مرحبا");
check("greeting catalog", r.reply.includes("حليب") && s.cart.length === 0, r.reply);

// 9. Ask district when missing, then supply it
s = A.createSession();
r = A.handle(s, "٣ مياه");
check("asks district", r.reply.includes("لأي حي"), r.reply);
r = A.handle(s, "الفيصلية");
check("dammam routed, total 42+15=57", r.reply.includes("57.00"), r.reply);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
