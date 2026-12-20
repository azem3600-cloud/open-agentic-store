/* Open Store Agent — in-browser agent runtime (no server, no API keys).
   Five cooperating agents: reception, catalog, cart, branch-router, delivery.
   Catalog answers come only from CATALOG below — the agents never invent
   items or prices. Works in the browser and in Node (for tests). */
(function (root) {
  "use strict";

  var BRANCHES = [
    { id: "khobar-north", nameAr: "فرع الخبر الشمالي", nameEn: "Khobar North",
      areas: ["العقربية", "الثقبة", "الخبر الشمالية", "aqrabiyah", "thuqb", "north khobar"],
      deliveryFee: 12, etaMin: 35 },
    { id: "dammam-center", nameAr: "فرع الدمام المركزي", nameEn: "Dammam Center",
      areas: ["الفيصلية", "الشاطئ", "الدمام", "faisaliyah", "shati", "dammam"],
      deliveryFee: 15, etaMin: 45 },
    { id: "jubail", nameAr: "فرع الجبيل", nameEn: "Jubail",
      areas: ["الجبيل", "الفناتير", "jubail", "fanateer"],
      deliveryFee: 10, etaMin: 30 }
  ];

  /* price in SAR. stock = branch ids that carry the item. */
  var CATALOG = [
    { id: "milk-1l", ar: "حليب طازج ١ لتر", en: "Fresh Milk 1L", price: 7.5,
      keys: ["حليب", "milk"], stock: ["khobar-north", "dammam-center", "jubail"] },
    { id: "eggs-30", ar: "بيض ٣٠ حبة", en: "Eggs 30 pcs", price: 18.95,
      keys: ["بيض", "eggs", "egg"], stock: ["khobar-north", "dammam-center"] },
    { id: "bread", ar: "خبز عربي", en: "Arabic Bread", price: 2.0,
      keys: ["خبز", "bread"], stock: ["khobar-north", "dammam-center", "jubail"] },
    { id: "rice-5kg", ar: "أرز بسمتي ٥ كجم", en: "Basmati Rice 5kg", price: 42.0,
      keys: ["ارز", "أرز", "رز", "rice"], stock: ["dammam-center", "jubail"] },
    { id: "dates-1kg", ar: "تمر سكري ١ كجم", en: "Sukkari Dates 1kg", price: 35.0,
      keys: ["تمر", "dates"], stock: ["khobar-north", "jubail"] },
    { id: "coffee-500", ar: "قهوة عربية ٥٠٠ جم", en: "Arabic Coffee 500g", price: 28.5,
      keys: ["قهوة", "قهوه", "coffee"], stock: ["khobar-north", "dammam-center", "jubail"] },
    { id: "water-24", ar: "مياه ٢٤ قارورة", en: "Water 24 bottles", price: 14.0,
      keys: ["مياه", "ماء", "موية", "water"], stock: ["khobar-north", "dammam-center", "jubail"] },
    { id: "chicken-1kg", ar: "دجاج مبرد ١ كجم", en: "Chilled Chicken 1kg", price: 21.75,
      keys: ["دجاج", "chicken"], stock: ["khobar-north", "dammam-center"] },
    { id: "tomato-1kg", ar: "طماطم ١ كجم", en: "Tomatoes 1kg", price: 6.25,
      keys: ["طماطم", "tomato"], stock: ["khobar-north", "dammam-center", "jubail"] },
    { id: "honey-500", ar: "عسل طبيعي ٥٠٠ جم", en: "Natural Honey 500g", price: 65.0,
      keys: ["عسل", "honey"], stock: ["jubail"] }
  ];

  var AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";
  var AR_WORDS = { "واحد": 1, "واحدة": 1, "اثنين": 2, "اثنان": 2, "ثلاثة": 3,
    "ثلاث": 3, "اربعة": 4, "أربعة": 4, "خمسة": 5, "خمس": 5, "ستة": 6,
    "سبعة": 7, "ثمانية": 8, "تسعة": 9, "عشرة": 10, "one": 1, "two": 2,
    "three": 3, "four": 4, "five": 5 };

  function normalize(s) {
    return String(s || "").toLowerCase()
      .replace(/[٠-٩]/g, function (d) { return AR_DIGITS.indexOf(d); })
      .replace(/[إأآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي")
      .replace(/[ً-ٰٟ]/g, "").trim();
  }
  function isArabic(s) { return /[؀-ۿ]/.test(s || ""); }
  function money(n) { return (Math.round(n * 100) / 100).toFixed(2); }

  /* --- Catalog agent: match items mentioned in free text, with quantities --- */
  function parseItems(text) {
    var t = " " + normalize(text) + " ";
    var found = [];
    CATALOG.forEach(function (item) {
      var hit = null;
      item.keys.forEach(function (k) {
        var nk = normalize(k);
        var idx = t.indexOf(nk);
        if (idx >= 0 && (!hit || idx < hit.idx)) hit = { idx: idx, key: nk };
      });
      if (!hit) return;
      var qty = 1;
      var before = t.slice(Math.max(0, hit.idx - 14), hit.idx);
      var m = before.match(/(\d+)\s*(?:x|×)?\s*$/);
      if (m) qty = parseInt(m[1], 10);
      else {
        Object.keys(AR_WORDS).forEach(function (w) {
          if (before.indexOf(normalize(w)) >= 0) qty = AR_WORDS[w];
        });
      }
      if (qty > 0 && qty <= 99) found.push({ item: item, qty: qty, at: hit.idx });
    });
    return found.sort(function (a, b) { return a.at - b.at; });
  }

  /* --- Branch-router agent: nearest branch that stocks the whole cart --- */
  function routeBranch(cartItems, areaText) {
    var t = normalize(areaText || "");
    var home = null;
    BRANCHES.forEach(function (b) {
      b.areas.forEach(function (a) { if (t.indexOf(normalize(a)) >= 0) home = b; });
    });
    var ordered = home ? [home].concat(BRANCHES.filter(function (b) { return b !== home; }))
                       : BRANCHES.slice();
    for (var i = 0; i < ordered.length; i++) {
      var b = ordered[i];
      var missing = cartItems.filter(function (c) { return c.item.stock.indexOf(b.id) < 0; });
      if (!missing.length) return { branch: b, missing: [], home: home, rerouted: !!home && b !== home };
    }
    /* No single branch stocks everything: pick the home/nearest branch and
       report exactly which items it lacks instead of silently dropping them. */
    var best = ordered[0];
    return { branch: best, home: home, rerouted: false,
      missing: cartItems.filter(function (c) { return c.item.stock.indexOf(best.id) < 0; }) };
  }

  function createSession() {
    return { cart: [], area: null, lang: "ar", step: "greet", orderNo: null };
  }

  function cartLines(s, ar) {
    return s.cart.map(function (c) {
      return "• " + (ar ? c.item.ar : c.item.en) + " × " + c.qty +
             " = " + money(c.item.price * c.qty) + (ar ? " ريال" : " SAR");
    });
  }
  function subtotal(s) {
    return s.cart.reduce(function (sum, c) { return sum + c.item.price * c.qty; }, 0);
  }

  /* --- Reception agent: one entry point, routes between the other agents --- */
  function handle(session, rawText) {
    var text = String(rawText || "").trim();
    var ar = isArabic(text) || (session.lang === "ar" && !/[a-z]/i.test(text));
    session.lang = ar ? "ar" : "en";
    var t = normalize(text);
    var trace = ["reception"];

    if (/موظف|انسان|بشري|human|agent please|support/.test(t)) {
      trace.push("delivery");
      return { trace: trace, handoff: true, reply: ar
        ? "حوّلتك لموظف بشري مع ملخص سلتك (" + session.cart.length + " صنف). بيرد عليك هنا خلال دقائق."
        : "Handed you to a human with your cart summary (" + session.cart.length + " items). They will reply here shortly." };
    }

    if (/^(السلام|مرحبا|هلا|اهلا|hello|hi|hey)/.test(t) && !parseItems(text).length) {
      trace.push("catalog");
      return { trace: trace, reply: ar
        ? "أهلًا بك في المتجر المفتوح. اطلب بالعربية أو الإنجليزية، مثل: «٢ حليب وبيض وخبز، حي الثقبة». الكتالوج: " +
          CATALOG.map(function (i) { return i.ar + " (" + money(i.price) + " ر.س)"; }).join("، ")
        : "Welcome to the Open Store. Order in Arabic or English, e.g. \"2 milk and eggs, Thuqb district\". Catalog: " +
          CATALOG.map(function (i) { return i.en + " (" + money(i.price) + " SAR)"; }).join(", ") };
    }

    var items = parseItems(text);
    if (items.length) {
      trace.push("catalog", "cart");
      items.forEach(function (f) {
        var existing = session.cart.filter(function (c) { return c.item.id === f.item.id; })[0];
        if (existing) existing.qty += f.qty;
        else session.cart.push({ item: f.item, qty: f.qty });
      });
    }

    /* Area can arrive in the same message or a later one. */
    var probe = routeBranch(session.cart.length ? session.cart : [{ item: CATALOG[0] }], text);
    if (probe.home) session.area = text;

    if (!session.cart.length) {
      trace.push("catalog");
      return { trace: trace, reply: ar
        ? "ما لقيت صنفًا من الكتالوج في رسالتك، وما أخترع أصنافًا أو أسعارًا. جرّب: حليب، بيض، خبز، أرز، تمر، قهوة، مياه، دجاج، طماطم، عسل."
        : "No catalog item found in your message — I never invent items or prices. Try: milk, eggs, bread, rice, dates, coffee, water, chicken, tomatoes, honey." };
    }

    if (!session.area) {
      trace.push("branch-router");
      return { trace: trace, reply: (ar ? "سلتك:\n" : "Your cart:\n") +
        cartLines(session, ar).join("\n") + "\n" +
        (ar ? "المجموع " + money(subtotal(session)) + " ريال. لأي حي التوصيل؟ (مثال: الثقبة، الفيصلية، الجبيل)"
            : "Subtotal " + money(subtotal(session)) + " SAR. Which district is delivery to? (e.g. Thuqb, Faisaliyah, Jubail)") };
    }

    trace.push("branch-router", "delivery");
    var routed = routeBranch(session.cart, session.area);
    var b = routed.branch;
    var lines = cartLines(session, ar);
    var total = subtotal(session) + b.deliveryFee;

    if (/اكد|أكد|تاكيد|تأكيد|confirm|place order|اطلب/.test(t) && !items.length) {
      if (routed.missing.length) {
        return { trace: trace, reply: ar
          ? "ما أقدر أكد الطلب: " + routed.missing.map(function (c) { return c.item.ar; }).join("، ") +
            " غير متوفر في " + b.nameAr + ". احذفه أو غيّر الحي."
          : "Cannot confirm: " + routed.missing.map(function (c) { return c.item.en; }).join(", ") +
            " not stocked at " + b.nameEn + ". Remove it or change district." };
      }
      session.orderNo = "OSA-" + Math.floor(1000 + Math.random() * 9000);
      var done = { trace: trace, order: { no: session.orderNo, branch: b.id,
        total: money(total), etaMin: b.etaMin },
        reply: ar
          ? "تم تأكيد طلبك " + session.orderNo + " من " + b.nameAr + ".\n" + lines.join("\n") +
            "\nالتوصيل " + money(b.deliveryFee) + " ريال — الإجمالي " + money(total) +
            " ريال، يوصل خلال ~" + b.etaMin + " دقيقة."
          : "Order " + session.orderNo + " confirmed from " + b.nameEn + ".\n" + lines.join("\n") +
            "\nDelivery " + money(b.deliveryFee) + " SAR — total " + money(total) +
            " SAR, arriving in ~" + b.etaMin + " min." };
      session.cart = []; session.area = null;
      return done;
    }

    var note = "";
    if (routed.rerouted) note = ar
      ? "\nملاحظة: فرع حيّك ما عنده كل الأصناف، فوجّهت الطلب إلى " + b.nameAr + " لأنه يغطي السلة كاملة."
      : "\nNote: your district branch lacks some items, so I routed to " + b.nameEn + " which stocks the full cart.";
    if (routed.missing.length) note += ar
      ? "\nتنبيه: " + routed.missing.map(function (c) { return c.item.ar; }).join("، ") +
        " غير متوفر في " + b.nameAr + " — احذفه أو جرّب حيًا آخر."
      : "\nWarning: " + routed.missing.map(function (c) { return c.item.en; }).join(", ") +
        " not stocked at " + b.nameEn + " — remove it or try another district.";

    return { trace: trace, reply: (ar ? "سلتك:\n" : "Your cart:\n") + lines.join("\n") +
      "\n" + (ar ? "الفرع: " + b.nameAr + " — توصيل " + money(b.deliveryFee) +
                   " ريال، ~" + b.etaMin + " دقيقة. الإجمالي " + money(total) + " ريال. اكتب «أكد» لإتمام الطلب."
                 : "Branch: " + b.nameEn + " — delivery " + money(b.deliveryFee) +
                   " SAR, ~" + b.etaMin + " min. Total " + money(total) + " SAR. Type \"confirm\" to place the order.") + note };
  }

  var api = { BRANCHES: BRANCHES, CATALOG: CATALOG, normalize: normalize,
    parseItems: parseItems, routeBranch: routeBranch,
    createSession: createSession, handle: handle, subtotal: subtotal };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.OpenStoreAgent = api;
})(typeof window !== "undefined" ? window : globalThis);
