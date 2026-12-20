/* Open Store Agent — agent network runtime v3.0.0 — interop + consent + simulation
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

  /* v3: intent-first Saudi-natural conversation. Questions never mutate
     the cart; removal decrements; "ابغى اطلب" opens ordering, it does
     not confirm. Replies vary and acknowledge context like a person. */
  var DUAL = {"بيضتين":"eggs","دجاجتين":"chicken","حليبين":"milk","خبزتين":"bread","تمرتين":"dates"};
  function pick(arr,seed){return arr[Math.abs(seed)%arr.length];}
  function parseOrder3(text){
    var t=" "+norm(text)+" ", found=[];
    Object.keys(DUAL).forEach(function(w){if(t.indexOf(norm(w))>=0&&!found.some(function(f){return f.id===DUAL[w];}))found.push({id:DUAL[w],qty:2});});
    CATALOG.forEach(function(it){
      if(found.some(function(f){return f.id===it.id;}))return;
      it.keys.forEach(function(k){
        if(found.some(function(f){return f.id===it.id;}))return;
        var idx=t.indexOf(norm(k)); if(idx<0)return;
        var before=t.slice(Math.max(0,idx-26),idx), qty=1, m; var cut=Math.max(before.lastIndexOf(" و"),before.lastIndexOf("،"),before.lastIndexOf(",")); if(cut>=0)before=before.slice(cut+1);
        if((m=before.match(/(\d+)\s*(كرتون|كراتين|حبه|حبة|كيس|اكياس|علب|علبه|طبق|قاروره|برطمان)?\s*$/)))qty=parseInt(m[1],10);
        else{var words=before.trim().split(/\s+/).filter(Boolean);
          for(var i=words.length-1;i>=Math.max(0,words.length-3);i--){
            if(NUM_AR[words[i]]){qty=NUM_AR[words[i]];break;}
            if(NUM_EN[words[i]]){qty=NUM_EN[words[i]];break;}}}
        found.push({id:it.id,qty:Math.max(1,Math.min(99,qty))});
      });
    });
    var district=null;
    DISTRICTS.forEach(function(d){if(t.indexOf(norm(d))>=0&&!district)district=d;});
    return {items:found,district:district};
  }
  function cartLine(session,id){return session.cart.filter(function(l){return l.id===id;})[0];}
  function summaryAr(session){
    if(!session.cart.length)return "سلتك فاضية الحين";
    return session.cart.map(function(l){return l.qty+"× "+itemById(l.id).ar;}).join("، ");
  }
  function routeNote(session,lang){
    var r=route(session.cart,session.district);
    if(!r||!session.cart.length)return {r:r,note:null,negotiation:null};
    if(r.blocked){
      var miss=r.best.coverage.missing.map(function(m){return itemById(m.id).ar;}).join(" و");
      var neg=negotiateCrossStore(session.cart,session.district,session.partner);
      if(neg.offer){session.pendingConsent=neg.offer;
        return {r:r,negotiation:neg,note:lang==="ar"
          ?"بس عندي مشكلة صغيرة: "+miss+" نافد عندنا بكل الفروع. سألت متجر وادي الأغذية الشريك، يقدر يجهز طلبك كامل بـ"+money(neg.offer.total)+" ريال"+(neg.offer.etaMin?" ويوصله خلال "+neg.offer.etaMin+" دقيقة تقريبًا":"")+". إذا يناسبك قل «أوافق» وأنفذه عندهم، وإذا لا عدّل السلة على راحتك."
          :"One snag: "+miss+" is out of stock at all our branches. Partner Wadi Foods can cover the full order for "+money(neg.offer.total)+" SAR"+(neg.offer.etaMin?", ETA ~"+neg.offer.etaMin+" min":"")+". Say \"approve\" and I'll place it there, or adjust the cart."};}
      return {r:r,negotiation:neg,note:lang==="ar"
        ?"للأسف "+miss+" نافد عندنا وعند الشريك بعد، ما أبغى أقسّم طلبك بدون ما تدري. تشيله ونكمل بالباقي؟"
        :"Sorry, "+miss+" is out everywhere including the partner. I won't split your order silently — remove it and continue with the rest?"};
    }
    if(!session.district)return {r:r,negotiation:null,note:lang==="ar"?"أنت بأي حي؟ عشان أطلّع الطلب من أقرب فرع.":"Which district are you in, so it ships from the nearest branch?"};
    if(r.rerouted){
      var why=r.nearest.coverage.missing.map(function(m){return itemById(m.id).ar;}).join(" و");
      return {r:r,negotiation:null,note:lang==="ar"
        ?"طلّعت طلبك من "+r.best.branch.ar+" بدل "+r.nearest.branch.ar+" الأقرب لك، لأن "+why+" نافد عنده. يوصل خلال "+r.best.etaMin+" دقيقة تقريبًا ورسوم التوصيل "+r.best.fee+" ريال. إذا تمام قل «أكد»."
        :"Shipping from "+r.best.branch.en+" instead of nearer "+r.nearest.branch.en+" — it's out of "+why+". ETA ~"+r.best.etaMin+" min, fee "+r.best.fee+" SAR. Say \"confirm\" if that works."};
    }
    return {r:r,negotiation:null,note:lang==="ar"
      ?"طلبك يطلع من "+r.best.branch.ar+"، يوصل خلال "+r.best.etaMin+" دقيقة تقريبًا والتوصيل "+r.best.fee+" ريال. إذا تمام قل «أكد»."
      :"Ships from "+r.best.branch.en+", ETA ~"+r.best.etaMin+" min, fee "+r.best.fee+" SAR. Say \"confirm\" to place it."};
  }

  function handle(session,text){
    var lang=detectLang(text); session.lang=lang;
    var t=norm(text), agents=["reception"], replies=[];
    session.turns=(session.turns||0)+1;
    function say(ar,en){replies.push(lang==="ar"?ar:en);}
    var parsed=parseOrder3(text);
    var hasItems=parsed.items.length>0;
    if(parsed.district&&parsed.district!==session.district){
      session.district=parsed.district; session._districtChanged=true;
    } else session._districtChanged=false;

    /* consent gate first */
    if(/اوافق|موافق على|نفذ عند الشريك|approve partner|consent|execute partner/.test(t)){
      agents.push("branch-router","delivery");
      var ex=executeCrossStore(session,{consent:true});
      if(ex.ok)say("تم، نفّذته عند وادي الأغذية بموافقتك. رقم الطلب "+ex.order.orderNo+" والإجمالي "+money(ex.order.total)+" ريال"+(ex.order.etaMin?"، يوصل خلال "+ex.order.etaMin+" دقيقة تقريبًا":"")+". بالعافية مقدمًا.",
        "Done — placed at Wadi Foods with your consent. Order "+ex.order.orderNo+", total "+money(ex.order.total)+" SAR"+(ex.order.etaMin?", ETA ~"+ex.order.etaMin+" min":"")+".");
      else say("ما عندي عرض شريك جاهز للتنفيذ الحين. تبغى نبدأ طلب جديد؟","No partner offer is waiting right now. Shall we start a new order?");
      return finish(session,agents,replies,{crossStore:ex});
    }
    if(session.pendingConsent&&/^(لا|ارفض|الغ|ما ابغى|decline|cancel)/.test(t.trim())){
      agents.push("branch-router"); session.pendingConsent=null;
      say("تمام، لغيت عرض الشريك وما تنفّذ شي. تبغى نشيل النافد ونكمل من فروعنا؟","Cancelled — nothing was placed. Remove the out-of-stock item and continue with our branches?");
      return finish(session,agents,replies,{consentDeclined:true});
    }
    /* human handoff */
    if(/موظف|انسان|بشري|اكلم احد|human|support|agent please/.test(t)){
      agents.push("delivery");
      var tot0=cartTotals(session.cart);
      say("أبشر، حوّلتك لموظف بشري من فريقنا ومعه ملخص طلبك ("+summaryAr(session)+"، "+money(tot0.subtotal)+" ريال). بيرد عليك خلال دقائق، وأنا موجود لو احتجتني.",
        "Handed you to my human colleague with your order summary ("+tot0.count+" items, "+money(tot0.subtotal)+" SAR). Reply within minutes.");
      return finish(session,agents,replies,{handoff:true});
    }
    /* greetings / small talk — only when no order content */
    if(!hasItems&&/^(السلام عليكم|وعليكم|هلا|مرحبا|صباح|مساء|اهلا|هاي|hello|hi\b|hey)/.test(t.trim())){
      say(pick(["وعليكم السلام ورحمة الله، حياك. وش أقدر أخدمك فيه اليوم؟","هلا وغلا، نورت. تبغى تطلب شي معين ولا أعرض لك المتوفر؟","حياك الله، أنا معك. قل لي وش تحتاج وأجهزه لك من أقرب فرع."],session.turns),
          "Hello and welcome. What can I get for you today?");
      return finish(session,agents,replies,{intent:"greeting"});
    }
    if(!hasItems&&/كيفك|كيف حالك|شلونك|how are you/.test(t)){
      say("بخير الحمد لله، جاهز أخدمك. وش طلبك اليوم؟","Doing great, ready to help. What's your order today?");
      return finish(session,agents,replies,{intent:"smalltalk"});
    }
    if(!hasItems&&/شكرا|يعطيك العافيه|تسلم|thank/.test(t)){
      say(session.confirmed?"العفو، بالعافية. إذا احتجت شي ثاني أنا هنا.":"العفو، هذا واجبي. إذا جاهز نكمل طلبك قل لي.",
          "You're welcome. I'm here if you need anything else.");
      return finish(session,agents,replies,{intent:"thanks"});
    }
    /* price question — answer, never add */
    if(hasItems&&/كم سعر|بكم|كم ثمن|سعره|price|how much is/.test(t)){
      agents.push("catalog");
      say(parsed.items.map(function(p){var it=itemById(p.id);
        var avail=BRANCHES.filter(function(b){return (b.stock[it.id]||0)>0;}).map(function(b){return b.ar;});
        return it.ar+" بـ"+money(it.price)+" ريال"+(avail.length?"، ومتوفر في "+avail.join(" و"):"، لكنه نافد عندنا حاليًا");}).join(". ")+". تبغى أضيفه لطلبك؟",
        parsed.items.map(function(p){var it=itemById(p.id);return it.en+" is "+money(it.price)+" SAR";}).join(". ")+". Shall I add it?");
      return finish(session,agents,replies,{intent:"price"});
    }
    /* availability question — answer, never add */
    if(hasItems&&/عندكم|متوفر|فيه |موجود|do you have|available/.test(t)&&!/ابغى|ابي|عطني|اريد|اطلب/.test(t)){
      agents.push("catalog");
      say(parsed.items.map(function(p){var it=itemById(p.id);
        var avail=BRANCHES.filter(function(b){return (b.stock[it.id]||0)>0;});
        return avail.length?("إيه، "+it.ar+" متوفر ("+money(it.price)+" ريال) في "+avail.map(function(b){return b.ar;}).join(" و"))
                           :("للأسف "+it.ar+" نافد عندنا هالفترة، أقدر أرشح لك بديل أو أطلبه من الشريك إذا أكملت الطلب");}).join(". ")+".",
        "Let me check stock for you — see the branch panel for live availability.");
      return finish(session,agents,replies,{intent:"availability"});
    }
    /* catalog browse */
    if(!hasItems&&/وش عندكم|ايش عندكم|المنتجات|الكتالوج|القائمه|menu|catalog|what do you have/.test(t)){
      agents.push("catalog");
      say("عندنا أساسيات البيت: "+CATALOG.map(function(i){return i.ar+" ("+money(i.price)+")";}).join("، ")+". قل لي وش تحتاج وأجهزه.",
          "We stock household essentials: "+CATALOG.map(function(i){return i.en+" ("+money(i.price)+")";}).join(", ")+".");
      return finish(session,agents,replies,{intent:"catalog"});
    }
    /* removal / decrement */
    if(hasItems&&/شيل|احذف|الغ|نقص|قلل|remove|delete|take out/.test(t)){
      agents.push("catalog","cart");
      var removed=[];
      parsed.items.forEach(function(p){
        var line=cartLine(session,p.id); if(!line)return;
        if(/نقص|قلل/.test(t)){line.qty-=p.qty;removed.push(p.qty+"× "+itemById(p.id).ar);}
        else{removed.push("كل "+itemById(p.id).ar);line.qty=0;}
        if(line.qty<=0)session.cart=session.cart.filter(function(l){return l.id!==p.id;});
      });
      if(!removed.length)say("هذا أصلًا مو في سلتك، ما شلت شي. سلتك: "+summaryAr(session)+".","That wasn't in your cart. Current cart: "+summaryAr(session)+".");
      else{
        var rn=routeNote(session,lang);
        say("شلت "+removed.join(" و")+". سلتك الحين: "+summaryAr(session)+"، المجموع "+money(cartTotals(session.cart).subtotal)+" ريال."+(rn.note?" "+rn.note:""),
            "Removed. Cart total now "+money(cartTotals(session.cart).subtotal)+" SAR.");
        return finish(session,agents,replies,{intent:"remove",route:rn.r,negotiation:rn.negotiation});
      }
      return finish(session,agents,replies,{intent:"remove"});
    }
    /* clear cart / changed mind */
    if(/غيرت رايي|فضي السله|امسح السله|ابدأ من جديد|clear cart|start over/.test(t)){
      agents.push("cart"); session.cart=[]; session.pendingConsent=null;
      say("ولا يهمك، فضّيت السلة. نبدأ على نظافة، وش تحتاج؟","No problem, cart cleared. Fresh start — what do you need?");
      return finish(session,agents,replies,{intent:"clear"});
    }
    /* discount objection */
    if(!hasItems&&/غالي|خصم|تخفيض|كوبون|ارخص|discount|coupon|expensive/.test(t)){
      agents.push("catalog");
      var tot1=cartTotals(session.cart);
      say(session.cart.length
        ?"أفهمك. ما عندي كوبون شغال اليوم بصراحة، بس مجموعك "+money(tot1.subtotal)+" ريال والتوصيل يبدأ من 10. إذا تبغى نخفف السلة أشيل لك أغلى منتج ونحسبها من جديد."
        :"أسعارنا ثابتة وما فيه كوبون شغال اليوم. جرّب تطلب الأساسيات أول، وإذا كبر الطلب أراجع لك الإجمالي قبل التأكيد.",
        "Honestly, no active coupon today. I can trim the cart and recalculate if you'd like.");
      return finish(session,agents,replies,{intent:"discount"});
    }
    /* delivery fee / ETA / coverage / hours / payment */
    if(!hasItems&&/كم التوصيل|رسوم التوصيل|delivery fee/.test(t)){
      agents.push("delivery");
      var rf=route(session.cart,session.district);
      say(rf&&rf.best.fee!=null?"توصيل طلبك "+rf.best.fee+" ريال من "+rf.best.branch.ar+".":"التوصيل 10 ريال داخل الحي، 18 ريال للمدينة المجاورة، و45 للبعيدة. قل لي حيّك وأحسبها لك بالضبط.",
        "Delivery is 10 SAR in-district, 18 nearby city, 45 far. Tell me your district for an exact fee.");
      return finish(session,agents,replies,{intent:"fee",route:rf});
    }
    if(!hasItems&&/متي يوصل|كم ياخذ|مدة التوصيل|when|eta|how long/.test(t)){
      agents.push("delivery");
      var re=route(session.cart,session.district);
      say(session.confirmed?"طلبك "+session.orderNo+" قيد التجهيز، والمندوب يتحرك أول ما يجهز. أتابع لك حالته هنا."
        :(re&&re.best.etaMin?"لو أكدت الحين يوصلك خلال "+re.best.etaMin+" دقيقة تقريبًا من "+re.best.branch.ar+".":"عادة 25–40 دقيقة داخل المدينة حسب الفرع والزحمة. أكد طلبك وأعطيك وقت أدق."),
        "Usually 25–40 minutes in-city. Confirm and I'll give an exact ETA.");
      return finish(session,agents,replies,{intent:"eta",route:re});
    }
    if(!hasItems&&/توصلوا|توصلون|تغطون|deliver to/.test(t)){
      agents.push("delivery");
      say("نوصل الثقبة والعقربية والخبر والدمام والجبيل من فروعنا الثلاثة، وكل طلب يطلع من أقرب فرع يغطيه كامل. أنت وين؟",
        "We deliver across Al Thuqbah, Al Aqrabiyah, Khobar, Dammam and Jubail from three branches. Where are you?");
      return finish(session,agents,replies,{intent:"coverage"});
    }
    if(!hasItems&&/فاتحين|ساعات|متى تقفلون|متى تفتحون|hours|open now/.test(t)){
      say("فرع الثقبة فاتح 24 ساعة، الدمام من 6 الصباح لـ2 الفجر، والجبيل من 6 الصباح لنص الليل. طلبك يروح للفرع الفاتح اللي يغطيه.",
        "Al Thuqbah is 24h, Dammam 6am–2am, Jubail 6am–midnight.");
      return finish(session,agents,replies,{intent:"hours"});
    }
    if(!hasItems&&/دفع|كاش|شبكه|مدى|ابل باي|payment|cash|card/.test(t)){
      say("الدفع عند الاستلام كاش أو شبكة، أو رابط دفع يوصلك واتساب قبل ما يتحرك المندوب. اللي يريحك.",
        "Pay on delivery by cash or card, or via a payment link before dispatch.");
      return finish(session,agents,replies,{intent:"payment"});
    }
    /* order status / total */
    if(!hasItems&&/وين طلبي|وش صار|حالة الطلب|order status|where is my/.test(t)){
      agents.push("delivery");
      say(session.confirmed?"طلبك "+session.orderNo+" مؤكد وقيد التجهيز في الفرع. أول ما يطلع المندوب أبلغك هنا."
        :(session.cart.length?"طلبك لسه ما تأكد، هو في السلة: "+summaryAr(session)+". قل «أكد» وأطلّعه لك.":"ما عندك طلب حاليًا. تبغى نبدأ واحد؟"),
        session.confirmed?"Your order "+session.orderNo+" is confirmed and being prepared.":"No confirmed order yet.");
      return finish(session,agents,replies,{intent:"status"});
    }
    if(!hasItems&&/كم المجموع|كم الحساب|الاجمالي|total/.test(t)){
      agents.push("cart");
      var rt2=route(session.cart,session.district);
      say(session.cart.length?("مجموع المنتجات "+money(cartTotals(session.cart).subtotal)+" ريال"+(rt2&&rt2.best.fee!=null?"، والتوصيل "+rt2.best.fee+"، يعني الإجمالي "+money(cartTotals(session.cart).subtotal+rt2.best.fee)+" ريال":"")+".")
        :"سلتك فاضية، ما فيه مبلغ بعد.",
        "Cart subtotal is "+money(cartTotals(session.cart).subtotal)+" SAR.");
      return finish(session,agents,replies,{intent:"total",route:rt2});
    }
    /* confirm — explicit only; "ابغى اطلب" is NOT a confirm */
    if(/^(تمام )?(اكد|تاكيد|اكد الطلب|ثبت الطلب|نفذ الطلب|confirm|checkout|place order)/.test(t.trim())||/اكد الطلب|ثبت الطلب/.test(t)){
      agents.push("branch-router","delivery");
      if(!session.cart.length){say("سلتك فاضية، ما فيه شي أكده. قل لي وش تحتاج أول.","Your cart is empty — tell me what you need first.");return finish(session,agents,replies,{intent:"confirm-empty"});}
      if(!session.district){say("قبل ما أكد، أنت بأي حي؟ عشان ما يطلع الطلب من فرع بعيد.","Before I confirm — which district are you in?");return finish(session,agents,replies,{intent:"confirm-need-district"});}
      var rc=route(session.cart,session.district);
      if(rc.blocked){
        var rn2=routeNote(session,lang);
        say(rn2.note,"That cart can't be confirmed from our branches yet.");
        return finish(session,agents,replies,{intent:"confirm-blocked",route:rc,negotiation:rn2.negotiation});
      }
      session.confirmed=true;
      session.orderNo="MSR-"+Math.floor(1000+Math.random()*9000);
      session.lastOrder={orderNo:session.orderNo,items:session.cart.slice(),branch:rc.best.branch.ar,
        total:cartTotals(session.cart).subtotal+rc.best.fee,etaMin:rc.best.etaMin,district:session.district};
      say("تم، أكدت طلبك "+session.orderNo+" من "+rc.best.branch.ar+". الإجمالي "+money(session.lastOrder.total)+" ريال شامل التوصيل، ويوصلك خلال "+rc.best.etaMin+" دقيقة تقريبًا. الدفع عند الاستلام أو برابط. بالعافية.",
        "Confirmed — order "+session.orderNo+" from "+rc.best.branch.en+", total "+money(session.lastOrder.total)+" SAR incl. delivery, ETA ~"+rc.best.etaMin+" min.");
      return finish(session,agents,replies,{intent:"confirm",route:rc});
    }
    /* wants to order, no items yet */
    if(!hasItems&&/ابغي اطلب|ابي اطلب|بطلب|ابغي طلب|order please|i want to order/.test(t)){
      say("أبشر، أنا جاهز. قل لي وش تحتاج وبأي حي، وأنا أجهز الباقي. مثال: «حليبين وخبز، الثقبة».",
        "Of course. Tell me what you need and your district, e.g. \"two milk and bread, Thuqbah\".");
      return finish(session,agents,replies,{intent:"start-order"});
    }
    if(/نفس طلب|كرر الطلب|same order|reorder/.test(t)){
      if(session.lastOrder){session.cart=session.lastOrder.items.map(function(l){return {id:l.id,qty:l.qty};});
        var rn5=routeNote(session,lang);
        say("أبشر، رجّعت لك نفس طلبك "+session.lastOrder.orderNo+": "+summaryAr(session)+". "+(rn5.note||""),"Restored your last order.");
        return finish(session,agents.concat(["cart"]),replies,{intent:"reorder",route:rn5.r,negotiation:rn5.negotiation});}
      say("ما عندي طلب سابق لك في هالجلسة. قل لي وش تحتاج وأجهزه.","No previous order in this session yet.");
      return finish(session,agents,replies,{intent:"reorder-none"});
    }
    /* unknown product */
    if(/سوشي|sushi|بيتزا|pizza|برجر|burger|شاورما/.test(t)){
      agents.push("catalog");
      say("هذا ما نوفره للأسف، إحنا متجر مواد غذائية. اللي عندنا: حليب وبيض وخبز وقهوة وتمر وعسل وأرز ودجاج وموية وجبن وزيت زيتون وشاي. يفيدك شي منها؟",
        "We don't carry that — we're a grocery store. Milk, eggs, bread, coffee, dates, honey, rice, chicken, water, cheese, olive oil and tea are available.");
      return finish(session,agents,replies,{intent:"unknown-product",refused:true});
    }
    /* district only */
    if(!hasItems&&parsed.district){
      agents.push("branch-router");
      var rd=route(session.cart,session.district);
      if(session.cart.length){var rn3=routeNote(session,lang);
        say("تمام، سجلتك في "+session.district+". "+(rn3.note||""),"Noted, "+session.district+".");
        return finish(session,agents,replies,{intent:"district",route:rd,negotiation:rn3.negotiation});}
      say("حياك، "+session.district+" ضمن تغطيتنا. وش تبغى تطلب؟","Welcome — "+session.district+" is covered. What would you like?");
      return finish(session,agents,replies,{intent:"district"});
    }
    /* add items (default order intent) */
    if(hasItems){
      agents.push("catalog","cart","branch-router");
      parsed.items.forEach(function(p){
        var line=cartLine(session,p.id);
        if(line)line.qty+=p.qty;else session.cart.push({id:p.id,qty:p.qty});
      });
      var rn4=routeNote(session,lang);
      var added=parsed.items.map(function(p){return p.qty+"× "+itemById(p.id).ar;}).join(" و");
      say(pick(["تمام، أضفت ","أبشر، حطيت لك ","زين، أضفت "],session.turns)+added+". مجموعك الحين "+money(cartTotals(session.cart).subtotal)+" ريال."+(rn4.note?" "+rn4.note:""),
        "Added "+parsed.items.map(function(p){return p.qty+"× "+itemById(p.id).en;}).join(", ")+". Subtotal "+money(cartTotals(session.cart).subtotal)+" SAR."+(rn4.note?" "+rn4.note:""));
      return finish(session,agents,replies,{intent:"add",route:rn4.r,parsed:parsed,negotiation:rn4.negotiation});
    }
    /* fallback — honest, helpful, never repeats stock alert */
    say(pick(["ما فهمت عليك تمام، بس أقدر أساعدك تطلب أو أجاوب عن الأسعار والتوصيل. جرّب تقول: «ابغى حليب وخبز، الثقبة».",
              "عذرًا، ما وصلتني الفكرة. تبغى تطلب منتجات، تعرف سعر شي، أو تسأل عن التوصيل؟"],session.turns),
        "I didn't quite get that. I can take an order or answer price/delivery questions.");
    return finish(session,agents,replies,{intent:"fallback"});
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
    importPartnerNetwork:importPartnerNetwork,simulate:simulate,SIM_ASSUMPTIONS:SIM_ASSUMPTIONS,VERSION:"3.0.0"};
  if(typeof module!=="undefined"&&module.exports)module.exports=api;
  root.OpenStoreAgent=api;
})(typeof window!=="undefined"?window:globalThis);
