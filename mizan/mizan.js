/* ==========================================================================
   ميزان الكفتين — منطق المحطة
   ========================================================================== */
(function () {
  "use strict";

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var STORE_KEY = "mizan.v1";
  var XP_LESSON = 8, XP_MISSION_EQ = 15, XP_MISSION_INEQ = 20, XP_QUIZ = 8, XP_QUIZ_BONUS = 15;

  /* ---------- البيانات ---------- */

  var MISSIONS = [
    { id: "e1", op: "=", a: 1, b: 4, c: 0, d: 9, name: "البداية السهلة" },
    { id: "e2", op: "=", a: 2, b: 3, c: 0, d: 11, name: "خطوتان" },
    { id: "e3", op: "=", a: 3, b: -5, c: 0, d: 7, name: "أضف لتوازن" },
    { id: "e4", op: "=", a: 5, b: 2, c: 3, d: 10, name: "x في الطرفين" },
    { id: "e5", op: "=", a: 6, b: 1, c: 2, d: 13, name: "أربع قطع" },
    { id: "e6", op: "=", a: -1, b: 7, c: 0, d: 2, name: "السالب لا يخيفنا" },
    { id: "i1", op: "<", a: 1, b: 3, c: 0, d: 7, name: "أصغر من" },
    { id: "i2", op: "≤", a: 2, b: 0, c: 0, d: 10, name: "أصغر أو يساوي" },
    { id: "i3", op: "<", a: -2, b: 4, c: 0, d: 10, name: "انقلاب الإشارة" },
    { id: "i4", op: "≥", a: -2, b: 1, c: 0, d: 7, name: "سالب من البداية" }
  ];

  var BADGES = [
    { id: "first", title: "أول موازنة", desc: "حللت أول مهمة في المختبر.", icon: "scale", test: function (s, u) { return u.solved >= 1; } },
    { id: "lesson", title: "قارئ الميزان", desc: "أجبت عن أسئلة الدرس الخمسة.", icon: "book", test: function (s, u) { return u.lesson >= 5; } },
    { id: "negative", title: "صديق السالب", desc: "حللت متراجحة بالقسمة على عدد سالب.", icon: "flip", test: function (s) { return !!(s.solved.i3 || s.solved.i4); } },
    { id: "all", title: "عازل المجهول", desc: "أنجزت المهام العشر كلها.", icon: "medal", test: function (s, u) { return u.solved >= MISSIONS.length; } },
    { id: "quiz", title: "بطل التحدي", desc: "أحرزت 7 من 8 أو أكثر في التحدي.", icon: "trophy", test: function (s) { return s.quizBest >= 7; } },
    { id: "expert", title: "خبير الميزان", desc: "جمعت 180 نقطة خبرة.", icon: "star", test: function (s) { return s.xp >= 180; } }
  ];

  var QUIZ = [
    { q: "أيّ عملية تُبقي الميزان متوازناً؟", options: ["أضف 3 إلى الكفّة اليسرى فقط", "اطرح 3 من الكفّتين معاً", "اضرب الكفّة اليمنى في 2", "انزع 3 من الكفّة اليسرى فقط"], correct: 1, explain: "التوازن يحفظه تنفيذ العملية نفسها على الطرفين معاً." },
    { q: "حلّ المعادلة: <span class=\"math\">x + 7 = 12</span>", options: ["<span class=\"math\">x = 19</span>", "<span class=\"math\">x = 5</span>", "<span class=\"math\">x = 7</span>", "<span class=\"math\">x = 12</span>"], correct: 1, explain: "اطرح 7 من الطرفين: x = 12 − 7 = 5." },
    { q: "حلّ المعادلة: <span class=\"math\">3x = 21</span>", options: ["<span class=\"math\">x = 18</span>", "<span class=\"math\">x = 24</span>", "<span class=\"math\">x = 7</span>", "<span class=\"math\">x = 63</span>"], correct: 2, explain: "اقسم الطرفين على 3: x = 21 ÷ 3 = 7." },
    { q: "ما حلّ المتراجحة <span class=\"math\">−2x < 8</span>؟", options: ["<span class=\"math\">x < −4</span>", "<span class=\"math\">x > −4</span>", "<span class=\"math\">x < 4</span>", "<span class=\"math\">x > 4</span>"], correct: 1, explain: "نقسم على −2 فنقلب الإشارة: −2x < 8 تصبح x > −4." },
    { q: "عند قسمة طرفي متراجحة على عدد سالب…", options: ["تبقى الإشارة كما هي", "تنقلب الإشارة", "نحذف الإشارة", "تصبح متراجحة بلا حل"], correct: 1, explain: "القسمة على عدد سالب تقلب اتجاه المتراجحة دائماً: 2 < 3 لكن −2 > −3." },
    { q: "كيف نكتب «<span class=\"math\">x</span> أصغر من أو يساوي 3»؟", options: ["<span class=\"math\">x < 3</span>", "<span class=\"math\">x ≤ 3</span>", "<span class=\"math\">x ≥ 3</span>", "<span class=\"math\">x > 3</span>"], correct: 1, explain: "«أصغر أو يساوي» رمزها ≤، فـ 3 نفسه جزء من الحل." },
    { q: "أيّ عدد يحقق المتراجحة <span class=\"math\">x > −1</span>؟", options: ["<span class=\"math\">x = −2</span>", "<span class=\"math\">x = −1</span>", "<span class=\"math\">x = 0</span>", "<span class=\"math\">x = −5</span>"], correct: 2, explain: "الصفر أكبر من −1، أما −1 و−2 و−5 فلا تحقق المتراجحة." },
    { q: "في المعادلة <span class=\"math\">4x − 3 = 17</span>، ما أول خطوة مناسبة؟", options: ["اقسم الطرفين على 4", "أضف 3 إلى الطرفين", "اطرح 4 من الطرفين", "اضرب الطرفين في −1"], correct: 1, explain: "أضف 3 للطرفين فتصبح 4x = 20، ثم اقسم على 4." }
  ];

  var LESSON = [
    {
      id: "s1",
      title: "المعادلة ميزانٌ عادل",
      body: [
        "تخيّل أن المعادلة ميزانٌ في مختبر: الكفّة اليسرى تحمل الطرف الأيسر، والكفّة اليمنى تحمل الطرف الأيمن، وعلامة <span class=\"math\">=</span> تقول إن الوزنين متساويان تماماً.",
        "ما دمت تفعل الشيء نفسه في الكفّتين يبقى الميزان متوازناً وتبقى المعادلة صحيحة. هدفنا أن تبقى <span class=\"math\">x</span> وحدها في كفّة واحدة، ويبقى عددٌ في الكفّة الأخرى."
      ],
      fig: '<div class="mz-eqrow"><span class="side is-x">x + 2</span><span class="op">=</span><span class="side">5</span></div><p class="mz-fig-note">كفّتان متساويتان: في اليسرى x و2، وفي اليمنى 5 وحدات.</p>',
      q: {
        text: "أيّ عملية تُبقي الميزان متوازناً؟",
        options: ["أضف 3 إلى الكفّة اليسرى فقط", "اطرح 3 من الكفّتين معاً", "اضرب الكفّة اليمنى في 2", "انزع 3 من الكفّة اليسرى فقط"],
        correct: 1,
        explain: "التوازن يحفظه تنفيذ العملية نفسها على الطرفين معاً."
      }
    },
    {
      id: "s2",
      title: "الجمع والطرح: أزل ما حول x",
      body: [
        "في المعادلة <span class=\"math\">x + 4 = 9</span> تقول الكفّة اليسرى: «x وبجانبها 4 وحدات». لنُفرد x نطرح 4 من الكفّتين: تختفي الوحدات الأربع من اليسار، وننقص 4 من اليمين.",
        "المهم أن يكون العدد نفسه من الطرفين؛ فطرح 4 من طرف واحد فقط يُخلّ بالتوازن. وإذا كان العدد مطروحاً من x (مثل <span class=\"math\">x − 2 = 6</span>) أضفنا 2 إلى الطرفين."
      ],
      fig: '<div class="mz-eqrow"><span class="side is-x">x + 4</span><span class="op">=</span><span class="side">9</span></div><span class="mz-opbadge">اطرح 4 من الطرفين</span><div class="mz-eqrow"><span class="side is-sol">x</span><span class="op">=</span><span class="side is-sol">5</span></div>',
      q: {
        text: "حلّ المعادلة: <span class=\"math\">x + 6 = 10</span>",
        options: ["<span class=\"math\">x = 4</span>", "<span class=\"math\">x = 16</span>", "<span class=\"math\">x = 6</span>", "<span class=\"math\">x = 10</span>"],
        correct: 0,
        explain: "اطرح 6 من الطرفين: x = 10 − 6 = 4."
      }
    },
    {
      id: "s3",
      title: "الضرب والقسمة: وزّع بالتساوي",
      body: [
        "في المعادلة <span class=\"math\">3x = 12</span> تعني <span class=\"math\">3x</span> ثلاث قطع متطابقة من x. إذا قسمنا محتوى الكفّتين على 3 بالتساوي، تبقى قطعة x واحدة في اليسار و4 وحدات في اليمين.",
        "وبالمثل: إذا كان معامل x أكبر من 1، نقسم الطرفين على هذا المعامل. ولا نقسم أبداً على الصفر."
      ],
      fig: '<div class="mz-eqrow"><span class="side is-x">3x</span><span class="op">=</span><span class="side">12</span></div><span class="mz-opbadge">اقسم الطرفين على 3</span><div class="mz-eqrow"><span class="side is-sol">x</span><span class="op">=</span><span class="side is-sol">4</span></div>',
      q: {
        text: "حلّ المعادلة: <span class=\"math\">4x = 20</span>",
        options: ["<span class=\"math\">x = 5</span>", "<span class=\"math\">x = 16</span>", "<span class=\"math\">x = 24</span>", "<span class=\"math\">x = 80</span>"],
        correct: 0,
        explain: "اقسم الطرفين على 4: x = 20 ÷ 4 = 5."
      }
    },
    {
      id: "s4",
      title: "المتراجحات: لماذا تنقلب الإشارة؟",
      body: [
        "في المتراجحة لا نقول «الطرفان متساويان» بل «أصغر» أو «أكبر». الميزان هنا مائل قليلاً: الكفّة الأخفّ ترتفع، والإشارة تخبرنا أيّ الطرفين أصغر.",
        "وإذا ضربنا طرفي متراجحة أو قسمناها على عدد سالب انقلبت الإشارة. انظر: <span class=\"math\">2 < 3</span>، لكن بعد الضرب في <span class=\"math\">−1</span> تصبح <span class=\"math\">−2 > −3</span>. لذلك: <span class=\"math\">−2x < 6</span> تصبح بعد القسمة على <span class=\"math\">−2</span>: <span class=\"math\">x > −3</span>."
      ],
      fig: '<div class="mz-eqrow"><span class="side is-x">−2x</span><span class="op is-ineq">&lt;</span><span class="side">6</span></div><span class="mz-opbadge is-danger">اقسم الطرفين على −2: تنقلب الإشارة!</span><div class="mz-eqrow"><span class="side is-sol">x</span><span class="op is-ineq is-flip">&gt;</span><span class="side is-sol">−3</span></div>',
      q: {
        text: "ما حلّ المتراجحة <span class=\"math\">−3x > 9</span>؟",
        options: ["<span class=\"math\">x > −3</span>", "<span class=\"math\">x < −3</span>", "<span class=\"math\">x > 3</span>", "<span class=\"math\">x < 3</span>"],
        correct: 1,
        explain: "اقسم على −3 (عدد سالب) فتنقلب الإشارة: x < 9 ÷ (−3) = −3."
      }
    },
    {
      id: "s5",
      title: "اقرأ الحل على مستقيم الأعداد",
      body: [
        "حلّ المتراجحة ليس عدداً واحداً بل مجموعة أعداد لا نهائية. نمثّلها على مستقيم الأعداد: في <span class=\"math\">x < 4</span> نضع دائرة <b>مفتوحة</b> عند 4 لأن 4 غير داخلة في الحل (العلامة <span class=\"math\">&lt;</span> بلا تساوٍ)، ونظلّل نحو الأعداد الأصغر.",
        "أما في <span class=\"math\">x ≥ 1</span> فالدائرة <b>مملوءة</b> لأن 1 داخلة في الحل، والتظليل نحو الأعداد الأكبر. وللتأكد عوّض عدداً من المجال المظلّل وتحقق من المتراجحة الأصلية."
      ],
      fig: '<div class="mz-numline-fig">' + numberLineSVG("<", 4, "تمثيل الحل x أصغر من 4") + '</div><p class="mz-fig-note">x &lt; 4: دائرة مفتوحة عند 4، وتظليل نحو الأعداد الأصغر.</p><div class="mz-numline-fig">' + numberLineSVG("≥", 1, "تمثيل الحل x أكبر من أو يساوي 1") + '</div><p class="mz-fig-note">x ≥ 1: دائرة مملوءة عند 1، وتظليل نحو الأعداد الأكبر.</p>',
      q: {
        text: "أيّ تمثيل يناسب المتراجحة <span class=\"math\">x ≥ 2</span>؟",
        options: ["دائرة مفتوحة عند 2 وتظليل إلى اليمين", "دائرة مملوءة عند 2 وتظليل إلى اليمين", "دائرة مفتوحة عند 2 وتظليل إلى اليسار", "دائرة مملوءة عند 2 وتظليل إلى اليسار"],
        correct: 1,
        explain: "العلامة ≥ تُدخل العدد 2 (دائرة مملوءة)، و x أكبر من 2 فالتظليل نحو الأعداد الأكبر (اليمين)."
      }
    }
  ];

  /* ---------- الحالة ---------- */

  function defaultState() {
    return { xp: 0, solved: {}, lesson: { step: 0, quiz: {} }, quizBest: 0, quizBonus: false, badges: [], lastMission: "" };
  }

  var state = defaultState();

  function loadState() {
    var saved = Lab.storeGet(STORE_KEY, null);
    var base = defaultState();
    if (saved && typeof saved === "object") {
      base.xp = Number(saved.xp) || 0;
      base.solved = saved.solved && typeof saved.solved === "object" ? saved.solved : {};
      base.lesson = { step: Number(saved.lesson && saved.lesson.step) || 0, quiz: (saved.lesson && saved.lesson.quiz) || {} };
      base.quizBest = Number(saved.quizBest) || 0;
      base.quizBonus = !!saved.quizBonus;
      base.badges = Array.isArray(saved.badges) ? saved.badges : [];
      base.lastMission = saved.lastMission || "";
    }
    state = base;
  }

  function save() { Lab.storeSet(STORE_KEY, state); }

  function progressUnits() {
    var solved = 0, lesson = 0;
    MISSIONS.forEach(function (m) { if (state.solved[m.id]) solved++; });
    LESSON.forEach(function (s) { if (state.lesson.quiz[s.id]) lesson++; });
    var quizPassed = state.quizBest >= 6 ? 1 : 0;
    return { solved: solved, lesson: lesson, quizPassed: quizPassed, done: solved + lesson + quizPassed, total: MISSIONS.length + LESSON.length + 1 };
  }

  function syncProgress() {
    var u = progressUnits();
    Lab.syncProgress("mizan", { done: u.done, total: u.total, xp: state.xp });
  }

  function addXp(n) {
    state.xp = Math.max(0, state.xp + n);
    Lab.setXpChip(state.xp);
  }

  function checkBadges() {
    var u = progressUnits();
    var fresh = [];
    BADGES.forEach(function (b) {
      if (state.badges.indexOf(b.id) === -1 && b.test(state, u)) {
        state.badges.push(b.id);
        fresh.push(b);
      }
    });
    fresh.forEach(function (b, i) {
      setTimeout(function () {
        Lab.toast("شارة جديدة: <b>" + b.title + "</b>", { type: "is-badge", icon: "#i-medal", ms: 3200 });
        Lab.sound("pop");
      }, 700 + i * 500);
    });
  }

  /* ---------- أدوات الرياضيات والعرض ---------- */

  function fmtInt(n) { return String(n).replace("-", "\u200E−"); }

  function fmtLinear(a, b) {
    var s = "";
    if (a !== 0) {
      if (a === 1) s = "x";
      else if (a === -1) s = "−x";
      else s = (a < 0 ? "−" : "") + Math.abs(a) + "x";
      if (b > 0) s += " + " + b;
      else if (b < 0) s += " − " + Math.abs(b);
    } else {
      s = fmtInt(b);
    }
    return s;
  }

  function fmtRel(m) { return fmtLinear(m.a, m.b) + " " + m.op + " " + fmtLinear(m.c, m.d); }

  function flipOp(op) {
    return { "<": ">", ">": "<", "≤": "≥", "≥": "≤", "=": "=" }[op];
  }

  function panTokens(a, b) {
    var h = "";
    if (a === 0 && b === 0) return '<span class="mz-tok mz-tok--zero">0</span>';
    if (a > 0) {
      if (a <= 2) for (var i = 0; i < a; i++) h += '<span class="mz-tok mz-tok--x">x</span>';
      else h += '<span class="mz-tok mz-tok--xwide">' + a + "x</span>";
    } else if (a < 0) {
      h += '<span class="mz-tok mz-tok--neg">' + (a === -1 ? "−x" : "−" + Math.abs(a) + "x") + "</span>";
    }
    if (b > 0) {
      if (b <= 3) for (var j = 0; j < b; j++) h += '<span class="mz-tok mz-tok--one">1</span>';
      else h += '<span class="mz-tok mz-tok--goldwide">' + b + "</span>";
    } else if (b < 0) {
      h += '<span class="mz-tok mz-tok--neg">−' + Math.abs(b) + "</span>";
    }
    return h;
  }

  function numberLineSVG(kind, val, aria) {
    var W = 480, H = 88, left = 36, right = 444, y = 46;
    var lo = val - 4, hi = val + 4;
    var px = function (v) { return left + (v - lo) * (right - left) / (hi - lo); };
    var s = '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + (aria || "") + '">';
    s += '<line x1="' + (left - 10) + '" x2="' + (right + 10) + '" y1="' + y + '" y2="' + y + '" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>';
    s += '<path d="M' + (right + 20) + " " + y + " l-8 -5.5 v11 z\" fill=\"currentColor\"/>";
    s += '<path d="M' + (left - 20) + " " + y + " l8 -5.5 v11 z\" fill=\"currentColor\"/>";
    for (var v = lo; v <= hi; v++) {
      var x = px(v);
      s += '<line x1="' + x + '" x2="' + x + '" y1="' + (y - 5) + '" y2="' + (y + 5) + '" stroke="currentColor" stroke-width="2"/>';
      s += '<text x="' + x + '" y="' + (y + 25) + '" text-anchor="middle" font-size="13" font-weight="700" fill="currentColor" font-family="Hacen Algeria, Tahoma, sans-serif" direction="ltr">' + fmtInt(v) + "</text>";
    }
    var xv = px(val);
    if (kind === "=") {
      s += '<circle cx="' + xv + '" cy="' + y + '" r="8.5" fill="var(--gold-bright)" stroke="currentColor" stroke-width="3"/>';
    } else {
      var dir = (kind === ">" || kind === "≥") ? 1 : -1;
      var x0 = xv, x1 = dir === 1 ? right + 8 : left - 8;
      s += '<line class="nl-ray" x1="' + x0 + '" x2="' + x1 + '" y1="' + y + '" y2="' + y + '" stroke-width="7" stroke-linecap="round"/>';
      s += '<path class="nl-rayf" d="M' + (x1 + dir * 14) + " " + y + " l" + (-dir * 16) + ' -9 v18 z"/>';
      var closed = (kind === "≤" || kind === "≥");
      s += '<circle class="' + (closed ? "nl-full" : "nl-open") + '" cx="' + xv + '" cy="' + y + '" r="8.5" stroke="currentColor" stroke-width="3.2"/>';
    }
    s += "</svg>";
    return s;
  }

  /* ---------- منطق العملات ---------- */

  function isSolved(st) {
    return (st.a === 1 && st.b === 0 && st.c === 0) || (st.c === 1 && st.d === 0 && st.a === 0);
  }

  function isDivisible(st, k) {
    return k !== 0 && st.a % k === 0 && st.b % k === 0 && st.c % k === 0 && st.d % k === 0;
  }

  function applyRaw(st, op) {
    var n = { a: st.a, b: st.b, c: st.c, d: st.d, op: st.op };
    if (op.kind === "add") { n.b += op.k; n.d += op.k; }
    else if (op.kind === "sub") { n.b -= op.k; n.d -= op.k; }
    else if (op.kind === "subx") { n.a -= op.k; n.c -= op.k; }
    else if (op.kind === "div") {
      n.a /= op.k; n.b /= op.k; n.c /= op.k; n.d /= op.k;
      if (op.k < 0) n.op = flipOp(n.op);
    }
    return n;
  }

  function opDesc(op) {
    if (op.kind === "add") return "أضف " + op.k + " إلى الطرفين";
    if (op.kind === "sub") return "اطرح " + op.k + " من الطرفين";
    if (op.kind === "subx") return "اطرح " + op.k + "x من الطرفين";
    return "اقسم الطرفين على " + fmtInt(op.k);
  }

  function hintOps(st) {
    var ops = [];
    var ks = {};
    [1, 2, 3, 4, 5, 6, Math.abs(st.b), Math.abs(st.d)].forEach(function (k) { if (k >= 1 && k <= 30) ks[k] = true; });
    Object.keys(ks).forEach(function (key) {
      var k = Number(key);
      ops.push({ kind: "add", k: k });
      if (st.b >= k && st.d >= k) ops.push({ kind: "sub", k: k });
    });
    if (st.a > 0 && st.c > 0 && st.a !== st.c) {
      ops.push({ kind: "subx", k: Math.min(st.a, st.c) });
    }
    for (var m = 1; m <= 6; m++) {
      [1, -1].forEach(function (sign) {
        if (m === 1 && sign === 1) return;
        if (isDivisible(st, sign * m)) ops.push({ kind: "div", k: sign * m });
      });
    }
    return ops;
  }

  function findHint(st) {
    if (isSolved(st)) return null;
    var key = function (s) { return s.a + "," + s.b + "," + s.c + "," + s.d + "," + s.op; };
    var start = { a: st.a, b: st.b, c: st.c, d: st.d, op: st.op };
    var queue = [{ s: start, first: null, depth: 0 }];
    var seen = {};
    seen[key(start)] = true;
    var guard = 0;
    while (queue.length && guard++ < 5000) {
      var cur = queue.shift();
      if (cur.depth >= 6) continue;
      var ops = hintOps(cur.s);
      for (var i = 0; i < ops.length; i++) {
        var ns = applyRaw(cur.s, ops[i]);
        if (Math.abs(ns.a) > 24 || Math.abs(ns.c) > 24 || Math.abs(ns.b) > 70 || Math.abs(ns.d) > 70) continue;
        var nk = key(ns);
        if (seen[nk]) continue;
        seen[nk] = true;
        var first = cur.first || ops[i];
        if (isSolved(ns)) return first;
        queue.push({ s: ns, first: first, depth: cur.depth + 1 });
      }
    }
    return null;
  }

  function solutionInfo(st) {
    var isIneq = st.op !== "=";
    var op = st.op, val;
    if (st.a === 1 && st.c === 0) val = st.d - st.b;
    else { val = st.b - st.d; if (isIneq) op = flipOp(op); } // x انفردت في الطرف الأيمن
    return { op: op, val: val, isIneq: isIneq, kind: isIneq ? op : "=", text: "x " + op + " " + fmtInt(val) };
  }

  /* ---------- حالة المختبر ---------- */

  var work = null;
  var wrongLesson = {};

  function startMission(id) {
    var m = null;
    MISSIONS.forEach(function (x) { if (x.id === id) m = x; });
    if (!m) m = MISSIONS[0];
    work = {
      mission: m, a: m.a, b: m.b, c: m.c, d: m.d, op: m.op,
      history: [], hint: null, solved: false, k: 1, m: 2, mNeg: false
    };
    state.lastMission = m.id;
    save();
    renderSidebar();
    renderLab(false);
    renderHomeProgress();
  }

  function isValidOp(st, op) {
    if (isSolved(st)) return false;
    if (op.kind === "add") return op.k >= 1 && op.k <= 12;
    if (op.kind === "sub") return op.k >= 1 && st.b >= op.k && st.d >= op.k;
    if (op.kind === "subx") return op.k >= 1 && st.a >= op.k && st.c >= op.k && st.a !== st.c;
    if (op.kind === "div") return Math.abs(op.k) >= 1 && Math.abs(op.k) <= 12 && isDivisible(st, op.k);
    return false;
  }

  function applyOp(op) {
    if (!work || !isValidOp(work, op)) {
      Lab.sound("error");
      return;
    }
    if (op.kind === "div" && op.k < 0 && work.op !== "=") Lab.sound("spark");
    else Lab.sound("tap");
    // إذا كان اللعب على مهمة محلولة سابقاً، نعيدها "غير محلولة" أثناء الحل الجديد
    work.history.push({ a: work.a, b: work.b, c: work.c, d: work.d, op: work.op, desc: opDesc(op) });
    var next = applyRaw(work, op);
    work.a = next.a; work.b = next.b; work.c = next.c; work.d = next.d; work.op = next.op;
    work.hint = null;
    work.solved = false;
    afterChange(true);
  }

  function afterChange(flash) {
    var solved = isSolved(work);
    if (solved && !work.solved) {
      work.solved = true;
      var first = !state.solved[work.mission.id];
      if (first) {
        state.solved[work.mission.id] = true;
        var gain = work.mission.op === "=" ? XP_MISSION_EQ : XP_MISSION_INEQ;
        addXp(gain);
        checkBadges();
        save();
        syncProgress();
        Lab.sound("win");
        setTimeout(function () { Lab.confetti({ count: 72, y: 0.46 }); }, 220);
        Lab.toast("أحسنت! حللت «" + work.mission.name + "» <b>+" + gain + " XP</b>", { type: "is-xp", icon: "#i-medal", ms: 3000 });
      } else {
        Lab.sound("success");
      }
    }
    renderSidebar();
    renderLab(flash);
    renderHomeProgress();
  }

  function undo() {
    if (!work || !work.history.length) return;
    var prev = work.history.pop();
    work.a = prev.a; work.b = prev.b; work.c = prev.c; work.d = prev.d; work.op = prev.op;
    work.hint = null;
    work.solved = isSolved(work);
    Lab.sound("click");
    renderLab(true);
  }

  function renderSidebar() {
    var eqHost = $("#missionsEq"), ineqHost = $("#missionsIneq");
    if (!eqHost || !ineqHost) return;
    var html = function (m) {
      var active = work && work.mission.id === m.id;
      var solved = !!state.solved[m.id];
      return '<button class="mz-mission' + (active ? " is-active" : "") + (solved ? " is-solved" : "") + '" type="button" data-mission="' + m.id + '" aria-pressed="' + (active ? "true" : "false") + '">' +
        '<span class="mz-mission-eq">' + fmtRel(m) + "</span>" +
        '<span class="mz-mission-state" aria-hidden="true"><svg class="ic"><use href="' + (solved ? "#i-check" : "#i-chevron") + '"/></svg></span>' +
        "</button>";
    };
    eqHost.innerHTML = MISSIONS.filter(function (m) { return m.op === "="; }).map(html).join("");
    ineqHost.innerHTML = MISSIONS.filter(function (m) { return m.op !== "="; }).map(html).join("");
    var count = MISSIONS.filter(function (m) { return state.solved[m.id]; }).length;
    var a = $("#labSolvedCount"), b = $("#labSideSolved");
    if (a) a.textContent = String(count);
    if (b) b.textContent = count + " / " + MISSIONS.length;
  }

  function renderLab(flash) {
    if (!work) return;
    var st = work;
    var solved = isSolved(st);
    var isIneq = st.op !== "=";

    // اللوحة
    var board = $("#eqBoard");
    board.innerHTML =
      '<span class="mz-eq-side' + (st.a !== 0 ? " has-x" : "") + '">' + fmtLinear(st.a, st.b) + "</span>" +
      '<span class="mz-eq-op' + (isIneq ? " is-ineq" : "") + '">' + st.op + "</span>" +
      '<span class="mz-eq-side' + (st.c !== 0 ? " has-x" : "") + '">' + fmtLinear(st.c, st.d) + "</span>";
    if (flash) {
      board.classList.remove("is-flash");
      void board.offsetWidth;
      board.classList.add("is-flash");
    }

    // العنوان والنوع
    var kind = $("#labKind");
    kind.className = "mz-kind" + (isIneq ? " is-ineq" : "");
    kind.innerHTML = '<svg class="ic"><use href="' + (isIneq ? "#i-flip" : "#i-scale") + '"/></svg>' + (isIneq ? "متراجحة" : "معادلة");
    $("#labMissionTitle").textContent = "مهمة: " + st.mission.name;

    // الكفّتان
    $("#itemsL").innerHTML = panTokens(st.a, st.b);
    $("#itemsR").innerHTML = panTokens(st.c, st.d);
    $("#labelL").textContent = fmtLinear(st.a, st.b);
    $("#labelR").textContent = fmtLinear(st.c, st.d);
    var scale = $("#scale");
    var tilt = 0;
    if (st.op === "<" || st.op === "≤") tilt = 6;
    else if (st.op === ">" || st.op === "≥") tilt = -6;
    scale.style.setProperty("--tilt", tilt + "deg");
    scale.classList.toggle("is-solved", solved);

    // الحالة
    var status = $("#scaleStatus");
    if (solved) {
      status.className = "mz-status is-ok";
      status.innerHTML = '<svg class="ic"><use href="#i-check"/></svg>أحسنت! انفردت x في طرف لوحدها — اقرأ الحل أدناه.';
    } else if (st.op === "=") {
      status.className = "mz-status";
      status.innerHTML = '<svg class="ic"><use href="#i-scale"/></svg>الكفّتان متوازنتان: الطرفان متساويان.';
    } else if (st.op === "<" || st.op === "≤") {
      status.className = "mz-status";
      status.innerHTML = '<svg class="ic"><use href="#i-info"/></svg>الكفّة اليسرى أخفّ: الطرف الأيسر أصغر من الأيمن.';
    } else {
      status.className = "mz-status";
      status.innerHTML = '<svg class="ic"><use href="#i-info"/></svg>الكفّة اليسرى أثقل: الطرف الأيسر أكبر من الأيمن.';
    }

    // سجل الخطوات + التلميح
    var hist = $("#historyChips");
    var chips = st.history.map(function (h, i) {
      return '<span class="mz-chip"><b>' + (i + 1) + ".</b> " + h.desc + "</span>";
    });
    if (st.hint && !solved) {
      chips.push('<button class="mz-chip mz-chip--hint" type="button" data-apply-hint="1" title="اضغط لتنفيذ الخطوة المقترحة"><svg class="ic"><use href="#i-bulb"/></svg>تلميح: ' + opDesc(st.hint) + "</button>");
    }
    if (!chips.length && !solved) {
      chips.push('<span class="mz-chip"><svg class="ic"><use href="#i-info"/></svg>لم تنفّذ أي عملية بعد — اختر أداة من الأسفل</span>');
    }
    hist.innerHTML = chips.join("");
    $("#hintBtn").disabled = solved;

    // أدوات الجمع والطرح
    var k = st.k;
    $("#kVal").textContent = String(k);
    $("#addK").textContent = String(k);
    $("#subK").textContent = String(k);
    var opAdd = { kind: "add", k: k }, opSub = { kind: "sub", k: k };
    $("#addBtn").disabled = !isValidOp(st, opAdd);
    $("#subBtn").disabled = !isValidOp(st, opSub);
    var noteAdd = $("#addSubNote");
    if (solved) noteAdd.textContent = "المهمة منجزة — يمكنك التراجع أو إعادة الحل.";
    else if (st.b < k || st.d < k) noteAdd.textContent = "لا يمكن طرح " + k + ": إحدى الكفّتين تحمل أقل من " + k + " وحدات.";
    else noteAdd.textContent = "أضف أو اطرح العدد نفسه من الكفّتين.";

    // أدوات القسمة
    var mSigned = st.mNeg ? -st.m : st.m;
    var mVal = $("#mVal");
    mVal.innerHTML = fmtInt(mSigned) + " <small>÷</small>";
    mVal.classList.toggle("is-neg", st.mNeg);
    $("#divM").textContent = fmtInt(mSigned);
    var opDiv = { kind: "div", k: mSigned };
    var divValid = isValidOp(st, opDiv);
    $("#divBtn").disabled = !divValid;
    var signBtn = $("#signBtn");
    signBtn.classList.toggle("btn-gold", st.mNeg);
    signBtn.classList.toggle("btn-ghost", !st.mNeg);
    signBtn.setAttribute("aria-pressed", st.mNeg ? "true" : "false");
    signBtn.textContent = st.mNeg ? "القسمة على عدد سالب: مفعّلة (−)" : "القسمة على عدد سالب (−)";
    var noteDiv = $("#divNote");
    noteDiv.className = "mz-tool-note";
    if (solved) noteDiv.textContent = "المهمة منجزة.";
    else if (!divValid) noteDiv.textContent = "القسمة على " + fmtInt(mSigned) + " لا تعطي أعداداً صحيحة للطرفين؛ جرّب أولاً الجمع أو الطرح.";
    else if (st.mNeg && isIneq) { noteDiv.textContent = "تنبيه: القسمة على عدد سالب تقلب إشارة المتراجحة!"; noteDiv.classList.add("is-warn"); }
    else noteDiv.textContent = "اقسم محتوى الكفّتين بالتساوي (العدد ≠ 0).";

    // أداة حدود x
    var xActions = $("#xToolActions"), xNote = $("#xNote");
    if (st.a > 0 && st.c > 0 && st.a !== st.c) {
      var kx = Math.min(st.a, st.c);
      xActions.innerHTML = '<button class="btn btn-primary" type="button" data-subx="' + kx + '"' + (solved ? " disabled" : "") + ">اطرح " + kx + "x من الطرفين</button>";
      xNote.textContent = "x موجودة في الطرفين: اطرح الحدّ الأصغر ( " + kx + "x ) من الطرفين لتجمعها في طرف واحد.";
    } else if (st.a > 0 && st.c > 0 && st.a === st.c) {
      xActions.innerHTML = '<button class="btn btn-ghost" type="button" disabled>معاملا x متساويان</button>';
      xNote.textContent = "معاملا x متساويان؛ فكّر ماذا يحدث لو طرحت الحدّين معاً.";
    } else {
      xActions.innerHTML = "";
      xNote.textContent = "x في طرف واحد فقط. استخدم الجمع أو الطرح لعزلها، ثم اقسم على معاملها.";
    }

    // بطاقة النتيجة
    renderResult(solved);
  }

  function renderResult(solved) {
    var box = $("#resultBox");
    if (!box) return;
    if (!solved) { box.hidden = true; box.innerHTML = ""; return; }
    var info = solutionInfo(work);
    var m = work.mission;
    var check;
    if (info.isIneq) {
      var ex = info.val + ((info.op === ">" || info.op === "≥") ? 2 : -2);
      var l = m.a * ex + m.b, r = m.c * ex + m.d;
      check = "تحقّق بمثال: عند <b>x = " + fmtInt(ex) + "</b> يصبح الطرف الأيسر <b>" + fmtInt(l) + "</b> والطرف الأيمن <b>" + fmtInt(r) + "</b>، والعلاقة <b>" + m.op + "</b> محقّقة ✓. كل عدد في المجال المظلّل يحقق المتراجحة.";
    } else {
      var lv = m.a * info.val + m.b, rv = m.c * info.val + m.d;
      check = "تحقّق: عوّض <b>x = " + fmtInt(info.val) + "</b> في المعادلة الأصلية <b>" + fmtRel(m) + "</b> → الطرف الأيسر <b>" + fmtInt(lv) + "</b> والطرف الأيمن <b>" + fmtInt(rv) + "</b> ✓";
    }
    // المهمة التالية
    var idx = -1;
    MISSIONS.forEach(function (x, i) { if (x.id === m.id) idx = i; });
    var next = MISSIONS[idx + 1] || null;
    var actionHtml = next
      ? '<button class="btn btn-gold" type="button" data-next="' + next.id + '"><svg class="ic"><use href="#i-chevron"/></svg>المهمة التالية</button>'
      : '<button class="btn btn-gold" type="button" data-goto="quiz"><svg class="ic"><use href="#i-trophy"/></svg>اذهب إلى التحدي</button>';
    var aria = info.isIneq ? "تمثيل الحل " + info.text + " على مستقيم الأعداد" : "تمثيل الحل x يساوي " + fmtInt(info.val) + " على مستقيم الأعداد";
    box.innerHTML =
      "<div>" +
        '<h3><svg class="ic"><use href="#i-medal"/></svg>' + (info.isIneq ? "حلّ المتراجحة جاهز" : "أحسنت! انفردت x") + "</h3>" +
        '<div class="mz-result-val">' + info.text + "</div>" +
        '<p class="mz-result-check">' + check + "</p>" +
      "</div>" +
      '<div class="mz-result-actions">' + actionHtml +
        '<button class="btn btn-ghost" type="button" data-reset="1"><svg class="ic"><use href="#i-refresh"/></svg>أعد الحل</button>' +
      "</div>" +
      '<div class="mz-numline">' + numberLineSVG(info.kind, info.val, aria) + "</div>";
    box.hidden = false;
  }

  /* ---------- الدرس ---------- */

  function renderLessonSteps() {
    var host = $("#lessonSteps");
    if (!host) return;
    host.innerHTML = LESSON.map(function (s, i) {
      var done = !!state.lesson.quiz[s.id];
      var active = i === state.lesson.step;
      return '<li><button class="mz-lstep-btn' + (active ? " is-active" : "") + (done ? " is-done" : "") + '" type="button" data-lstep="' + i + '">' +
        '<span class="mz-lstep-num">' + (done ? "✓" : i + 1) + "</span>" +
        '<span class="lbl">' + s.title + "</span></button></li>";
    }).join("");
  }

  function renderLesson() {
    var i = state.lesson.step;
    if (i < 0 || i >= LESSON.length) i = state.lesson.step = 0;
    var s = LESSON[i];
    var done = !!state.lesson.quiz[s.id];
    var wrong = wrongLesson[s.id] || [];
    var answered = done;
    $("#lessonStepNum").textContent = String(i + 1);
    var doneCount = LESSON.filter(function (x) { return state.lesson.quiz[x.id]; }).length;
    $("#lessonDoneCount").textContent = doneCount + " / " + LESSON.length;
    $("#lessonProgress").style.width = Math.round((doneCount / LESSON.length) * 100) + "%";
    renderLessonSteps();

    var opts = s.q.options.map(function (o, oi) {
      var cls = "mz-opt";
      var key = ["أ", "ب", "ج", "د"][oi];
      var inner = '<span class="mz-opt-key">' + key + "</span><span>" + o + "</span>";
      if (done && oi === s.q.correct) cls += " is-correct";
      if (wrong.indexOf(oi) !== -1) cls += " is-wrong";
      var disabled = done || wrong.indexOf(oi) !== -1;
      return '<button class="' + cls + '" type="button" data-opt="' + oi + '"' + (disabled ? " disabled" : "") + ">" + inner + "</button>";
    }).join("");

    var feedback = "";
    if (done) {
      feedback = '<div class="mz-feedback is-ok"><svg class="ic"><use href="#i-check"/></svg><span><b>إجابة صحيحة!</b> ' + s.q.explain + "</span></div>";
    } else if (wrong.length) {
      feedback = '<div class="mz-feedback is-bad"><svg class="ic"><use href="#i-info"/></svg><span>ليست الإجابة الصحيحة… عُد إلى الفكرة وجرّب خياراً آخر.</span></div>';
    }

    $("#lessonStage").innerHTML =
      "<h3>" + s.title + "</h3>" +
      s.body.map(function (p) { return "<p>" + p + "</p>"; }).join("") +
      '<div class="mz-lesson-fig">' + s.fig + "</div>" +
      '<div class="mz-check">' +
        '<h4><svg class="ic"><use href="#i-help"/></svg>سؤال سريع: ' + s.q.text + "</h4>" +
        '<div class="mz-opts">' + opts + "</div>" +
        '<div id="lessonFeedback">' + feedback + "</div>" +
      "</div>";

    $("#lessonPrev").disabled = i === 0;
    var nextBtn = $("#lessonNext");
    if (i === LESSON.length - 1) {
      nextBtn.innerHTML = 'إلى المختبر <svg class="ic"><use href="#i-scale"/></svg>';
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

  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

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
      var cls = "mz-quiz-dot";
      if (i < quiz.idx) cls += quiz.marks[i] ? " is-ok" : " is-bad";
      else if (i === quiz.idx) cls += " is-now";
      return '<span class="' + cls + '"></span>';
    }).join("");
    var keys = ["أ", "ب", "ج", "د"];
    var opts = q.options.map(function (o, oi) {
      var cls = "mz-opt";
      if (quiz.answered) {
        if (oi === q.correct) cls += " is-correct";
        else if (oi === quiz.picked) cls += " is-wrong";
      }
      return '<button class="' + cls + '" type="button" data-qopt="' + oi + '"' + (quiz.answered ? " disabled" : "") + '><span class="mz-opt-key">' + keys[oi] + "</span><span>" + o + "</span></button>";
    }).join("");
    var fb = "";
    if (quiz.answered) {
      var ok = quiz.picked === q.correct;
      fb = '<div class="mz-feedback ' + (ok ? "is-ok" : "is-bad") + '"><svg class="ic"><use href="' + (ok ? "#i-check" : "#i-x") + '"/></svg><span>' + (ok ? "<b>إجابة صحيحة! +8 XP</b> " : "<b>إجابة غير صحيحة.</b> ") + q.explain + "</span></div>";
    }
    host.innerHTML =
      '<div class="mz-quiz-top"><span>السؤال <b class="num">' + (quiz.idx + 1) + '</b> من <b class="num">' + QUIZ.length + "</b></span>" +
        '<div class="mz-quiz-dots" aria-hidden="true">' + dots + "</div>" +
        '<span>نقاطك: <b class="num">' + quiz.score + "</b></span></div>" +
      '<h3 class="mz-quiz-q">' + q.q + "</h3>" +
      '<div class="mz-opts">' + opts + "</div>" +
      '<div id="quizFeedback">' + fb + "</div>" +
      '<div class="mz-quiz-foot"><span></span><button class="btn btn-primary" type="button" id="quizNextBtn"' + (quiz.answered ? "" : " hidden") + ">" + (quiz.idx === QUIZ.length - 1 ? "اعرض النتيجة" : "السؤال التالي") + ' <svg class="ic"><use href="#i-chevron"/></svg></button></div>';
  }

  function answerQuiz(oi) {
    if (!quiz || quiz.done || quiz.answered) return;
    var q = QUIZ[quiz.order[quiz.idx]];
    quiz.answered = true;
    quiz.picked = oi;
    quiz.marks = quiz.marks || {};
    var ok = oi === q.correct;
    quiz.marks[quiz.idx] = ok;
    if (ok) {
      quiz.score++;
      addXp(XP_QUIZ);
      Lab.sound("success");
    } else {
      Lab.sound("error");
    }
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
    } else {
      finishQuiz();
    }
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
    } else {
      Lab.sound("pop");
    }
    if (state.quizBest > prevBest) Lab.toast("أفضل نتيجة جديدة: <b>" + state.quizBest + " / 8</b>", { type: "is-badge", icon: "#i-trophy", ms: 3000 });
    else if (bonusGiven) Lab.toast("مكافأة التحدي <b>+" + XP_QUIZ_BONUS + " XP</b>", { type: "is-xp", icon: "#i-star", ms: 2800 });
  }

  function renderQuizResult() {
    var host = $("#quizCard");
    if (!host) return;
    var score = quiz ? quiz.score : 0;
    var passed = score >= 6;
    var title = score === 8 ? "علامة كاملة! أنت أستاذ الميزان" : score >= 6 ? "ممتاز! أتقنت فكرة الميزان" : score >= 4 ? "جيد… بقيت خطوة صغيرة" : "لا بأس؛ راجع الدرس ثم عُد";
    var msg = score === 8
      ? "ثمانية من ثمانية! كل أفكار الدرس واضحة عندك."
      : passed
        ? "أجبت عن " + score + " من 8. راجع الأسئلة التي أخطأت فيها ثم جرّب مرة أخرى."
        : "أجبت عن " + score + " من 8. عُد إلى الدرس وخذ وقتك في خطوة المتراجحات، ثم أعد التحدي.";
    host.innerHTML =
      '<div class="mz-quiz-result">' +
        '<span class="medal" aria-hidden="true"><svg class="ic"><use href="#i-trophy"/></svg></span>' +
        "<h3>" + title + "</h3>" +
        '<p class="score-line">نتيجتك: <b class="num" dir="ltr">' + score + " / " + QUIZ.length + "</b> · أفضل نتيجة: <b class=\"num\" dir=\"ltr\">" + state.quizBest + " / " + QUIZ.length + "</b></p>" +
        '<p class="score-line">' + msg + "</p>" +
        '<div class="btn-row">' +
          '<button class="btn btn-primary" type="button" id="quizRetryBtn"><svg class="ic"><use href="#i-refresh"/></svg>أعد التحدي</button>' +
          '<button class="btn btn-ghost" type="button" data-view="lab"><svg class="ic"><use href="#i-scale"/></svg>إلى المختبر</button>' +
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
      progMissions: u.solved + " / " + MISSIONS.length,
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
    // المهام
    var side = $(".mz-side");
    if (side) side.addEventListener("click", function (ev) {
      var btn = ev.target.closest ? ev.target.closest("[data-mission]") : null;
      if (!btn) return;
      Lab.sound("click");
      startMission(btn.getAttribute("data-mission"));
    });

    // سجل الخطوات (تنفيذ التلميح)
    var hist = $("#historyChips");
    if (hist) hist.addEventListener("click", function (ev) {
      var btn = ev.target.closest ? ev.target.closest("[data-apply-hint]") : null;
      if (!btn || !work || !work.hint) return;
      applyOp(work.hint);
    });

    // أزرار الأدوات
    $("#kMinus").addEventListener("click", function () { if (!work) return; work.k = Math.max(1, work.k - 1); Lab.sound("click"); renderLab(false); });
    $("#kPlus").addEventListener("click", function () { if (!work) return; work.k = Math.min(12, work.k + 1); Lab.sound("click"); renderLab(false); });
    $("#mMinus").addEventListener("click", function () { if (!work) return; work.m = Math.max(2, work.m - 1); Lab.sound("click"); renderLab(false); });
    $("#mPlus").addEventListener("click", function () { if (!work) return; work.m = Math.min(6, work.m + 1); Lab.sound("click"); renderLab(false); });
    $("#signBtn").addEventListener("click", function () { if (!work) return; work.mNeg = !work.mNeg; Lab.sound("click"); renderLab(false); });
    $("#addBtn").addEventListener("click", function () { if (work) applyOp({ kind: "add", k: work.k }); });
    $("#subBtn").addEventListener("click", function () { if (work) applyOp({ kind: "sub", k: work.k }); });
    $("#divBtn").addEventListener("click", function () { if (work) applyOp({ kind: "div", k: work.mNeg ? -work.m : work.m }); });
    $("#hintBtn").addEventListener("click", function () {
      if (!work || isSolved(work)) return;
      work.hint = findHint(work);
      Lab.sound("pop");
      if (!work.hint) Lab.toast("لا توجد خطوة مناسبة من هذه الحالة — اضغط «إعادة».", { icon: "#i-info" });
      renderLab(false);
    });
    $("#undoBtn").addEventListener("click", undo);
    $("#resetBtn").addEventListener("click", function () {
      if (!work) return;
      Lab.sound("click");
      startMission(work.mission.id);
    });

    // أزرار داخل أدوات حدود x والنتيجة (تفويض)
    var main = $(".mz-main");
    if (main) main.addEventListener("click", function (ev) {
      var t = ev.target.closest ? ev.target.closest("[data-subx],[data-next],[data-goto],[data-reset]") : null;
      if (!t) return;
      if (t.hasAttribute("data-subx")) {
        if (work) applyOp({ kind: "subx", k: Number(t.getAttribute("data-subx")) });
      } else if (t.hasAttribute("data-next")) {
        Lab.sound("click");
        startMission(t.getAttribute("data-next"));
        var stage = $("#labStage");
        if (stage) stage.scrollIntoView({ behavior: "smooth", block: "start" });
      } else if (t.hasAttribute("data-goto")) {
        Lab.go(t.getAttribute("data-goto"));
      } else if (t.hasAttribute("data-reset")) {
        Lab.sound("click");
        if (work) startMission(work.mission.id);
      }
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
      if (state.lesson.step === LESSON.length - 1) { Lab.sound("click"); Lab.go("lab"); return; }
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
  Lab.router({
    views: ["home", "learn", "lab", "quiz"],
    onChange: function (view) {
      if (view === "learn") renderLesson();
      else if (view === "lab") {
        if (!work) startMission(state.lastMission || MISSIONS[0].id);
        else { renderSidebar(); renderLab(false); }
      } else if (view === "quiz") {
        if (!quiz || quiz.done) startQuiz();
        else renderQuiz();
      } else {
        renderHomeProgress();
      }
    }
  });
  bind();
  renderHomeProgress();
  Lab.setXpChip(state.xp);
  syncProgress();
})();
