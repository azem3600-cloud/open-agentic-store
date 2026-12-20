/* Open Store Agent — agent network runtime v2.0.0 — interop + consent + simulation
   Five cooperating agents, zero dependencies, runs in browser or Node.
   reception → catalog → cart → branch-router → delivery
   Every claim is grounded in catalog/stock data: unknown items are refused,
   never invented; routing explains itself; uncovered carts are blocked. */
(function (root) {
  "use strict";

  var CATALOG = [
    { id:"milk",    ar:"حليب طازج 1 لتر",      en:"Fresh Milk 1L",        price:7.5,  unit:"لتر",  cat:"ألبان",   emoji:"🥛", keys:["حليب","milk"] },
    { id:"eggs",    ar:"بيض بلدي 30 حبة",     en:"Farm Eggs 30pc",       price:18,   unit:"طبق",  cat:"ألبان",   emoji:"🥚", keys:["بيض","eggs","egg"] },
    { id:"bread",   ar:"خبز بر بلدي",          en:"Whole Wheat Bread",    price:4,    unit:"كيس",  cat:"مخبز",    emoji:"🍞", keys:["خبز","bread"] },
    { id:"coffee",  ar:"قهوة عربية 500غ",      en:"Arabic Coffee 500g",   price:42,   unit:"كيس",  cat:"قهوة",    emoji:"☕", keys:["قهوة","قهوه","coffee"] },
    { id:"dates",   ar:"تمر سكري 1 كجم",       en:"Sukkari Dates 1kg",    price:35,   unit:"علبة", cat:"تمور",    emoji:"🌴", keys:["تمر","dates","date"] },
    { id:"honey",   ar:"عسل سدر طبيعي 500غ",   en:"Sidr Honey 500g",      price:120,  unit:"برطمان",cat:"عسل",    emoji:"🍯", keys:["عسل","honey"] },
    { id:"rice",    ar:"أرز بسمتي 5 كجم",      en:"Basmati Rice 5kg",     price:48,   unit:"كيس",  cat:"مواد غذائية",emoji:"🍚",keys:["أرز","ارز","rice"] },
    { id:"chicken", ar:"دجاج مبرد كامل",       en:"Chilled Whole Chicken",price:22,   unit:"حبة",  cat:"لحوم",    emoji:"🍗", keys:["دجاج","chicken"] },
    { id:"water",   ar:"مياه معدنية 24×330مل", en:"Mineral Water 24×330ml",price:9,   unit:"كرتون",cat:"مشروبات", emoji:"💧", keys:["ماء","مياه","موية","water"] },
    { id:"cheese",  ar:"جبن قشقوان 400غ",      en:"Kashkaval Cheese 400g",price:26,   unit:"قطعة", cat:"ألبان",   emoji:"🧀", keys:["جبن","cheese"] },
    { id:"oliveoil",ar:"زيت زيتون بكر 750مل",  en:"Virgin Olive Oil 750ml",price:38,  unit:"قارورة",cat:"مواد غذائية",emoji:"🫒",keys:["زيت زيتون","olive oil","زيت"] },
    { id:"tea",     ar:"شاي أحمر 100 كيس",     en:"Black Tea 100 bags",   price:14,   unit:"علبة", cat:"قهوة",    emoji:"🍵", keys:["شاي","tea"] }
  ];

  var BRANCHES = [
    { id:"thuqbab", ar:"فرع الثقبة", en:"Al Thuqbah", city:"الخبر", x:38, y:62, color:"#159FC6",
      hours:"24 ساعة", drivers:6, prepMin:12,
      stock:{milk:24,eggs:0,bread:40,coffee:12,dates:18,honey:0,rice:9,chicken:14,water:60,cheese:7,oliveoil:5,tea:20},
      dist:{"الثقبة":1.2,"العقربية":3.4,"الخبر":2.1,"الدمام":14,"الجبيل":82,"khobar":2.1,"dammam":14,"jubail":82} },
    { id:"dammam", ar:"فرع الدمام", en:"Dammam", city:"الدمام", x:30, y:34, color:"#73AE46",
      hours:"6ص – 2ص", drivers:9, prepMin:15,
      stock:{milk:30,eggs:22,bread:35,coffee:8,dates:25,honey:0,rice:16,chicken:20,water:80,cheese:11,oliveoil:9,tea:14},
      dist:{"الثقبة":14,"العقربية":11,"الخبر":12,"الدمام":2.4,"الجبيل":88,"khobar":12,"dammam":2.4,"jubail":88} },
    { id:"jubail", ar:"فرع الجبيل", en:"Jubail", city:"الجبيل", x:72, y:16, color:"#F5A126",
      hours:"6ص – 12ص", drivers:4, prepMin:18,
      stock:{milk:10,eggs:0,bread:15,coffee:20,dates:30,honey:14,rice:7,chicken:0,water:40,cheese:0,oliveoil:12,tea:18},
      dist:{"الثقبة":82,"العقربية":85,"الخبر":80,"الدمام":88,"الجبيل":1.8,"khobar":80,"dammam":88,"jubail":1.8} }
  ];

  var DISTRICTS = ["الثقبة","العقربية","الخبر","الدمام","الجبيل","khobar","dammam","jubail"];
  var NUM_AR = {"واحد":1,"واحده":1,"اثنين":2,"اثنتين":2,"ثنين":2,"ثلاثه":3,"ثلاث":3,"اربعه":4,"اربعة":4,"أربع":4,"خمسه":5,"خمس":5,"سته":6,"سبعه":7,"ثمانيه":8,"تسعه":9,"عشره":10};
  var NUM_EN = {one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,a:1,an:1};

  function norm(s){return String(s||"").toLowerCase().replace(/[٠-٩]/g,function(d){return "٠١٢٣٤٥٦٧٨٩".indexOf(d);}).replace(/[ً-ٰٟ]/g,"").replace(/إ|أ|آ/g,"ا").replace(/ة/g,"ه").replace(/ى/g,"ي");}
  function detectLang(t){return /[\u0600-\u06FF]/.test(t)?"ar":"en";}
  function itemById(id){for(var i=0;i<CATALOG.length;i++)if(CATALOG[i].id===id)return CATALOG[i];return null;}
  function branchById(id){for(var i=0;i<BRANCHES.length;i++)if(BRANCHES[i].id===id)return BRANCHES[i];return null;}
  function money(n){return (Math.round(n*100)/100).toFixed(2);}

  function parseOrder(text){
    var t=" "+norm(text)+" ", found=[];
    CATALOG.forEach(function(it){
      it.keys.forEach(function(k){
        var nk=norm(k), idx=t.indexOf(nk);
        if(idx<0)return;
        if(found.some(function(f){return f.id===it.id;}))return;
        var before=t.slice(Math.max(0,idx-14),idx), qty=1, m;
        if((m=before.match(/(\d+)\s*$/)))qty=parseInt(m[1],10);
        else{var words=before.trim().split(/\s+/);var last=words[words.length-1];
          if(NUM_AR[last])qty=NUM_AR[last];else if(NUM_EN[last])qty=NUM_EN[last];}
        found.push({id:it.id,qty:Math.max(1,Math.min(99,qty))});
      });
    });
    var district=null;
    DISTRICTS.forEach(function(d){if(t.indexOf(norm(d))>=0&&!district)district=d;});
    return {items:found,district:district};
  }

  function coverage(branch,cart){
    var missing=[],low=[];
    cart.forEach(function(line){
      var s=branch.stock[line.id]||0;
      if(s<line.qty)missing.push({id:line.id,need:line.qty,have:s});
      else if(s-line.qty<=2)low.push(line.id);
    });
    return {full:missing.length===0,missing:missing,low:low};
  }

  function route(cart,district){
    if(!cart.length)return null;
    var scored=BRANCHES.map(function(b){
      var cov=coverage(b,cart);
      var d=district&&b.dist[district]!=null?b.dist[district]:null;
      var fee=d==null?null:(d<=5?10:d<=20?18:45);
      var eta=d==null?null:Math.round(b.prepMin+d*2.2);
      return {branch:b,coverage:cov,distanceKm:d,fee:fee,etaMin:eta,
        score:(cov.full?0:1000)+(d==null?50:d)};
    }).sort(function(a,b){return a.score-b.score;});
    var best=scored[0];
    var nearest=scored.slice().sort(function(a,b){
      return (a.distanceKm==null?999:a.distanceKm)-(b.distanceKm==null?999:b.distanceKm);})[0];
    return {best:best,all:scored,nearest:nearest,
      rerouted:!!(best.coverage.full&&nearest.branch.id!==best.branch.id),
      blocked:!best.coverage.full};
  }

  function createSession(){
    return {cart:[],district:null,lang:"ar",orderNo:null,confirmed:false,log:[],pendingConsent:null,partnerOrder:null,partner:null};
  }

  function cartTotals(cart){
    var subtotal=0,count=0;
    cart.forEach(function(l){subtotal+=itemById(l.id).price*l.qty;count+=l.qty;});
    return {subtotal:subtotal,count:count};
  }

  function handle(session,text){
    var lang=detectLang(text); session.lang=lang;
    var t=norm(text), agents=["reception"], replies=[];
    function say(ar,en){replies.push(lang==="ar"?ar:en);}

    /* Cross-store execution is irreversible on ANOTHER store's network:
       it only runs after explicit consent. "confirm" alone never triggers it. */
    if(/اوافق|موافق على|نفذ عند الشريك|approve partner|consent|execute partner/.test(t)){
      agents.push("branch-router","delivery");
      var ex=executeCrossStore(session,{consent:true});
      if(ex.ok){
        say("بموافقتك الصريحة نُفّذ الطلب عند المتجر الشريك "+ex.order.partnerNameAr+" — رقم الطلب "+ex.order.orderNo+"، الإجمالي "+money(ex.order.total)+" ر.س، التوصيل "+ex.order.etaMin+" دقيقة تقريبًا.",
            "With your explicit consent, the order was placed on the partner store "+ex.order.partnerNameEn+" — order "+ex.order.orderNo+", total "+money(ex.order.total)+" SAR, ETA ~"+ex.order.etaMin+" min.");
      }else{
        say("ما فيه عرض شريك بانتظار موافقتك حاليًا.","There is no partner offer waiting for your consent right now.");
      }
      return finish(session,agents,replies,{crossStore:ex});
    }
    if(session.pendingConsent&&/ارفض|الغاء|الغ|decline|cancel partner/.test(t)){
      agents.push("branch-router");
      session.pendingConsent=null;
      say("تمام، ألغيت عرض المتجر الشريك. ما نُفّذ أي طلب خارجي.","Done — partner offer cancelled. No external order was placed.");
      return finish(session,agents,replies,{consentDeclined:true});
    }
    if(/موظف|انسان|بشري|human|support/.test(t)){
      agents.push("delivery");
      var tot=cartTotals(session.cart);
      say("حوّلتك لموظف بشري مع ملخص سلتك ("+tot.count+" منتج، "+money(tot.subtotal)+" ر.س). بيرد عليك خلال دقائق.",
          "Handed you to a human with your cart summary ("+tot.count+" items, "+money(tot.subtotal)+" SAR). Reply within minutes.");
      return finish(session,agents,replies,{handoff:true});
    }
    if(/اكد|تاكيد|confirm|اطلب|checkout/.test(t)){
      agents.push("branch-router","delivery");
      var r=route(session.cart,session.district);
      if(!session.cart.length){say("سلتك فاضية — قل لي وش تحتاج أولًا.","Your cart is empty — tell me what you need first.");}
      else if(r.blocked){
        var neg=negotiateCrossStore(session.cart,session.district,session.partner);
        if(neg.offer){session.pendingConsent=neg.offer;
          say("ما أقدر أكّد من فروعنا، لكن وكيل التوجيه فاوض شبكة المتجر الشريك "+neg.offer.partnerNameAr+": يقدر يغطي سلتك كاملة بإجمالي "+money(neg.offer.total)+" ر.س وتوصيل "+neg.offer.etaMin+" دقيقة. هذا طلب على متجر آخر ولا يُنفّذ إلا بموافقتك الصريحة — اضغط «أوافق» أو قلها.",
              "I can't confirm from our branches, but the router negotiated with partner store "+neg.offer.partnerNameEn+": full cart covered, total "+money(neg.offer.total)+" SAR, ETA "+neg.offer.etaMin+" min. This places an order on another store and only runs with your explicit consent — press Approve or say it.");
        }else{say("ما أقدر أكّد: ما فيه فرع عندنا ولا عند الشريك يغطي سلتك كاملة. عدّل السلة أو قسّم الطلب.","I can't confirm: neither our branches nor the partner cover your full cart. Adjust it or split the order.");}
        return finish(session,agents,replies,{route:r,negotiation:neg});
      }
      else{
        session.confirmed=true;
        session.orderNo="OSA-"+Math.floor(1000+Math.random()*9000);
        say("تم تأكيد طلبك "+session.orderNo+" من "+r.best.branch.ar+" — التوصيل "+(r.best.etaMin?r.best.etaMin+" دقيقة تقريبًا":"قريبًا")+"، الرسوم "+(r.best.fee!=null?r.best.fee+" ر.س":"تُحسب عند التأكيد")+".",
            "Order "+session.orderNo+" confirmed from "+r.best.branch.en+" — ETA "+(r.best.etaMin?r.best.etaMin+" min":"soon")+", fee "+(r.best.fee!=null?r.best.fee+" SAR":"calculated on confirmation")+".");
      }
      return finish(session,agents,replies,{route:r});
    }
    if(/سوشي|sushi|بيتزا|pizza|برجر|burger/.test(t)){
      agents.push("catalog");
      say("هذا المنتج مو موجود في كتالوجنا، وما أخترع منتجات أو أسعار. المتوفر: "+CATALOG.slice(0,6).map(function(i){return i.ar;}).join("، ")+"…",
          "That item isn't in our catalog, and I don't invent items or prices. Available: "+CATALOG.slice(0,6).map(function(i){return i.en;}).join(", ")+"…");
      return finish(session,agents,replies,{refused:true});
    }

    var parsed=parseOrder(text);
    if(parsed.district)session.district=parsed.district;
    if(parsed.items.length){
      agents.push("catalog","cart");
      parsed.items.forEach(function(p){
        var line=session.cart.filter(function(l){return l.id===p.id;})[0];
        if(line)line.qty+=p.qty;else session.cart.push({id:p.id,qty:p.qty});
      });
      var tot2=cartTotals(session.cart);
      say("أضفت: "+parsed.items.map(function(p){return p.qty+"× "+itemById(p.id).ar;}).join("، ")+". مجموع السلة "+money(tot2.subtotal)+" ر.س.",
          "Added: "+parsed.items.map(function(p){return p.qty+"× "+itemById(p.id).en;}).join(", ")+". Cart total "+money(tot2.subtotal)+" SAR.");
    }
    var r2=route(session.cart,session.district), negotiation=null;
    if(r2&&session.cart.length){
      agents.push("branch-router");
      if(r2.blocked){
        var miss=r2.best.coverage.missing.map(function(m){return itemById(m.id).ar;}).join("، ");
        var neg2=negotiateCrossStore(session.cart,session.district,session.partner);
        negotiation=neg2;
        if(neg2.offer){session.pendingConsent=neg2.offer;
          say("تنبيه مخزون: ما فيه فرع عندنا يغطي سلتك كاملة (الناقص: "+miss+"). فاوض وكيل التوجيه شبكة "+neg2.offer.partnerNameAr+" ولقى تغطية كاملة: إجمالي "+money(neg2.offer.total)+" ر.س، توصيل "+neg2.offer.etaMin+" دقيقة. التنفيذ على متجر آخر يحتاج موافقتك الصريحة أولًا.",
              "Stock alert: no branch of ours covers your full cart (missing: "+miss+"). The router negotiated with "+neg2.offer.partnerNameEn+" and found full coverage: total "+money(neg2.offer.total)+" SAR, ETA "+neg2.offer.etaMin+" min. Placing it on another store needs your explicit consent first.");
        }else{
          say("تنبيه مخزون: ما فيه فرع عندنا ولا عند الشريك يغطي سلتك كاملة (الناقص: "+miss+"). ما بقسّم طلبك بصمت — عدّل السلة.",
              "Stock alert: neither our branches nor the partner cover your full cart (missing: "+miss+"). I won't silently split your order — adjust the cart.");
        }
      }else if(r2.rerouted){
        var why=r2.nearest.coverage.missing.map(function(m){return itemById(m.id).ar+(m.have===0?" (نافد)":" (بقي "+m.have+")");}).join("، ");
        say("وجّهت طلبك إلى "+r2.best.branch.ar+" ("+r2.best.distanceKm+" كم) بدل "+r2.nearest.branch.ar+" الأقرب، لأن عنده نقص: "+why+". التوصيل "+r2.best.etaMin+" دقيقة، الرسوم "+r2.best.fee+" ر.س.",
            "Routed to "+r2.best.branch.en+" ("+r2.best.distanceKm+" km) instead of nearer "+r2.nearest.branch.en+", which lacks: "+why+". ETA "+r2.best.etaMin+" min, fee "+r2.best.fee+" SAR.");
      }else if(session.district){
        say("طلبك من "+r2.best.branch.ar+" ("+r2.best.distanceKm+" كم) — يغطي سلتك كاملة. التوصيل "+r2.best.etaMin+" دقيقة، الرسوم "+r2.best.fee+" ر.س. قل «أكد» للإتمام.",
            "Your order ships from "+r2.best.branch.en+" ("+r2.best.distanceKm+" km) — full cart in stock. ETA "+r2.best.etaMin+" min, fee "+r2.best.fee+" SAR. Say \"confirm\" to finish.");
      }else{
        say("في أي حي أنت؟ عشان أوجّهك لأقرب فرع يغطي سلتك.","Which district are you in? So I route you to the nearest branch covering your cart.");
      }
    }
    if(!replies.length){
      say("أهلًا! أنا شبكة وكلاء المتجر. قل طلبك وحيّك، مثل: «٢ حليب وبيض، حي الثقبة».",
          "Hi! I'm the store's agent network. Tell me your order and district, e.g. \"two coffee and dates, Jubail\".");
    }
    return finish(session,agents,replies,{route:r2,parsed:parsed,negotiation:negotiation});
  }

  function finish(session,agents,replies,extra){
    var out={agents:agents,replies:replies,cart:session.cart.slice(),
      totals:cartTotals(session.cart),district:session.district,
      confirmed:session.confirmed,orderNo:session.orderNo};
    if(extra)for(var k in extra)out[k]=extra[k];
    session.log.push(out);
    return out;
  }


  /* ============ v2: cross-store interop, consent gate, simulation ============ */

  /* Partner store: a SECOND declared agent network (partner-network.json).
     Its branches/prices differ from ours, so negotiation is a real check,
     not a copy of our own routing. */
  var PARTNER = {
    name:"wadi-foods-partner", version:"2.0.0",
    nameAr:"متجر وادي الأغذية (شريك)", nameEn:"Wadi Foods (partner store)",
    agents:["reception","catalog","cart","branch-router","delivery"],
    prices:{milk:8,eggs:19,bread:4.5,coffee:45,dates:37,honey:126,rice:51,chicken:24,water:10,cheese:28,oliveoil:41,tea:15},
    branches:[
      { id:"wadi-khobar", ar:"وادي الأغذية — الكورنيش", en:"Wadi Foods — Corniche", city:"الخبر",
        x:52, y:52, color:"#ff8fab", hours:"7ص – 1ص", drivers:5, prepMin:14,
        stock:{milk:18,eggs:18,bread:22,coffee:6,dates:12,honey:2,rice:8,chicken:10,water:44,cheese:4,oliveoil:2,tea:11},
        dist:{"الثقبة":4.5,"العقربية":6,"الخبر":3,"الدمام":16,"الجبيل":84,"khobar":3,"dammam":16,"jubail":84} },
      { id:"wadi-dammam", ar:"وادي الأغذية — الشاطئ", en:"Wadi Foods — Al Shati", city:"الدمام",
        x:22, y:22, color:"#c792ea", hours:"7ص – 12ص", drivers:7, prepMin:16,
        stock:{milk:26,eggs:25,bread:30,coffee:10,dates:16,honey:0,rice:14,chicken:16,water:70,cheese:12,oliveoil:8,tea:16},
        dist:{"الثقبة":17,"العقربية":14,"الخبر":15,"الدمام":3.2,"الجبيل":86,"khobar":15,"dammam":3.2,"jubail":86} }
    ]
  };

  function partnerCoverage(branch,cart){
    var missing=[];
    cart.forEach(function(line){
      var s=(branch.stock&&branch.stock[line.id])||0;
      if(s<line.qty)missing.push({id:line.id,need:line.qty,have:s});
    });
    return {full:missing.length===0,missing:missing};
  }
  function feeFor(d){return d==null?null:(d<=5?10:d<=20?18:45);}

  /* Negotiation = inquiry only. It never places an order; it returns a
     step-by-step transcript plus an offer that requires consent. */
  function negotiateCrossStore(cart,district,partner){
    partner=partner||PARTNER;
    var steps=[], pAr=partner.nameAr||partner.name, pEn=partner.nameEn||partner.name;
    function step(from,to,action,ar,en,status){steps.push({from:from,to:to,action:action,ar:ar,en:en,status:status||"ok"});}
    if(!cart||!cart.length)return {steps:steps,offer:null,reason:"empty-cart"};
    step("branch-router","partner:reception","cross-store-quote-request",
      "وكيل التوجيه عندنا يسأل شبكة «"+pAr+"»: هل تقدرون تغطون سلة من "+cart.length+" منتجات؟",
      "Our branch-router asks the "+pEn+" network: can you cover a "+cart.length+"-item cart?");
    step("partner:reception","partner:catalog","message-routing",
      "استقبال الشريك يمرر الطلب لوكيل الكتالوج عنده للتحقق من المنتجات والأسعار.",
      "Partner reception routes the request to its catalog agent to verify items and prices.");
    var unknown=cart.filter(function(l){return !itemById(l.id)||partner.prices[l.id]==null;});
    if(unknown.length){
      step("partner:catalog","branch-router","quote-declined",
        "كتالوج الشريك يرفض: منتجات غير معروفة عنده ("+unknown.map(function(l){return l.id;}).join("، ")+") — لا أسعار مخترعة.",
        "Partner catalog declines: unknown items ("+unknown.map(function(l){return l.id;}).join(", ")+") — no invented prices.","declined");
      return {steps:steps,offer:null,reason:"unknown-items"};
    }
    var scored=partner.branches.map(function(b){
      var cov=partnerCoverage(b,cart);
      var d=district&&b.dist&&b.dist[district]!=null?b.dist[district]:null;
      return {branch:b,coverage:cov,distanceKm:d,fee:feeFor(d),
        etaMin:d==null?null:Math.round((b.prepMin||15)+d*2.2),
        score:(cov.full?0:1000)+(d==null?50:d)};
    }).sort(function(a,b){return a.score-b.score;});
    scored.forEach(function(sc){
      if(sc.coverage.full){
        step("partner:branch-router","branch-router","branch-quote",
          "فرع الشريك «"+sc.branch.ar+"» يغطي السلة كاملة"+(sc.distanceKm!=null?" على بعد "+sc.distanceKm+" كم، توصيل "+sc.etaMin+" دقيقة":"")+".",
          "Partner branch "+sc.branch.en+" covers the full cart"+(sc.distanceKm!=null?" at "+sc.distanceKm+" km, ETA "+sc.etaMin+" min":"")+".");
      }else{
        step("partner:branch-router","branch-router","branch-decline",
          "فرع الشريك «"+sc.branch.ar+"» يعتذر: ناقص عنده "+sc.coverage.missing.map(function(m){return itemById(m.id).ar;}).join("، ")+".",
          "Partner branch "+sc.branch.en+" declines: missing "+sc.coverage.missing.map(function(m){return itemById(m.id).en;}).join(", ")+".","declined");
      }
    });
    var best=scored[0];
    if(!best||!best.coverage.full){
      step("branch-router","customer","negotiation-failed",
        "التفاوض انتهى بصدق: الشريك أيضًا لا يغطي السلة كاملة، فلا عرض ولا تنفيذ.",
        "Negotiation ended honestly: the partner cannot cover the full cart either — no offer, no execution.","declined");
      return {steps:steps,offer:null,reason:"partner-uncovered",partnerNameAr:pAr,partnerNameEn:pEn};
    }
    var subtotal=0;
    cart.forEach(function(l){subtotal+=partner.prices[l.id]*l.qty;});
    var ours=cartTotals(cart).subtotal, fee=best.fee==null?0:best.fee;
    var offer={
      action:"cross-store-order", consent_required:true, irreversible:true,
      partnerName:partner.name, partnerNameAr:pAr, partnerNameEn:pEn,
      branchId:best.branch.id, branchAr:best.branch.ar, branchEn:best.branch.en,
      items:cart.map(function(l){return {id:l.id,qty:l.qty,partnerPrice:partner.prices[l.id]};}),
      subtotal:Math.round(subtotal*100)/100, fee:fee,
      total:Math.round((subtotal+fee)*100)/100,
      priceDeltaVsOurs:Math.round((subtotal-ours)*100)/100,
      distanceKm:best.distanceKm, etaMin:best.etaMin, district:district||null
    };
    step("branch-router","customer","consent-request",
      "العرض جاهز: إجمالي "+money(offer.total)+" ر.س (فرق الأسعار عن متجرنا "+(offer.priceDeltaVsOurs>=0?"+":"")+money(offer.priceDeltaVsOurs)+" ر.س). التنفيذ على متجر آخر إجراء لا رجعة فيه — بانتظار موافقتك الصريحة.",
      "Offer ready: total "+money(offer.total)+" SAR (price delta vs our store "+(offer.priceDeltaVsOurs>=0?"+":"")+money(offer.priceDeltaVsOurs)+" SAR). Placing it on another store is irreversible — awaiting your explicit consent.","consent");
    return {steps:steps,offer:offer,partnerNameAr:pAr,partnerNameEn:pEn};
  }

  /* The consent gate: without {consent:true} AND a pending offer, nothing runs. */
  function executeCrossStore(session,opts){
    if(!opts||opts.consent!==true)return {ok:false,error:"consent-required"};
    if(!session.pendingConsent)return {ok:false,error:"no-pending-offer"};
    var offer=session.pendingConsent; session.pendingConsent=null;
    var order={orderNo:"XSA-"+Math.floor(1000+Math.random()*9000),
      partnerNameAr:offer.partnerNameAr,partnerNameEn:offer.partnerNameEn,
      branchAr:offer.branchAr,branchEn:offer.branchEn,items:offer.items,
      subtotal:offer.subtotal,fee:offer.fee,total:offer.total,etaMin:offer.etaMin,
      consentGiven:true,placedAt:new Date().toISOString()};
    session.partnerOrder=order; session.confirmed=true; session.orderNo=order.orderNo;
    return {ok:true,order:order};
  }

  /* Import any other store's declared network (agent-network.json shape).
     Validates honestly; returns {partner} or {error}. */
  function importPartnerNetwork(json){
    if(!json||typeof json!=="object")return {error:"not-an-object"};
    var branches=json.branches||(json.partner&&json.partner.branches);
    var prices=json.prices||(json.partner&&json.partner.prices);
    if(!Array.isArray(branches)||!branches.length)
      return {error:"no-branches",detail:"الملف لا يعلن فروعًا بمخزون (branches) — لا يمكن التفاوض معه بصدق."};
    if(!prices||typeof prices!=="object")
      return {error:"no-prices",detail:"الملف لا يعلن أسعارًا (prices) — لن نخترع أسعارًا لمتجر آخر."};
    for(var i=0;i<branches.length;i++){
      if(!branches[i].stock||typeof branches[i].stock!=="object")
        return {error:"branch-without-stock",detail:"فرع بلا مخزون معلن: "+(branches[i].id||i)};
    }
    var known=Object.keys(prices).filter(function(id){return itemById(id);});
    if(!known.length)return {error:"no-known-items",detail:"أسعار الملف لا تطابق أي منتج في كتالوجنا."};
    return {partner:{
      name:String(json.name||"imported-store"), version:String(json.version||"?"),
      nameAr:String(json.nameAr||json.name||"متجر مستورد"),
      nameEn:String(json.nameEn||json.name||"Imported store"),
      agents:Array.isArray(json.agents)?json.agents.map(function(a){return a.id||a;}):[],
      prices:prices,
      branches:branches.map(function(b,idx){return {
        id:String(b.id||("branch-"+idx)), ar:String(b.ar||b.name||b.id||("فرع "+(idx+1))),
        en:String(b.en||b.name||b.id||("Branch "+(idx+1))), city:String(b.city||""),
        prepMin:b.prepMin||15, drivers:b.drivers||0, hours:b.hours||"",
        stock:b.stock, dist:b.dist||{}};})
    }};
  }

  /* ---- Impact simulation: counts come from the real engine; time/cost
     come from these explicit, displayed assumptions — nothing hidden. ---- */
  var SIM_ASSUMPTIONS={
    manualBaseMin:7,          /* WhatsApp chat back-and-forth per order */
    manualRerouteExtraMin:5,  /* staff checks/calls another branch */
    manualBlockedExtraMin:10, /* uncovered cart: more chat, often lost */
    agentStaffMinPerOrder:0.5,/* staff only supervises exceptions */
    staffCostPerMinSAR:0.5    /* 30 SAR/hour loaded staff cost */
  };
  function mulberry32(seed){return function(){seed|=0;seed=seed+0x6D2B79F5|0;
    var t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;
    return ((t^t>>>14)>>>0)/4294967296;};}
  var SIM_DISTRICTS=[["الثقبة",.35],["الخبر",.25],["الدمام",.25],["الجبيل",.15]];
  var SIM_WEIGHTS={milk:14,bread:13,water:12,eggs:11,dates:8,coffee:7,chicken:7,cheese:6,rice:6,tea:5,oliveoil:4,honey:3};
  function simulate(n,seed,partner){
    n=n||100; var rnd=mulberry32(seed==null?42:seed);
    var pool=[]; CATALOG.forEach(function(it){for(var i=0;i<(SIM_WEIGHTS[it.id]||3);i++)pool.push(it.id);});
    function pickDistrict(){var x=rnd(),acc=0;
      for(var i=0;i<SIM_DISTRICTS.length;i++){acc+=SIM_DISTRICTS[i][1];if(x<acc)return SIM_DISTRICTS[i][0];}
      return SIM_DISTRICTS[0][0];}
    var r={n:n,seed:seed==null?42:seed,direct:0,rerouted:0,partnerRescued:0,blockedHonest:0,
      manualMinutes:0,agentMinutes:0,ordersValueSAR:0,examples:[]};
    for(var k=0;k<n;k++){
      var size=1+Math.floor(Math.pow(rnd(),1.6)*5), cart=[], seen={};
      for(var j=0;j<size;j++){var id=pool[Math.floor(rnd()*pool.length)];
        if(seen[id])continue; seen[id]=1;
        cart.push({id:id,qty:1+Math.floor(rnd()*3)});}
      var district=pickDistrict(), rt=route(cart,district), kind;
      if(rt.blocked){
        var neg=negotiateCrossStore(cart,district,partner);
        if(neg.offer){kind="partnerRescued";r.ordersValueSAR+=neg.offer.total;}
        else kind="blockedHonest";
      }else if(rt.rerouted){kind="rerouted";r.ordersValueSAR+=cartTotals(cart).subtotal+(rt.best.fee||0);}
      else{kind="direct";r.ordersValueSAR+=cartTotals(cart).subtotal+(rt.best.fee||0);}
      r[kind]++;
      r.manualMinutes+=SIM_ASSUMPTIONS.manualBaseMin
        +(kind==="rerouted"||kind==="partnerRescued"?SIM_ASSUMPTIONS.manualRerouteExtraMin:0)
        +(kind==="blockedHonest"?SIM_ASSUMPTIONS.manualBlockedExtraMin:0);
      r.agentMinutes+=SIM_ASSUMPTIONS.agentStaffMinPerOrder;
      if(r.examples.length<6&&(kind==="rerouted"||kind==="partnerRescued"||kind==="blockedHonest"))
        r.examples.push({kind:kind,district:district,
          items:cart.map(function(l){return l.qty+"× "+itemById(l.id).ar;}).join("، ")});
    }
    r.minutesSaved=Math.round((r.manualMinutes-r.agentMinutes)*10)/10;
    r.manualCostSAR=Math.round(r.manualMinutes*SIM_ASSUMPTIONS.staffCostPerMinSAR*100)/100;
    r.agentCostSAR=Math.round(r.agentMinutes*SIM_ASSUMPTIONS.staffCostPerMinSAR*100)/100;
    r.costSavedSAR=Math.round((r.manualCostSAR-r.agentCostSAR)*100)/100;
    r.completedByAgents=r.direct+r.rerouted+r.partnerRescued;
    r.assumptions=SIM_ASSUMPTIONS;
    return r;
  }

  var api={CATALOG:CATALOG,BRANCHES:BRANCHES,parseOrder:parseOrder,route:route,
    coverage:coverage,createSession:createSession,handle:handle,cartTotals:cartTotals,
    itemById:itemById,branchById:branchById,money:money,detectLang:detectLang,
    PARTNER:PARTNER,negotiateCrossStore:negotiateCrossStore,executeCrossStore:executeCrossStore,
    importPartnerNetwork:importPartnerNetwork,simulate:simulate,SIM_ASSUMPTIONS:SIM_ASSUMPTIONS,VERSION:"2.0.0"};
  if(typeof module!=="undefined"&&module.exports)module.exports=api;
  root.OpenStoreAgent=api;
})(typeof window!=="undefined"?window:globalThis);
