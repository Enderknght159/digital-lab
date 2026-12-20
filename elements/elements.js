/* ==========================================================================
   دمج العناصر — منطق المحطة (الأيونات، الصيغ، الدمج، الجدول الدوري، الدرس، التحدي)
   ========================================================================== */
(function () {
  "use strict";

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var D = window.EL_DATA;
  var IONS = D.IONS, CATIONS = D.CATIONS, ANIONS = D.ANIONS, FAMILIES = D.FAMILIES;
  var STORE_KEY = "elements.v1";
  var XP_LESSON = 8, XP_CURATED = 12, XP_EXTRA = 6, XP_QUIZ = 8, XP_QUIZ_BONUS = 15;

  /* ---------- الصيغ الكيميائية ---------- */

  var SUBD = ["₀", "₁", "₂", "₃", "₄", "₅", "₆", "₇", "₈", "₉"];
  function toSub(n) {
    return String(n).split("").map(function (d) { return SUBD[Number(d)]; }).join("");
  }

  function gcd(a, b) { return b ? gcd(b, a % b) : a; }

  function makeCompound(cKey, aKey) {
    var c = IONS[cKey], a = IONS[aKey];
    if (!c || !a || c.sign !== "+" || a.sign !== "−") return null;
    var p = c.charge, q = a.charge, g = gcd(p, q), m = q / g, n = p / g;
    var catPart = m === 1 ? c.sym : (c.poly ? "(" + c.sym + ")" + toSub(m) : c.sym + toSub(m));
    var anPart = n === 1 ? a.sym : (a.poly ? "(" + a.sym + ")" + toSub(n) : a.sym + toSub(n));
    var key = cKey + "|" + aKey;
    var formula = key === "H|OH" ? "H₂O" : catPart + anPart;
    var name = key === "H|OH" ? "الماء" : (cKey === "H" ? a.stem + " الهيدروجين" : a.stem + " " + c.cname);
    var common = D.COMMON[key] || "";
    var eqline = (m === 1 ? "" : m + " ") + c.disp + " + " + (n === 1 ? "" : n + " ") + a.disp + " → " + formula;
    var balance;
    if (m === 1 && n === 1) {
      balance = "الشحنتان متساويتان في المقدار ومتضادتان: <span class=\"math\">(+" + p + ") + (−" + q + ") = 0</span>.";
    } else {
      balance = "احتاج المركّب إلى " + ionCount(m, c.disp) + " و" + ionCount(n, a.disp) + " ليتعادل المجموع: <span class=\"math\">" + m + "×(+" + p + ") + " + n + "×(−" + q + ") = 0</span>.";
    }
    return { key: key, formula: formula, name: name, common: common, eqline: eqline, balance: balance, m: m, n: n, p: p, q: q, cKey: cKey, aKey: aKey, c: c, a: a };
  }

  function ionCount(n, disp) {
    if (n === 1) return "أيون واحد من " + disp;
    if (n === 2) return "أيونين من " + disp;
    if (n <= 10) return n + " أيونات من " + disp;
    return n + " أيوناً من " + disp;
  }

  var CURATED_LIST = D.CURATED.map(function (pair) { return makeCompound(pair[0], pair[1]); });
  var CURATED_MAP = {};
  CURATED_LIST.forEach(function (c, i) { c.idx = i; CURATED_MAP[c.key] = c; });

  var EL_BY_SYM = {};
  D.ELEMENTS.forEach(function (e) { EL_BY_SYM[e.sym] = e; });

  /* ---------- البيانات التعليمية ---------- */

  var BADGES = [
    { id: "first", title: "أول مركّب", desc: "كوّنت أول مركّب في لعبة الدمج.", icon: "atom", test: function (s) { return Object.keys(s.found).length >= 1; } },
    { id: "brackets", title: "عاشق الأقواس", desc: "كوّنت مركّباً يحتاج إلى قوسين مثل Ca(OH)₂.", icon: "flip", test: function (s) { return Object.keys(s.found).some(function (k) { return String(s.found[k]).indexOf("(") !== -1; }); } },
    { id: "ratio", title: "موازن الشحنات", desc: "كوّنت Al₂O₃ أو Ca₃(PO₄)₂ (نسبة 2 : 3).", icon: "spark", test: function (s) { return !!(s.found["Al|O"] || s.found["Ca|PO4"]); } },
    { id: "explorer", title: "مستكشف الجدول", desc: "قرأت بطاقات 8 عناصر من الجدول الدوري.", icon: "list", test: function (s) { return (s.tableSeen || []).length >= 8; } },
    { id: "quiz", title: "بطل التحدي", desc: "أحرزت 7 من 8 أو أكثر في التحدي.", icon: "trophy", test: function (s) { return s.quizBest >= 7; } },
    { id: "expert", title: "كيميائي المختبر", desc: "جمعت 200 نقطة خبرة.", icon: "star", test: function (s) { return s.xp >= 200; } }
  ];

  var QUIZ = [
    { q: "ما شحنة أيون المغنيزيوم <span class=\"math\">Mg²⁺</span>؟", options: ["<span class=\"math\">+1</span>", "<span class=\"math\">+2</span>", "<span class=\"math\">−2</span>", "<span class=\"math\">0</span>"], correct: 1, explain: "يفقد المغنيزيوم إلكترونين فيكوّن أيوناً بشحنة +2." },
    { q: "أيّ زوج من الأيونات يكوّن كلوريد الكالسيوم <span class=\"math\">CaCl₂</span>؟", options: ["<span class=\"math\">Ca⁺</span> و <span class=\"math\">Cl⁻</span>", "<span class=\"math\">Ca²⁺</span> و <span class=\"math\">Cl²⁻</span>", "<span class=\"math\">Ca²⁺</span> و <span class=\"math\">Cl⁻</span>", "<span class=\"math\">Ca⁺</span> و <span class=\"math\">Cl²⁻</span>"], correct: 2, explain: "أيون الكالسيوم Ca²⁺ وأيون الكلوريد Cl⁻: نحتاج أيونين من Cl⁻ لتعادل شحنة Ca²⁺." },
    { q: "لماذا يرتبط أيون <span class=\"math\">Na⁺</span> مع أيون <span class=\"math\">Cl⁻</span>؟", options: ["لأن شحنتيهما متضادتان ومتساويتان في المقدار", "لأنهما يحملان الشحنة نفسها", "لأن كتلتيهما متساويتان", "لأنهما غازان نبيلان"], correct: 0, explain: "التجاذب الكهربائي بين شحنة موجبة (+1) وشحنة سالبة (−1) يكوّن الرابطة الأيونية." },
    { q: "ما صيغة المركّب الناتج عن اتحاد <span class=\"math\">Al³⁺</span> مع <span class=\"math\">O²⁻</span>؟", options: ["<span class=\"math\">AlO</span>", "<span class=\"math\">Al₂O₃</span>", "<span class=\"math\">Al₃O₂</span>", "<span class=\"math\">AlO₂</span>"], correct: 1, explain: "نحتاج 2 Al³⁺ و 3 O²⁻: 2×(+3) + 3×(−2) = 0، فالصيغة Al₂O₃." },
    { q: "أيّ صيغة صحيحة لهيدروكسيد الكالسيوم؟", options: ["<span class=\"math\">CaOH₂</span>", "<span class=\"math\">Ca(OH)₂</span>", "<span class=\"math\">Ca₂OH</span>", "<span class=\"math\">CaOH</span>"], correct: 1, explain: "أيون الهيدروكسيد OH⁻ مجموعة ذرّية، فنضعه بين قوسين عند الحاجة إلى أكثر من واحد: Ca(OH)₂." },
    { q: "في المركّب المتعادل، مجموع الشحنات الموجبة والسالبة:", options: ["يساوي صفراً", "يساوي +1", "يساوي −1", "يساوي عدد الذرات"], correct: 0, explain: "المركّب متعادل كهربائياً: مجموع الشحنات الموجبة + مجموع الشحنات السالبة = 0." },
    { q: "أيّ عنصر يكوّن عادةً أيوناً بشحنة <span class=\"math\">−1</span>؟", options: ["الصوديوم", "الكلور", "الكالسيوم", "الألمنيوم"], correct: 1, explain: "الكلور هالوجين (المجموعة 17): يكتسب إلكتروناً واحداً فيكوّن Cl⁻." },
    { q: "المركّب <span class=\"math\">(NH₄)₂SO₄</span> يتكوّن من:", options: ["أيون واحد NH₄⁺ وأيون واحد SO₄²⁻", "أيونين NH₄⁺ وأيون واحد SO₄²⁻", "أيون واحد NH₄⁺ وأيونين SO₄²⁻", "أيونين موجبين فقط"], correct: 1, explain: "الشحنة +1 تحتاج إلى أيونين لتعادل شحنة SO₄²⁻ (−2): 2×(+1) + (−2) = 0." }
  ];

  var LESSON = [
    {
      id: "s1",
      title: "الذرة المتعادلة والأيون",
      body: [
        "الذرة المتعادلة تحمل العدد نفسه من البروتونات الموجبة والإلكترونات السالبة. عندما تفقد إلكتروناً أو أكثر تصبح <b>أيوناً موجباً (كاتيون)</b>، وعندما تكسب إلكترونات تصبح <b>أيوناً سالباً (أنيون)</b>.",
        "الفلزات (مثل الصوديوم والكالسيوم والألمنيوم) تفقد إلكترونات، أما اللافلزات (مثل الكلور والأكسجين) فتكسب إلكترونات. لاحظ أن عدد البروتونات لا يتغير؛ الذي يتغير هو عدد الإلكترونات."
      ],
      fig: '<div class="el-eqrow"><span class="side">Na</span><span class="op">→</span><span class="side is-hl">Na⁺</span><span class="side is-coral">+ e⁻</span></div><span class="el-opbadge">يفقد إلكتروناً واحداً: شحنة +1</span><div class="el-eqrow"><span class="side">Cl</span><span class="side is-coral">+ e⁻</span><span class="op">→</span><span class="side is-hl">Cl⁻</span></div><span class="el-opbadge">يكتسب إلكتروناً واحداً: شحنة −1</span>',
      q: {
        text: "أيون الصوديوم <span class=\"math\">Na⁺</span> يحمل شحنة:",
        options: ["<span class=\"math\">+1</span>", "<span class=\"math\">−1</span>", "<span class=\"math\">+2</span>", "<span class=\"math\">0</span>"],
        correct: 0,
        explain: "فقد الصوديوم إلكتروناً واحداً، فزادت الشحنة الموجبة بمقدار 1: Na⁺."
      }
    },
    {
      id: "s2",
      title: "قاعدة التعادل: المجموع صفر",
      body: [
        "لا يوجد مركّب أيوني مشحون! الأيونات الموجبة والسالبة تتجاذب بنسب تجعل <b>مجموع الشحنات يساوي صفراً</b>. إذا كانت الشحنتان متساويتين في المقدار ومتضادتين كانت النسبة 1 : 1 مثل <span class=\"math\">NaCl</span>.",
        "أما إذا اختلف المقدار فنبحث عن أصغر مضاعف مشترك: <span class=\"math\">Ca²⁺</span> يحتاج إلى أيونين من <span class=\"math\">Cl⁻</span>، و<span class=\"math\">Al³⁺</span> يحتاج إلى ثلاثة، و<span class=\"math\">Al³⁺</span> مع <span class=\"math\">O²⁻</span> يحتاج إلى 2 و3 معاً: <span class=\"math\">Al₂O₃</span>."
      ],
      fig: '<div class="el-eqrow"><span class="side">Na⁺ + Cl⁻ → NaCl</span><span class="side is-hl">(+1) + (−1) = 0</span></div><div class="el-eqrow"><span class="side">Ca²⁺ + 2 Cl⁻ → CaCl₂</span><span class="side is-hl">(+2) + 2×(−1) = 0</span></div><div class="el-eqrow"><span class="side">2 Al³⁺ + 3 O²⁻ → Al₂O₃</span><span class="side is-hl">2×(+3) + 3×(−2) = 0</span></div>',
      q: {
        text: "كم أيون <span class=\"math\">Cl⁻</span> يحتاج <span class=\"math\">Ca²⁺</span> ليتعادل معه؟",
        options: ["أيون واحد", "أيونان", "ثلاثة أيونات", "أربعة أيونات"],
        correct: 1,
        explain: "(+2) + 2×(−1) = 0، لذلك نحتاج أيونين من Cl⁻ وتكون الصيغة CaCl₂."
      }
    },
    {
      id: "s3",
      title: "كتابة الصيغة والأقواس",
      body: [
        "نكتب رمز الأيون الموجب أولاً ثم السالب، ونضع عدد الأيونات <b>أسفل الرمز</b>. إذا احتجنا أكثر من أيون واحد من عنصر مفرد كتبنا العدد مباشرة: <span class=\"math\">CaCl₂</span>.",
        "أما إذا كان الأيون <b>مجموعة ذرّية</b> (أكثر من ذرة معاً مثل <span class=\"math\">OH⁻</span> أو <span class=\"math\">NH₄⁺</span> أو <span class=\"math\">SO₄²⁻</span>) واحتجنا إلى أكثر من واحد منها، وضعناها بين <b>قوسين</b> ثم العدد: <span class=\"math\">Ca(OH)₂</span>، <span class=\"math\">Al(OH)₃</span>، <span class=\"math\">(NH₄)₂SO₄</span>."
      ],
      fig: '<div class="el-eqrow"><span class="side">Ca²⁺ + 2 OH⁻</span><span class="op">→</span><span class="side is-hl">Ca(OH)₂</span></div><div class="el-eqrow"><span class="side">NH₄⁺ + Cl⁻</span><span class="op">→</span><span class="side is-hl">NH₄Cl</span></div><div class="el-eqrow"><span class="side">2 NH₄⁺ + SO₄²⁻</span><span class="op">→</span><span class="side is-hl">(NH₄)₂SO₄</span></div><p class="el-fig-note">القوسان يجمعان المجموعة الذرّية كلها، والعدد الأسفل يضرب كل ما داخل القوسين.</p>',
      q: {
        text: "ما صيغة المركّب الناتج عن اتحاد <span class=\"math\">Al³⁺</span> مع <span class=\"math\">OH⁻</span>؟",
        options: ["<span class=\"math\">AlOH₃</span>", "<span class=\"math\">Al(OH)₃</span>", "<span class=\"math\">Al₃OH</span>", "<span class=\"math\">AlOH</span>"],
        correct: 1,
        explain: "نحتاج ثلاثة أيونات OH⁻: 3×(+1) = +3، فنضع OH بين قوسين: Al(OH)₃."
      }
    },
    {
      id: "s4",
      title: "الروابط الكيميائية: أيونية وتساهمية",
      body: [
        "الرابطة الكيميائية هي القوة التي تربط الذرات أو الأيونات معاً. عندما ينتقل إلكترون من فلز إلى لا فلز تتكوّن أيونات متضادة الشحنة يتجاذب بعضها ببعض؛ هذه هي <b>الرابطة الأيونية</b>، مثل <span class=\"math\">NaCl</span> و<span class=\"math\">CaCl₂</span>.",
        "أما إذا كان الطرفان لافلزين فإنهما لا يفضلان فقد الإلكترونات ولا كسبها بسهولة، بل <b>يتشاركان</b> زوجاً من الإلكترونات فتتكوّن <b>رابطة تساهمية</b>، مثل جزيء الماء <span class=\"math\">H₂O</span> وغاز ثاني أكسيد الكربون <span class=\"math\">CO₂</span>."
      ],
      fig: '<div class="el-compare"><div><b><svg class="ic"><use href="#i-atom"/></svg>رابطة أيونية</b>بين أيون موجب وأيون سالب (فلز + لا فلز عادةً): تجاذب كهربائي قوي، مثل NaCl.</div><div><b><svg class="ic"><use href="#i-shield"/></svg>رابطة تساهمية</b>بين ذرتين لافلزيتين تتشاركان الإلكترونات، مثل H₂O و CO₂.</div></div>',
      q: {
        text: "أيّ مركّب تُتوقع له رابطة أيونية؟",
        options: ["<span class=\"math\">H₂O</span>", "<span class=\"math\">CO₂</span>", "<span class=\"math\">NaCl</span>", "<span class=\"math\">O₂</span>"],
        correct: 2,
        explain: "Na فلز و Cl لا فلز: ينتقل الإلكترون من الصوديوم إلى الكلور فتتكوّن أيونات Na⁺ و Cl⁻ ترتبط برابطة أيونية."
      }
    },
    {
      id: "s5",
      title: "من الجدول الدوري إلى الأيون",
      body: [
        "موقع العنصر في الجدول الدوري يخبرنا بأيونَه الشائع! فلزات <b>المجموعة 1</b> تفقد إلكتروناً واحداً (شحنة +1)، وفلزات <b>المجموعة 2</b> تفقد إلكترونين (شحنة +2)، و<span class=\"math\">Al</span> في المجموعة 13 يفقد ثلاثة إلكترونات (+3).",
        "في الجهة المقابلة: <b>هالوجينات المجموعة 17</b> تكسب إلكتروناً واحداً (شحنة −1)، وعناصر <b>المجموعة 16</b> مثل الأكسجين والكبريت تكسب إلكترونين (شحنة −2). أما <b>الغازات النبيلة</b> في المجموعة 18 فمستقرة ولا تكوّن أيونات بسهولة."
      ],
      fig: '<div class="el-rule-list"><div class="el-rule-row"><b>المجموعة 1</b> تفقد إلكتروناً واحداً → <span class="chip-ion">Na⁺</span> <span class="chip-ion">K⁺</span></div><div class="el-rule-row"><b>المجموعة 2</b> تفقد إلكترونين → <span class="chip-ion">Mg²⁺</span> <span class="chip-ion">Ca²⁺</span></div><div class="el-rule-row"><b>المجموعة 17</b> تكسب إلكتروناً واحداً → <span class="chip-ion is-neg">Cl⁻</span> <span class="chip-ion is-neg">F⁻</span></div><div class="el-rule-row"><b>المجموعة 16</b> تكسب إلكترونين → <span class="chip-ion is-neg">O²⁻</span> <span class="chip-ion is-neg">S²⁻</span></div><div class="el-rule-row"><b>المجموعة 18</b> غازات نبيلة مستقرة → <span class="chip-ion is-noble">He</span> <span class="chip-ion is-noble">Ne</span> <span class="chip-ion is-noble">Ar</span></div></div>',
      q: {
        text: "عنصر في المجموعة 2 يشكّل عادةً أيوناً بشحنة:",
        options: ["<span class=\"math\">+1</span>", "<span class=\"math\">+2</span>", "<span class=\"math\">−1</span>", "<span class=\"math\">−2</span>"],
        correct: 1,
        explain: "فلزات المجموعة 2 تفقد إلكترونين، فيحمل أيونها شحنة +2 مثل Mg²⁺ و Ca²⁺."
      }
    }
  ];

  /* ---------- الحالة ---------- */

  function defaultState() {
    return { xp: 0, found: {}, lesson: { step: 0, quiz: {} }, quizBest: 0, quizBonus: false, badges: [], tableSeen: [] };
  }

  var state = defaultState();

  function loadState() {
    var saved = Lab.storeGet(STORE_KEY, null);
    var base = defaultState();
    if (saved && typeof saved === "object") {
      base.xp = Number(saved.xp) || 0;
      base.found = saved.found && typeof saved.found === "object" ? saved.found : {};
      base.lesson = { step: Number(saved.lesson && saved.lesson.step) || 0, quiz: (saved.lesson && saved.lesson.quiz) || {} };
      base.quizBest = Number(saved.quizBest) || 0;
      base.quizBonus = !!saved.quizBonus;
      base.badges = Array.isArray(saved.badges) ? saved.badges : [];
      base.tableSeen = Array.isArray(saved.tableSeen) ? saved.tableSeen.map(Number) : [];
    }
    state = base;
  }

  function save() { Lab.storeSet(STORE_KEY, state); }

  function foundCuratedCount() {
    var n = 0;
    CURATED_LIST.forEach(function (c) { if (state.found[c.key]) n++; });
    return n;
  }

  function extraKeys() {
    var out = [];
    Object.keys(state.found).forEach(function (k) { if (!CURATED_MAP[k]) out.push(k); });
    return out;
  }

  function progressUnits() {
    var curated = foundCuratedCount();
    var lesson = 0;
    LESSON.forEach(function (s) { if (state.lesson.quiz[s.id]) lesson++; });
    var quizPassed = state.quizBest >= 6 ? 1 : 0;
    return { curated: curated, lesson: lesson, quizPassed: quizPassed, done: curated + lesson + quizPassed, total: CURATED_LIST.length + LESSON.length + 1 };
  }

  function syncProgress() {
    var u = progressUnits();
    Lab.syncProgress("elements", { done: u.done, total: u.total, xp: state.xp });
  }

  function addXp(n) {
    state.xp = Math.max(0, state.xp + n);
    Lab.setXpChip(state.xp);
  }

  function checkBadges() {
    var fresh = [];
    BADGES.forEach(function (b) {
      if (state.badges.indexOf(b.id) === -1 && b.test(state)) {
        state.badges.push(b.id);
        fresh.push(b);
      }
    });
    fresh.forEach(function (b, i) {
      setTimeout(function () {
        Lab.toast("شارة جديدة: <b>" + b.title + "</b>", { type: "is-badge", icon: "#i-medal", ms: 3200 });
        Lab.sound("pop");
      }, 900 + i * 600);
    });
  }

  /* ---------- أيقونات الأيونات ---------- */

  function ionSymHTML(ion) {
    var sup = ion.charge > 1 ? ion.charge + (ion.sign === "+" ? "+" : "−") : (ion.sign === "+" ? "+" : "−");
    return ion.base + (ion.sub ? "<sub>" + ion.sub + "</sub>" : "") + "<sup>" + sup + "</sup>";
  }

  function chargeText(ion) {
    return (ion.sign === "+" ? "+" : "−") + ion.charge;
  }

  /* ---------- لعبة الدمج ---------- */

  var game = { hand: [], selected: [], phase: "idle", busy: false, product: null, known: false };

  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function dealHand() {
    var cats = shuffle(CATIONS).slice(0, 6);
    var ans = shuffle(ANIONS).slice(0, 6);
    game.hand = shuffle(cats.concat(ans));
    game.selected = [];
    renderHand();
  }

  var MSG_IDLE = '<svg class="ic"><use href="#i-info"/></svg><span>اختر أيوناً موجباً (+) وآخر سالباً (−) من البطاقات… ماذا سيتركّب؟</span>';

  function setMsg(html, cls) {
    var el = $("#mergeMsg");
    el.className = "el-merge-msg" + (cls ? " " + cls : "");
    el.innerHTML = html;
  }

  function resetWorkbench() {
    game.selected = [];
    game.phase = "idle";
    game.product = null;
    game.known = false;
    setMsg(MSG_IDLE, "");
    renderSlots();
    renderHand();
  }

  function renderHand() {
    var host = $("#hand");
    if (!host) return;
    host.innerHTML = game.hand.map(function (key) {
      var ion = IONS[key];
      var fam = FAMILIES[ion.fam];
      var sel = game.selected.indexOf(key) !== -1;
      return '<button class="el-card el-ion-' + ion.fam + ' is-' + (ion.sign === "+" ? "cation" : "anion") + (sel ? " is-selected" : "") + '" type="button" data-ion="' + key + '" aria-pressed="' + (sel ? "true" : "false") + '" title="' + ion.name + '">' +
        '<span class="el-charge" aria-label="الشحنة ' + chargeText(ion) + '">' + chargeText(ion) + "</span>" +
        '<span class="el-sym">' + ionSymHTML(ion) + "</span>" +
        '<span class="el-name">' + ion.name + "</span>" +
        '<span class="el-fam">' + fam.label + "</span>" +
      "</button>";
    }).join("");
    var hc = $("#handCount");
    if (hc) hc.textContent = "(" + game.hand.length + " بطاقة)";
  }

  function slotIonHTML(ion) {
    return '<span class="el-sym">' + ionSymHTML(ion) + '</span><span class="el-name">' + ion.name + "</span>";
  }

  function renderSlots() {
    var cat = null, an = null;
    game.selected.forEach(function (k) { if (IONS[k].sign === "+") cat = k; else an = k; });
    var slotCat = $("#slotCat"), slotAn = $("#slotAn"), slotRes = $("#slotResult");

    if (cat) {
      slotCat.className = "el-slot is-filled el-ion-" + IONS[cat].fam;
      slotCat.innerHTML = '<span class="el-slot-tag">أيون موجب (+)</span>' + slotIonHTML(IONS[cat]);
    } else {
      slotCat.className = "el-slot";
      slotCat.innerHTML = '<span class="el-slot-tag">أيون موجب (+)</span><div class="el-slot-empty"><b>+</b>اختر أيوناً موجباً</div>';
    }
    if (an) {
      slotAn.className = "el-slot is-filled el-ion-" + IONS[an].fam;
      slotAn.innerHTML = '<span class="el-slot-tag">أيون سالب (−)</span>' + slotIonHTML(IONS[an]);
    } else {
      slotAn.className = "el-slot";
      slotAn.innerHTML = '<span class="el-slot-tag">أيون سالب (−)</span><div class="el-slot-empty"><b>−</b>اختر أيوناً سالباً</div>';
    }

    if (game.phase === "merged" && game.product) {
      var p = game.product;
      slotRes.className = "el-slot el-slot--result is-product" + (game.known ? " is-known" : "");
      $("#slotResultBody").innerHTML = '<div class="el-formula">' + p.formula + '</div><div class="el-formula-name">' + p.name + "</div>";
    } else {
      slotRes.className = "el-slot el-slot--result";
      $("#slotResultBody").innerHTML = '<span class="qmark">؟</span>';
    }
  }

  function onCardClick(key) {
    if (game.busy) return;
    if (game.phase === "merged") {
      // بدء دمج جديد: نفرّغ الطاولة ثم نختار البطاقة المضغوطة
      game.phase = "idle";
      game.product = null;
      game.selected = [];
      setMsg(MSG_IDLE, "");
      renderSlots();
    }
    var idx = game.selected.indexOf(key);
    if (idx !== -1) {
      game.selected.splice(idx, 1);
      Lab.sound("click");
      renderSlots();
      renderHand();
      return;
    }
    game.selected.push(key);
    Lab.sound("click");
    renderSlots();
    renderHand();
    if (game.selected.length === 2) {
      game.busy = true;
      setTimeout(tryMerge, 420);
    }
  }

  function tryMerge() {
    var k1 = game.selected[0], k2 = game.selected[1];
    var i1 = IONS[k1], i2 = IONS[k2];
    if (i1.sign === i2.sign) {
      // تنافر
      game.phase = "error";
      Lab.sound("error");
      setMsg('<svg class="ic"><use href="#i-x"/></svg><span><b>شحنتان متشابهتان تتنافران!</b> ' + (i1.sign === "+" ? "الأيونان موجبان" : "الأيونان سالبان") + "، فلا يتكوّن مركّب. اجمع أيوناً موجباً (+) مع أيون سالب (−).</span>", "is-bad");
      var cards = document.querySelectorAll("#hand .el-card.is-selected");
      for (var i = 0; i < cards.length; i++) cards[i].classList.add("is-wrong");
      setTimeout(function () {
        game.phase = "idle";
        game.selected = [];
        game.busy = false;
        setMsg(MSG_IDLE, "");
        renderSlots();
        renderHand();
      }, 700);
      return;
    }
    var catKey = i1.sign === "+" ? k1 : k2;
    var anKey = i1.sign === "+" ? k2 : k1;
    var product = makeCompound(catKey, anKey);
    var isNew = !state.found[product.key];
    var curated = CURATED_MAP[product.key] || null;
    var known = !isNew;
    var gain = 0;
    if (isNew) gain = curated ? XP_CURATED : XP_EXTRA;
    game.product = product;
    game.known = known;
    game.phase = "merged";

    if (isNew) {
      state.found[product.key] = product.formula;
      if (gain > 0) addXp(gain);
    }

    // إزالة البطاقتين من اليد
    game.hand = game.hand.filter(function (k) { return k !== catKey && k !== anKey; });
    game.selected = [catKey, anKey];

    // الرسالة
    var title;
    if (isNew && curated) title = "مركّب جديد في دفترك: <b>" + product.formula + "</b> — " + product.name + (product.common ? " (" + product.common + ")" : "") + " <b>+" + gain + " XP</b>";
    else if (isNew) title = "اكتشاف إضافي رائع: <b>" + product.formula + "</b> — " + product.name + (product.common ? " (" + product.common + ")" : "") + " <b>+" + gain + " XP</b>";
    else title = "مركّب تعرفه مسبقاً: <b>" + product.formula + "</b> — " + product.name + ". جرّب اقتراناً جديداً!";
    setMsg('<svg class="ic"><use href="#i-' + (isNew ? "spark" : "info") + '"/></svg><span><b>' + title + '</b><span class="eqline">' + product.eqline + "</span>" + product.balance + "</span>", isNew ? "is-ok" : "is-warn");

    renderSlots();
    renderHand();

    if (isNew) {
      Lab.sound(curated ? "win" : "success");
      Lab.confetti({ count: 60, y: 0.42 });
      if (curated) Lab.toast("أُضيف <b>" + product.formula + "</b> إلى دفتر المركّبات!", { type: "is-xp", icon: "#i-star", ms: 2600 });
    } else {
      Lab.sound("pop");
    }

    // حفظ وتحديث
    if (isNew) {
      save();
      syncProgress();
      checkBadges();
    }
    renderNotebook(isNew ? product.key : null);
    renderHomeProgress();

    game.busy = false;

    // بطاقات جديدة عند نقص اليد
    if (game.hand.length < 4) {
      setTimeout(function () {
        dealHand();
        Lab.sound("whoosh");
        Lab.toast("وصلت بطاقات جديدة — أكمل الدمج!", { icon: "#i-shuffle", ms: 2200 });
      }, 650);
    }
  }

  function injectIon(key) {
    if (!IONS[key]) return false;
    if (game.phase === "merged" || game.phase === "error") {
      game.phase = "idle";
      game.product = null;
      game.selected = [];
      setMsg(MSG_IDLE, "");
    }
    var ion = IONS[key];
    // إن كان هناك أيون محدد من الشحنة المقابلة نُبقيه ليكتمل الدمج مباشرة
    var keep = game.selected.filter(function (k) { return IONS[k].sign !== ion.sign; }).slice(0, 1);
    if (game.hand.indexOf(key) === -1) {
      // استبدل بطاقة عشوائية من العائلة نفسها (أو أضف إن لم توجد)
      var same = game.hand.filter(function (k) { return IONS[k].sign === ion.sign && game.selected.indexOf(k) === -1; });
      if (same.length) {
        var victim = same[Math.floor(Math.random() * same.length)];
        game.hand = game.hand.map(function (k) { return k === victim ? key : k; });
      } else {
        game.hand.push(key);
      }
    }
    game.selected = keep.concat([key]);
    renderSlots();
    renderHand();
    if (game.selected.length === 2) {
      game.busy = true;
      setTimeout(tryMerge, 520);
    }
    return true;
  }

  function renderNotebook(justKey) {
    var host = $("#notebook");
    if (!host) return;
    var found = 0;
    host.innerHTML = CURATED_LIST.map(function (c) {
      var has = !!state.found[c.key];
      if (has) found++;
      var long = c.formula.replace(/[₀-₉()]/g, "xx").length > 6;
      return '<span class="el-nb' + (has ? " is-found" : "") + (long ? " is-long" : "") + '" title="' + (has ? c.name : "لم يُكتشف بعد") + '">' + (has ? c.formula : "؟") + "</span>";
    }).join("");
    if (justKey) {
      var idx = -1;
      CURATED_LIST.forEach(function (c, i) { if (c.key === justKey) idx = i; });
      if (idx !== -1) {
        var item = host.children[idx];
        if (item) { item.classList.remove("is-found"); void item.offsetWidth; item.classList.add("is-found"); }
      }
    }
    var nc = $("#notebookCount"), mf = $("#mergeFoundCount");
    if (nc) nc.textContent = found + " / " + CURATED_LIST.length;
    if (mf) mf.textContent = String(found);

    var extras = extraKeys();
    var el = $("#extraLine");
    if (el) {
      el.innerHTML = "اكتشافات إضافية خارج الدفتر: <b>" + extras.length + "</b>";
      el.title = extras.slice(-8).map(function (k) { return state.found[k]; }).join(" · ");
    }
    var dna = $("#dnaLine");
    if (dna) {
      if (extras.length) {
        dna.hidden = false;
        dna.innerHTML = "آخر اكتشافاتك: " + extras.slice(-4).map(function (k) {
          var f = state.found[k];
          return '<span class="tag" style="margin:2px;font-size:10.5px"><span class="ltr">' + f + "</span></span>";
        }).join(" ");
      } else {
        dna.hidden = true;
        dna.innerHTML = "";
      }
    }
  }

  function renderLegend() {
    var host = $("#ionLegend");
    if (!host) return;
    var order = ["alkali", "alkaline", "transition", "post", "poly", "nonmetal", "halogen"];
    host.innerHTML = order.map(function (f) {
      return '<span><i style="background:' + FAMILIES[f].soft + ';border-color:#01373c;box-shadow:inset 0 0 0 2px ' + FAMILIES[f].color + '"></i>' + FAMILIES[f].label + "</span>";
    }).join("");
  }

  /* ---------- الجدول الدوري ---------- */

  var currentZ = null;

  function renderPTable() {
    var host = $("#ptable");
    if (!host) return;
    var html = "";
    for (var g = 1; g <= 18; g++) {
      html += '<span class="el-pt-group" style="grid-column:' + g + ';grid-row:1">' + g + "</span>";
    }
    D.ELEMENTS.forEach(function (e) {
      var cat = D.CATS[e.cat];
      html += '<button class="el-pt-tile" type="button" data-z="' + e.z + '" style="grid-column:' + e.group + ";grid-row:" + (e.period + 1) + ";--pt-soft:" + cat.soft + '" aria-label="' + e.ar + ' — ' + e.sym + '">' +
        '<span class="z">' + e.z + '</span><span class="sym">' + e.sym + '</span><span class="ar">' + e.ar + "</span></button>";
    });
    host.innerHTML = html;
    var legend = $("#ptLegend");
    if (legend) {
      legend.innerHTML = Object.keys(D.CATS).map(function (k) {
        return '<span><i style="background:' + D.CATS[k].soft + ';box-shadow:inset 0 0 0 2px ' + D.CATS[k].color + '"></i>' + D.CATS[k].label + "</span>";
      }).join("");
    }
  }

  function renderDetail() {
    var host = $("#elDetail");
    if (!host) return;
    if (currentZ === null) {
      host.innerHTML = '<div class="el-detail-empty"><svg class="ic"><use href="#i-atom"/></svg><b>اضغط على أي عنصر</b><span>لتقرأ بطاقته: عدده الذري وكتلته الذرية ودورته ومجموعته والأيون الذي يكوّنه.</span></div>';
      return;
    }
    var e = null;
    D.ELEMENTS.forEach(function (x) { if (x.z === currentZ) e = x; });
    if (!e) return;
    var cat = D.CATS[e.cat];
    var ionKeys = e.ions ? e.ions.slice() : (e.ion ? [e.ion] : []);
    var ionChips = ionKeys.map(function (k) { return '<span class="ion-disp">' + IONS[k].disp + "</span>"; }).join(" ");
    var btns = ionKeys.map(function (k) {
      return '<button class="btn btn-primary" type="button" data-use-ion="' + k + '"><svg class="ic"><use href="#i-atom"/></svg>استخدم ' + IONS[k].disp + " في الدمج</button>";
    }).join("");
    host.innerHTML =
      '<div class="el-detail-head">' +
        '<div class="el-detail-tile" style="--pt-soft:' + cat.soft + '"><span class="z">' + e.z + '</span><span class="sym">' + e.sym + "</span></div>" +
        "<div><h3>" + e.ar + '</h3><span class="el-detail-cat"><i style="background:' + cat.soft + ';box-shadow:inset 0 0 0 2px ' + cat.color + '"></i>' + cat.label + "</span></div>" +
      "</div>" +
      '<div class="el-detail-rows">' +
        "<div><span>العدد الذري</span><b>" + e.z + "</b></div>" +
        "<div><span>الكتلة الذرية (تقريبية)</span><b>" + e.mass + "</b></div>" +
        "<div><span>الدورة</span><b>" + e.period + "</b></div>" +
        "<div><span>المجموعة</span><b>" + e.group + "</b></div>" +
      "</div>" +
      '<div class="el-detail-ion"><b><svg class="ic"><use href="#i-bolt"/></svg>الأيون الشائع' + (ionKeys.length ? ": " + ionChips : "") + "</b>" + e.ionText + "</div>" +
      (btns ? '<div class="el-detail-actions">' + btns + "</div>" : "") +
      (e.ionText && ionKeys.length ? "" : '<p class="el-pt-note">هذا العنصر لا يملك بطاقة أيون في لعبة الدمج.</p>');
  }

  function selectElement(z) {
    currentZ = z;
    var tiles = document.querySelectorAll(".el-pt-tile");
    for (var i = 0; i < tiles.length; i++) tiles[i].classList.toggle("is-active", Number(tiles[i].getAttribute("data-z")) === z);
    renderDetail();
    if (state.tableSeen.indexOf(z) === -1) {
      state.tableSeen.push(z);
      save();
      syncProgress();
      checkBadges();
      renderHomeProgress();
    }
  }

  /* ---------- الدرس ---------- */

  var wrongLesson = {};

  function renderLessonSteps() {
    var host = $("#lessonSteps");
    if (!host) return;
    host.innerHTML = LESSON.map(function (s, i) {
      var done = !!state.lesson.quiz[s.id];
      var active = i === state.lesson.step;
      return '<li><button class="el-lstep-btn' + (active ? " is-active" : "") + (done ? " is-done" : "") + '" type="button" data-lstep="' + i + '"><span class="el-lstep-num">' + (done ? "✓" : i + 1) + '</span><span class="lbl">' + s.title + "</span></button></li>";
    }).join("");
  }

  function renderLesson() {
    var i = state.lesson.step;
    if (i < 0 || i >= LESSON.length) i = state.lesson.step = 0;
    var s = LESSON[i];
    var done = !!state.lesson.quiz[s.id];
    var wrong = wrongLesson[s.id] || [];
    $("#lessonStepNum").textContent = String(i + 1);
    var doneCount = LESSON.filter(function (x) { return state.lesson.quiz[x.id]; }).length;
    $("#lessonDoneCount").textContent = doneCount + " / " + LESSON.length;
    $("#lessonProgress").style.width = Math.round((doneCount / LESSON.length) * 100) + "%";
    renderLessonSteps();

    var keys = ["أ", "ب", "ج", "د"];
    var opts = s.q.options.map(function (o, oi) {
      var cls = "el-opt";
      if (done && oi === s.q.correct) cls += " is-correct";
      if (wrong.indexOf(oi) !== -1) cls += " is-wrong";
      var disabled = done || wrong.indexOf(oi) !== -1;
      return '<button class="' + cls + '" type="button" data-opt="' + oi + '"' + (disabled ? " disabled" : "") + '><span class="el-opt-key">' + keys[oi] + "</span><span>" + o + "</span></button>";
    }).join("");

    var feedback = "";
    if (done) feedback = '<div class="el-feedback is-ok"><svg class="ic"><use href="#i-check"/></svg><span><b>إجابة صحيحة!</b> ' + s.q.explain + "</span></div>";
    else if (wrong.length) feedback = '<div class="el-feedback is-bad"><svg class="ic"><use href="#i-info"/></svg><span>ليست الإجابة الصحيحة… عُد إلى الفكرة وجرّب خياراً آخر.</span></div>';

    $("#lessonStage").innerHTML =
      "<h3>" + s.title + "</h3>" +
      s.body.map(function (p) { return "<p>" + p + "</p>"; }).join("") +
      '<div class="el-fig">' + s.fig + "</div>" +
      '<div class="el-check"><h4><svg class="ic"><use href="#i-help"/></svg>سؤال سريع: ' + s.q.text + "</h4>" +
      '<div class="el-opts">' + opts + "</div>" +
      '<div id="lessonFeedback">' + feedback + "</div></div>";

    $("#lessonPrev").disabled = i === 0;
    var nextBtn = $("#lessonNext");
    if (i === LESSON.length - 1) {
      nextBtn.innerHTML = 'إلى لعبة الدمج <svg class="ic"><use href="#i-atom"/></svg>';
      nextBtn.dataset.last = "1";
    } else {
      nextBtn.innerHTML = 'التالي <svg class="ic"><use href="#i-chevron"/></svg>';
      delete nextBtn.dataset.last;
    }
  }

  function answerLesson(oi) {
    var s = LESSON[state.lesson.step];
    if (!s || state.lesson.quiz[s.id]) return;
    var wrong = wrongLesson[s.id] || (wrongLesson[s.id] = []);
    if (wrong.indexOf(oi) !== -1) return;
    if (oi === s.q.correct) {
      state.lesson.quiz[s.id] = true;
      addXp(XP_LESSON);
      checkBadges();
      save();
      syncProgress();
      Lab.sound("success");
      Lab.confetti({ count: 40, y: 0.5 });
      Lab.toast("إجابة صحيحة! <b>+" + XP_LESSON + " XP</b>", { type: "is-xp", icon: "#i-star", ms: 2400 });
      renderLesson();
      renderHomeProgress();
    } else {
      wrong.push(oi);
      Lab.sound("error");
      renderLesson();
    }
  }

  /* ---------- التحدي ---------- */

  var quiz = null;

  function startQuiz() {
    quiz = { order: shuffle(QUIZ.map(function (_, i) { return i; })), idx: 0, score: 0, marks: {}, picked: null, answered: false, done: false };
    renderQuiz();
  }

  function renderQuiz() {
    var host = $("#quizCard");
    if (!host) return;
    if (!quiz || quiz.done) { renderQuizResult(); return; }
    var q = QUIZ[quiz.order[quiz.idx]];
    var dots = quiz.order.map(function (_, i) {
      var cls = "el-quiz-dot";
      if (i < quiz.idx) cls += quiz.marks[i] ? " is-ok" : " is-bad";
      else if (i === quiz.idx) cls += " is-now";
      return '<span class="' + cls + '"></span>';
    }).join("");
    var keys = ["أ", "ب", "ج", "د"];
    var opts = q.options.map(function (o, oi) {
      var cls = "el-opt";
      if (quiz.answered) {
        if (oi === q.correct) cls += " is-correct";
        else if (oi === quiz.picked) cls += " is-wrong";
      }
      return '<button class="' + cls + '" type="button" data-qopt="' + oi + '"' + (quiz.answered ? " disabled" : "") + '><span class="el-opt-key">' + keys[oi] + "</span><span>" + o + "</span></button>";
    }).join("");
    var fb = "";
    if (quiz.answered) {
      var ok = quiz.picked === q.correct;
      fb = '<div class="el-feedback ' + (ok ? "is-ok" : "is-bad") + '"><svg class="ic"><use href="' + (ok ? "#i-check" : "#i-x") + '"/></svg><span>' + (ok ? "<b>إجابة صحيحة! +8 XP</b> " : "<b>إجابة غير صحيحة.</b> ") + q.explain + "</span></div>";
    }
    host.innerHTML =
      '<div class="el-quiz-top"><span>السؤال <b class="num">' + (quiz.idx + 1) + '</b> من <b class="num">' + QUIZ.length + "</b></span>" +
        '<div class="el-quiz-dots" aria-hidden="true">' + dots + "</div>" +
        '<span>نقاطك: <b class="num">' + quiz.score + "</b></span></div>" +
      '<h3 class="el-quiz-q">' + q.q + "</h3>" +
      '<div class="el-opts">' + opts + "</div>" +
      "<div>" + fb + "</div>" +
      '<div class="el-quiz-foot"><span></span><button class="btn btn-primary" type="button" id="quizNextBtn"' + (quiz.answered ? "" : " hidden") + ">" + (quiz.idx === QUIZ.length - 1 ? "اعرض النتيجة" : "السؤال التالي") + ' <svg class="ic"><use href="#i-chevron"/></svg></button></div>';
  }

  function answerQuiz(oi) {
    if (!quiz || quiz.done || quiz.answered) return;
    var q = QUIZ[quiz.order[quiz.idx]];
    quiz.answered = true;
    quiz.picked = oi;
    var ok = oi === q.correct;
    quiz.marks[quiz.idx] = ok;
    if (ok) {
      quiz.score++;
      addXp(XP_QUIZ);
      Lab.sound("success");
    } else Lab.sound("error");
    save();
    renderQuiz();
    renderHomeProgress();
  }

  function nextQuiz() {
    if (!quiz || !quiz.answered) return;
    if (quiz.idx < QUIZ.length - 1) {
      quiz.idx++;
      quiz.answered = false;
      quiz.picked = null;
      renderQuiz();
    } else finishQuiz();
  }

  function finishQuiz() {
    quiz.done = true;
    var prevBest = state.quizBest;
    if (quiz.score > state.quizBest) state.quizBest = quiz.score;
    var bonusGiven = false;
    if (quiz.score >= 6 && !state.quizBonus) {
      state.quizBonus = true;
      bonusGiven = true;
      addXp(XP_QUIZ_BONUS);
    }
    checkBadges();
    save();
    syncProgress();
    renderHomeProgress();
    renderQuizResult();
    if (quiz.score >= 6) {
      Lab.sound("win");
      Lab.confetti({ count: 110, y: 0.4 });
    } else Lab.sound("pop");
    if (state.quizBest > prevBest) Lab.toast("أفضل نتيجة جديدة: <b>" + state.quizBest + " / 8</b>", { type: "is-badge", icon: "#i-trophy", ms: 3000 });
    else if (bonusGiven) Lab.toast("مكافأة التحدي <b>+" + XP_QUIZ_BONUS + " XP</b>", { type: "is-xp", icon: "#i-star", ms: 2800 });
  }

  function renderQuizResult() {
    var host = $("#quizCard");
    if (!host) return;
    var score = quiz ? quiz.score : 0;
    var passed = score >= 6;
    var title = score === 8 ? "علامة كاملة! أنت كيميائي المختبر" : passed ? "ممتاز! أتقنت دمج الأيونات" : score >= 4 ? "جيد… بقيت خطوة صغيرة" : "لا بأس؛ راجع الدرس ثم عُد";
    var msg = score === 8
      ? "ثمانية من ثمانية! الشحنات والصيغ والروابط واضحة تماماً عندك."
      : passed
        ? "أجبت عن " + score + " من 8. راجع الأسئلة التي أخطأت فيها ثم جرّب مرة أخرى."
        : "أجبت عن " + score + " من 8. عُد إلى الدرس وركّز على قاعدة التعادل وكتابة الصيغ، ثم أعد التحدي.";
    host.innerHTML =
      '<div class="el-quiz-result">' +
        '<span class="medal" aria-hidden="true"><svg class="ic"><use href="#i-trophy"/></svg></span>' +
        "<h3>" + title + "</h3>" +
        '<p class="score-line">نتيجتك: <b class="num" dir="ltr">' + score + " / " + QUIZ.length + '</b> · أفضل نتيجة: <b class="num" dir="ltr">' + state.quizBest + " / " + QUIZ.length + "</b></p>" +
        '<p class="score-line">' + msg + "</p>" +
        '<div class="btn-row">' +
          '<button class="btn btn-primary" type="button" id="quizRetryBtn"><svg class="ic"><use href="#i-refresh"/></svg>أعد التحدي</button>' +
          '<button class="btn btn-ghost" type="button" data-view="merge"><svg class="ic"><use href="#i-atom"/></svg>إلى لعبة الدمج</button>' +
        "</div>" +
      "</div>";
  }

  /* ---------- الرئيسية والتقدّم ---------- */

  function renderHomeProgress() {
    var u = progressUnits();
    var info = Lab.levelInfo(state.xp);
    Lab.setXpChip(state.xp);
    var map = {
      homeXp: String(state.xp),
      progLevelBadge: String(info.level),
      progTitleText: "المستوى " + info.level + ": " + info.title,
      progSubText: state.xp + " نقطة خبرة" + (info.next ? " · التالي عند " + info.next : " · أعلى مستوى"),
      progFound: u.curated + " / " + CURATED_LIST.length,
      progLesson: u.lesson + " / " + LESSON.length,
      progQuiz: state.quizBest + " / " + QUIZ.length,
      quizBestBadge: state.quizBest + " / " + QUIZ.length
    };
    Object.keys(map).forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.textContent = map[id];
    });
    var bar = $("#progBar");
    if (bar) bar.style.width = info.pct + "%";
    var badgesHost = $("#homeBadges");
    if (badgesHost) {
      badgesHost.innerHTML = BADGES.map(function (b) {
        var on = state.badges.indexOf(b.id) !== -1;
        return '<div class="badge-item' + (on ? " is-on" : "") + '" title="' + b.desc + '">' +
          '<span class="badge-ic" aria-hidden="true"><svg class="ic"><use href="#i-' + (on ? b.icon : "lock") + '"/></svg></span>' +
          "<div><b>" + b.title + "</b><small>" + (on ? b.desc : "مقفلة — " + b.desc) + "</small></div></div>";
      }).join("");
    }
  }

  /* ---------- الأحداث ---------- */

  function bind() {
    // بطاقات الأيونات
    var hand = $("#hand");
    if (hand) hand.addEventListener("click", function (ev) {
      var card = ev.target.closest ? ev.target.closest("[data-ion]") : null;
      if (!card || card.classList.contains("is-used")) return;
      onCardClick(card.getAttribute("data-ion"));
    });

    $("#reshuffleBtn").addEventListener("click", function () {
      if (game.busy) return;
      Lab.sound("whoosh");
      game.phase = "idle";
      game.product = null;
      setMsg(MSG_IDLE, "");
      dealHand();
      renderSlots();
      Lab.toast("بطاقات جديدة جاهزة على الطاولة!", { icon: "#i-shuffle", ms: 1800 });
    });

    // الجدول الدوري
    var pt = $("#ptable");
    if (pt) pt.addEventListener("click", function (ev) {
      var tile = ev.target.closest ? ev.target.closest("[data-z]") : null;
      if (!tile) return;
      Lab.sound("click");
      selectElement(Number(tile.getAttribute("data-z")));
    });
    var detail = $("#elDetail");
    if (detail) detail.addEventListener("click", function (ev) {
      var b = ev.target.closest ? ev.target.closest("[data-use-ion]") : null;
      if (!b) return;
      var key = b.getAttribute("data-use-ion");
      Lab.sound("pop");
      injectIon(key);
      Lab.go("merge");
      Lab.toast("أضفنا <b>" + IONS[key].disp + "</b> إلى بطاقاتك — اختر أيوناً آخر لدمجه!", { icon: "#i-atom", ms: 3000 });
    });

    // الدرس
    var steps = $("#lessonSteps");
    if (steps) steps.addEventListener("click", function (ev) {
      var b = ev.target.closest ? ev.target.closest("[data-lstep]") : null;
      if (!b) return;
      state.lesson.step = Number(b.getAttribute("data-lstep"));
      save();
      Lab.sound("click");
      renderLesson();
    });
    var stageEl = $("#lessonStage");
    if (stageEl) stageEl.addEventListener("click", function (ev) {
      var b = ev.target.closest ? ev.target.closest("[data-opt]") : null;
      if (!b || b.disabled) return;
      answerLesson(Number(b.getAttribute("data-opt")));
    });
    $("#lessonPrev").addEventListener("click", function () {
      if (state.lesson.step > 0) { state.lesson.step--; save(); Lab.sound("click"); renderLesson(); }
    });
    $("#lessonNext").addEventListener("click", function () {
      if (state.lesson.step === LESSON.length - 1) { Lab.sound("click"); Lab.go("merge"); return; }
      state.lesson.step++; save(); Lab.sound("click"); renderLesson();
    });

    // التحدي
    var quizCard = $("#quizCard");
    if (quizCard) quizCard.addEventListener("click", function (ev) {
      var opt = ev.target.closest ? ev.target.closest("[data-qopt]") : null;
      if (opt) { if (!opt.disabled) answerQuiz(Number(opt.getAttribute("data-qopt"))); return; }
      if (ev.target.closest && ev.target.closest("#quizNextBtn")) { nextQuiz(); return; }
      if (ev.target.closest && ev.target.closest("#quizRetryBtn")) { Lab.sound("click"); startQuiz(); }
    });
  }

  /* ---------- الإقلاع ---------- */

  loadState();
  renderLegend();
  renderPTable();
  renderDetail();
  dealHand();
  resetWorkbench();
  renderNotebook(null);

  Lab.router({
    views: ["home", "learn", "merge", "table", "quiz"],
    onChange: function (view) {
      if (view === "learn") renderLesson();
      else if (view === "merge") { renderNotebook(null); if (game.phase === "idle" && !game.selected.length) { setMsg(MSG_IDLE, ""); renderSlots(); } }
      else if (view === "table") renderDetail();
      else if (view === "quiz") { if (!quiz || quiz.done) startQuiz(); else renderQuiz(); }
      else renderHomeProgress();
    }
  });
  bind();
  renderHomeProgress();
  Lab.setXpChip(state.xp);
  syncProgress();
})();
