/* Open Store Agent — agent network runtime v2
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
    return {cart:[],district:null,lang:"ar",orderNo:null,confirmed:false,log:[]};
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
      else if(r.blocked){say("ما أقدر أكّد: ما فيه فرع واحد يغطي سلتك كاملة. عدّل السلة أو قسّم الطلب.","I can't confirm: no single branch covers your full cart. Adjust it or split the order.");}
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
    var r2=route(session.cart,session.district);
    if(r2&&session.cart.length){
      agents.push("branch-router");
      if(r2.blocked){
        var miss=r2.best.coverage.missing.map(function(m){return itemById(m.id).ar;}).join("، ");
        say("تنبيه مخزون: ما فيه فرع واحد عنده كل سلتك (الناقص عند الأقرب تغطية: "+miss+"). ما بقسّم طلبك بصمت — عدّل السلة.",
            "Stock alert: no single branch has your full cart (missing at best coverage: "+miss+"). I won't silently split your order — adjust the cart.");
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
    return finish(session,agents,replies,{route:r2,parsed:parsed});
  }

  function finish(session,agents,replies,extra){
    var out={agents:agents,replies:replies,cart:session.cart.slice(),
      totals:cartTotals(session.cart),district:session.district,
      confirmed:session.confirmed,orderNo:session.orderNo};
    if(extra)for(var k in extra)out[k]=extra[k];
    session.log.push(out);
    return out;
  }

  var api={CATALOG:CATALOG,BRANCHES:BRANCHES,parseOrder:parseOrder,route:route,
    coverage:coverage,createSession:createSession,handle:handle,cartTotals:cartTotals,
    itemById:itemById,branchById:branchById,money:money,detectLang:detectLang};
  if(typeof module!=="undefined"&&module.exports)module.exports=api;
  root.OpenStoreAgent=api;
})(typeof window!=="undefined"?window:globalThis);
