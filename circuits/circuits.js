/* ==========================================================================
   مخبر الدارات — منطق المحطة (قانون أوم، التسلسل، التوازي، الاحتراق)
   ========================================================================== */
(function () {
  "use strict";

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var STORE_KEY = "circuits.v1";

  var RL = 10;                          // مقاومة كل مصباح (أوم)
  var LAMP_IMAX = [0.60, 0.40];         // أقصى تيار يتحمله L₁ ثم L₂ (أمبير)
  var PMAX = LAMP_IMAX[0] * LAMP_IMAX[0] * RL; // 3.6 واط = مقياس الإضاءة الكامل (عند 0.60 A)
  var V_MIN = 3, V_MAX = 15, R_MIN = 0, R_MAX = 20, BURN_DELAY = 600;

  var XP_LESSON = 8, XP_MISSION = 15, XP_QUIZ = 8, XP_QUIZ_BONUS = 15;

  /* ---------- البيانات ---------- */

  var MISSIONS = [
    { id: "m_series_lit", title: "أشعل المصباحين على التسلسل", desc: "اختر توصيل التسلسل، ثم أغلق المفتاح." },
    { id: "m_parallel_lit", title: "أشعل المصباحين على التوازي", desc: "بدّل إلى توصيل التوازي وأغلق المفتاح، ولاحظ الفرق في السطوع." },
    { id: "m_parallel_burn", title: "احرق L₂ على التوازي", desc: "في وضع التوازي ارفع الجهد تدريجياً حتى يتجاوز تيار L₂ حده 0.40 A، وراقب L₁." },
    { id: "m_series_burn", title: "احرق L₂ على التسلسل", desc: "في وضع التسلسل ارفع الجهد أو أنقص المقاومة حتى يتجاوز التيار 0.40 A. ماذا يحدث لـ L₁؟" },
    { id: "m_parallel_020", title: "على التوازي: اجعل شدة كل مصباح 0.20 A", desc: "تلميح: V_L = I_L × R_L = 0.20 × 10 = 2 V. اختر جهداً ومقاومة يحققان ذلك (مثلاً V=6 و R=10)." },
    { id: "m_series_safe", title: "على التسلسل: أقصى إضاءة آمنة", desc: "اجعل شدة التيار بين 0.30 A و 0.38 A دون أن يحترق أي مصباح (تلميح: مع R=0 يكفي جهد بين 6.5 V و 7.5 V)." }
  ];

  var BADGES = [
    { id: "first_light", title: "أول ضوء", desc: "أنجزت أول مهمة في المخبر.", icon: "bolt", test: function (s, u) { return u.missions >= 1; } },
    { id: "series_path", title: "الطريق الواحد", desc: "لاحظت انقطاع الدارة على التسلسل عند الاحتراق.", icon: "power", test: function (s) { return !!s.missions.m_series_burn; } },
    { id: "parallel_eng", title: "مهندس التوازي", desc: "أبقيت المصباح الآخر مضيئاً بعد احتراق الأول.", icon: "flip", test: function (s) { return !!s.missions.m_parallel_burn; } },
    { id: "controller", title: "ضابط الدارة", desc: "أتقنت مهمّتَي ضبط شدة التيار.", icon: "sliders", test: function (s) { return !!(s.missions.m_parallel_020 && s.missions.m_series_safe); } },
    { id: "quiz", title: "بطل التحدي", desc: "أحرزت 7 من 8 أو أكثر في التحدي.", icon: "trophy", test: function (s) { return s.quizBest >= 7; } },
    { id: "expert", title: "خبير الدارات", desc: "جمعت 180 نقطة خبرة.", icon: "star", test: function (s) { return s.xp >= 180; } }
  ];

  var QUIZ = [
    { q: "ما وحدة قياس شدة التيار الكهربائي؟", options: ["الفولط (V)", "الأمبير (A)", "الأوم (Ω)", "الواط (W)"], correct: 1, explain: "شدة التيار تُقاس بالأمبير، والجهد بالفولط، والمقاومة بالأوم." },
    { q: "حسب قانون أوم، فإن الجهد <span class=\"math\">V</span> يساوي:", options: ["<span class=\"math\">I ÷ R</span>", "<span class=\"math\">R ÷ I</span>", "<span class=\"math\">I × R</span>", "<span class=\"math\">I + R</span>"], correct: 2, explain: "V = I × R، ومنه I = V ÷ R." },
    { q: "مقاومة قيمتها <span class=\"math\">10 Ω</span> يمر فيها تيار <span class=\"math\">0.3 A</span>. ما الجهد بين طرفيها؟", options: ["<span class=\"math\">0.03 V</span>", "<span class=\"math\">3 V</span>", "<span class=\"math\">30 V</span>", "<span class=\"math\">33.3 V</span>"], correct: 1, explain: "V = I × R = 0.3 × 10 = 3 V." },
    { q: "في دارة على التسلسل، شدة التيار:", options: ["تختلف من مصباح لآخر", "نفسها في كل أجزاء الدارة", "تساوي صفراً دائماً", "تتضاعف عند كل مصباح"], correct: 1, explain: "على التسلسل طريق واحد للتيار، فيمرّ بالشدة نفسها في كل المصابيح." },
    { q: "في دارة على التوازي، الجهد عبر المصباحين:", options: ["متساوٍ", "الأول ضعف الثاني", "مجموعهما يساوي جهد البطارية", "صفر دائماً"], correct: 0, explain: "كل مصباح على التوازي متصل مباشرة بنقطتي التفرع، فالجهد عبرهما واحد." },
    { q: "المصباح <span class=\"math\">L₂</span> يتحمل <span class=\"math\">0.40 A</span> كحد أقصى. ماذا يحدث إذا مرّ فيه تيار <span class=\"math\">0.55 A</span>؟", options: ["يضيء أكثر بأمان", "يحترق", "تزداد مقاومته فقط", "لا شيء"], correct: 1, explain: "0.55 A أكبر من الحد الأقصى 0.40 A، فيتجاوز القدرة المسموحة ويحترق المصباح." },
    { q: "عند زيادة المقاومة <span class=\"math\">R</span> مع ثبات الجهد <span class=\"math\">V</span>، فإن شدة التيار:", options: ["تزداد", "تقلّ", "تبقى ثابتة", "تصبح سالبة"], correct: 1, explain: "I = V ÷ R_eq: المقاومة في المقام، فكلما زادت قلّ التيار." },
    { q: "مصباحان متماثلان على التوازي واحترق أحدهما، ماذا يحدث للآخر؟", options: ["ينطفئ", "يبقى مضيئاً", "يحترق فوراً", "يضيء ثم ينطفئ"], correct: 1, explain: "للمصباح الآخر مساره المستقل، فيبقى مضيئاً (بل يزداد سطوعاً قليلاً)." }
  ];

  var LESSON = [
    {
      id: "s1",
      title: "الدارة وقانون أوم",
      body: [
        "الدارة الكهربائية طريقٌ مغلق تتحرك فيه الشحنات من القطب الموجب للبطارية إلى القطب السالب. البطارية تدفع الشحنات بجهد <span class=\"math\">V</span> (بالفولط)، والمقاومة <span class=\"math\">R</span> (بالأوم) تعارض مرورها، فينتج تيار <span class=\"math\">I</span> (بالأمبير).",
        "العلاقة بين الثلاثة هي <b>قانون أوم</b>: <span class=\"math\">V = I × R</span>. إذا فتحنا المفتاح انقطع الطريق، فلا يمرّ تيار ولو بقي الجهد موجوداً."
      ],
      fig: '<svg class="cx-mini" viewBox="0 0 320 150" role="img" aria-label="مثلث قانون أوم: V في الأعلى و I و R في الأسفل"><path class="tri" d="M160 14 34 126h252z"/><path class="tri" d="M160 14v112M78 74h164" fill="none" stroke-width="3"/><text x="160" y="61" text-anchor="middle" font-size="28" class="t-green">V</text><text x="116" y="111" text-anchor="middle" font-size="26">I</text><text x="204" y="111" text-anchor="middle" font-size="26">R</text></svg><p class="cx-fig-note">غطِّ الحرف الذي تريده: <span class="math">V = I × R</span> · <span class="math">I = V ÷ R</span> · <span class="math">R = V ÷ I</span></p>',
      q: {
        text: "أيّ صيغة صحيحة لقانون أوم؟",
        options: ["<span class=\"math\">V = I ÷ R</span>", "<span class=\"math\">V = I × R</span>", "<span class=\"math\">V = R ÷ I</span>", "<span class=\"math\">I = V × R</span>"],
        correct: 1,
        explain: "V = I × R، ولذلك I = V ÷ R."
      }
    },
    {
      id: "s2",
      title: "التسلسل: طريقٌ واحد للتيار",
      body: [
        "في توصيل <b>التسلسل</b> تصطف العناصر خلف بعضها في طريق واحد: البطارية ثم المقاومة R ثم المصباحان L₁ و L₂. التيار نفسه يمرّ في كل عنصر، فلا يمكن أن يستهلك مصباح تياراً أكثر من الآخر.",
        "أما الجهد فيتقاسمه الجميع، والمقاومة الكلية هي مجموع المقاومات: <span class=\"math\">R_eq = R + R_L + R_L</span>. لو انقطع الطريق في أي نقطة (مصباح محترق مثلاً) توقّف التيار في الدارة كلها."
      ],
      fig: '<div class="cx-eqrow"><span class="side">R_eq = 5 + 10 + 10 = 25 Ω</span><span class="side is-hl">I = 6 ÷ 25 = 0.24 A</span><span class="side is-sky">V_L = 0.24 × 10 = 2.4 V</span></div><p class="cx-fig-note">مثال: بطارية 6 V ومقاومة 5 Ω ومصباحان متماثلان على التسلسل.</p>',
      q: {
        text: "مصباحان متماثلان على التسلسل. ماذا يحدث إذا احترق أحدهما؟",
        options: ["يبقى الآخر مضيئاً", "ينطفئ الآخر لأن الدارة انقطعت", "يزداد سطوع الآخر", "يعمل الآخر بجهد البطارية كاملاً"],
        correct: 1,
        explain: "على التسلسل طريق واحد فقط؛ فاحتراق مصباح يفتح الدارة وينطفئ التيار في كل مكان."
      }
    },
    {
      id: "s3",
      title: "التوازي: طرقٌ متعددة",
      body: [
        "في توصيل <b>التوازي</b> ينقسم التيار عند نقطة التفرع: لكل مصباح فرع خاص به، ثم يجتمع الفرعان من جديد. لذلك يتساوى الجهد عبر المصباحين (كلاهما متصل بنقطتي البطارية عبر المسار نفسه)، بينما يتوزع التيار الكلي بينهما.",
        "المقاومة المكافئة لفرعين متماثلين أصغر من مقاومة مصباح واحد: <span class=\"math\">R_par = R_L ÷ 2 = 5 Ω</span>. لذا تصبح المقاومة الكلية أصغر، والتيار الكلي أكبر… ولهذا يضيء المصباحان على التوازي أسطع مما لو كانا على التسلسل."
      ],
      fig: '<div class="cx-eqrow"><span class="side">R_par = 10 ÷ 2 = 5 Ω</span><span class="side">R_eq = 5 + 5 = 10 Ω</span><span class="side is-hl">I_total = 6 ÷ 10 = 0.6 A</span><span class="side is-sky">V_L = 0.6 × 5 = 3 V</span><span class="side is-sky">I_L = 3 ÷ 10 = 0.3 A</span></div><p class="cx-fig-note">مثال: بطارية 6 V ومقاومة 5 Ω ومصباحان متماثلان على التوازي.</p>',
      q: {
        text: "في دارة على التوازي، أيّ عبارة صحيحة؟",
        options: ["الجهد عبر المصباحين متساوٍ", "شدة التيار في المصباحين تتضاعف دائماً", "المقاومة المكافئة أكبر من مقاومة كل مصباح", "إذا احترق أحدهما ينطفئ الآخر"],
        correct: 0,
        explain: "كل فرع متصل بنقطتي التفرع نفسيهما، فالجهد عبر المصباحين واحد، ولو احترق أحدهما بقي الآخر مضيئاً."
      }
    },
    {
      id: "s4",
      title: "متى يحترق المصباح؟",
      body: [
        "لكل مصباح حدٌّ أقصى لشدّة التيار يتحمله. في مخبرنا مقاومة المصباحين واحدة (<span class=\"math\">10 Ω</span>)، لكن <span class=\"math\">L₁</span> يتحمل حتى <span class=\"math\">0.60 A</span> بينما <span class=\"math\">L₂</span> يتحمل حتى <span class=\"math\">0.40 A</span> فقط. إذا تجاوز التيار في أحد المصباحين حده، زادت القدرة <span class=\"math\">P = I² × R_L</span> عن طاقته فاحترقت فتيلته.",
        "ما يحدث بعد الاحتراق يعتمد على التوصيل: على <b>التسلسل</b> يحترق L₂ الأضعف أولاً فتنقطع الدارة كلها وينطفئ L₁. على <b>التوازي</b> ينفتح فرع L₂ فقط، ويبقى L₁ مضيئاً — بل يزداد سطوعاً قليلاً لأن المقاومة الكلية كبرت والتيار الكلي قلّ."
      ],
      fig: '<div class="cx-eqrow"><span class="side">I_max(L₁) = 0.60 A</span><span class="side">I_max(L₂) = 0.40 A</span><span class="side is-hl">P_max(L₂) = (0.40)² × 10 = 1.6 W</span></div><div class="cx-compare" style="margin-top:8px"><div><b><svg class="ic"><use href="#i-power"/></svg>على التسلسل</b>احتراق مصباح واحد = انقطاع الطريق الوحيد، فتتوقف الدارة كلها.</div><div><b><svg class="ic"><use href="#i-flip"/></svg>على التوازي</b>الفرع المحترق ينفتح، ويبقى المسار الآخر مغلقاً فيواصل المصباح الثاني إضاءته.</div></div>',
      q: {
        text: "المصباح <span class=\"math\">L₂</span> مقاومته <span class=\"math\">10 Ω</span> وأقصى تيار يتحمله <span class=\"math\">0.40 A</span>. ما أقصى قدرة يتحملها؟",
        options: ["<span class=\"math\">4 W</span>", "<span class=\"math\">1.6 W</span>", "<span class=\"math\">0.4 W</span>", "<span class=\"math\">16 W</span>"],
        correct: 1,
        explain: "P = I² × R = (0.40)² × 10 = 0.16 × 10 = 1.6 W."
      }
    },
    {
      id: "s5",
      title: "أيّ توصيل تختار؟",
      body: [
        "لا يوجد توصيل «أفضل» دائماً؛ لكلٍّ استخدامه. <b>التسلسل</b> بسيط ويستهلك تياراً أقل، لكن أي انقطاع في أحد عناصره يوقف الدارة كلها. <b>التوازي</b> يعطي كل مصباح استقلالاً عن الآخرين، لكنه يستهلك تياراً كلياً أكبر من البطارية.",
        "في مخبرنا: L₂ هو الأضعف (يتحمل 0.40 A فقط) لذا يحترق أولاً إذا ارتفع التيار. على التسلسل يقطع احتراقه الدارة كلها، وعلى التوازي يبقى L₁ مضيئاً. جرّب التوصيلين وقارن بنفسك."
      ],
      fig: '<div class="cx-compare"><div><b><svg class="ic"><use href="#i-flip"/></svg>التسلسل</b>تيار واحد للجميع · إضاءة أقل · انقطاع أحدهما يطفئ الجميع.</div><div><b><svg class="ic"><use href="#i-bolt"/></svg>التوازي</b>جهد واحد للجميع · إضاءة أعلى · كل مصباح يعمل باستقلال.</div></div>',
      q: {
        text: "أردت أن يبقى المصباح الثاني مضيئاً إذا احترق الأول. أيّ توصيل تختار؟",
        options: ["التوازي", "التسلسل", "لا فرق بينهما", "أن أفتح المفتاح"],
        correct: 0,
        explain: "على التوازي لكل مصباح فرع مستقل؛ احتراق أحدهما لا يقطع فرع الآخر."
      }
    }
  ];

  /* ---------- الحالة ---------- */

  function defaultState() {
    return { xp: 0, missions: {}, lesson: { step: 0, quiz: {} }, quizBest: 0, quizBonus: false, badges: [], activeMission: "" };
  }

  var state = defaultState();

  function loadState() {
    var saved = Lab.storeGet(STORE_KEY, null);
    var base = defaultState();
    if (saved && typeof saved === "object") {
      base.xp = Number(saved.xp) || 0;
      base.missions = saved.missions && typeof saved.missions === "object" ? saved.missions : {};
      base.lesson = { step: Number(saved.lesson && saved.lesson.step) || 0, quiz: (saved.lesson && saved.lesson.quiz) || {} };
      base.quizBest = Number(saved.quizBest) || 0;
      base.quizBonus = !!saved.quizBonus;
      base.badges = Array.isArray(saved.badges) ? saved.badges : [];
      base.activeMission = saved.activeMission || "";
    }
    state = base;
  }

  function save() { Lab.storeSet(STORE_KEY, state); }

  function progressUnits() {
    var missions = 0, lesson = 0;
    MISSIONS.forEach(function (m) { if (state.missions[m.id]) missions++; });
    LESSON.forEach(function (s) { if (state.lesson.quiz[s.id]) lesson++; });
    var quizPassed = state.quizBest >= 6 ? 1 : 0;
    return { missions: missions, lesson: lesson, quizPassed: quizPassed, done: missions + lesson + quizPassed, total: MISSIONS.length + LESSON.length + 1 };
  }

  function syncProgress() {
    var u = progressUnits();
    Lab.syncProgress("circuits", { done: u.done, total: u.total, xp: state.xp });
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
      }, 900 + i * 600);
    });
  }

  /* ---------- المحاكاة ---------- */

  var sim = {
    mode: "series", closed: false, V: 6, R: 5,
    lamps: [{ burnt: false, burning: false }, { burnt: false, burning: false }],
    lastBurn: null
  };
  var lastSim = null;
  var labActive = false;
  var reduceMotion = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  function compute() {
    var out = {
      mode: sim.mode, open: !sim.closed, broken: false,
      totalI: 0, totalR: 0, n: 0, Rp: 0,
      lampI: [0, 0], lampV: [0, 0], lampP: [0, 0]
    };
    var R = sim.R, V = sim.V;
    var working = [0, 1].filter(function (i) { return !sim.lamps[i].burnt; });
    if (sim.mode === "series") {
      out.totalR = R + 2 * RL;
      if (!sim.closed) return out;
      if (working.length < 2) { out.broken = true; return out; }
      var I = V / out.totalR;
      out.totalI = I;
      out.n = 2;
      out.lampI = [I, I]; out.lampV = [I * RL, I * RL]; out.lampP = [I * I * RL, I * I * RL];
      return out;
    }
    // توازي
    var n = working.length;
    out.n = n;
    if (n === 0) { out.totalR = R; return out; }
    var Rp = RL / n;
    out.Rp = Rp;
    out.totalR = R + Rp;
    if (!sim.closed) return out;
    var It = V / out.totalR;
    var Vp = It * Rp;
    var Il = Vp / RL;
    out.totalI = It;
    working.forEach(function (i) { out.lampI[i] = Il; out.lampV[i] = Vp; out.lampP[i] = Il * Il * RL; });
    return out;
  }

  function startBurn(i) {
    Lab.sound("spark");
    setTimeout(function () {
      var lamp = sim.lamps[i];
      if (!lamp.burning) return; // أُصلح المصباح قبل اكتمال الاحتراق
      lamp.burning = false;
      lamp.burnt = true;
      var wasMode = sim.mode;
      sim.lastBurn = { index: i, mode: wasMode };
      var other = sim.lamps[1 - i];
      var c = compute();
      var name = i === 0 ? "L₁" : "L₂";
      var msg;
      var limit = LAMP_IMAX[i].toFixed(2);
      if (wasMode === "parallel") {
        msg = "احترق المصباح " + name + "! التيار فيه تجاوز حده " + limit + " A.";
        if (!other.burnt && !other.burning) msg += " لاحظ: المصباح الآخر بقي مضيئاً لأن له مساراً مستقلاً.";
      } else {
        msg = "احترق المصباح " + name + "! التيار فيه تجاوز حده " + limit + " A. على التسلسل انقطعت الدارة عن المصباح الآخر أيضاً.";
      }
      Lab.toast(msg, { type: "is-bad", icon: "#i-info", ms: 4400 });
      Lab.sound("error");
      lastSim = c;
      renderControls();
      renderStage(c);
      renderReadouts(c);
      checkMissions(c);
      renderMissions();
      renderHomeProgress();
    }, BURN_DELAY);
  }

  function refresh() {
    var c = compute();
    for (var i = 0; i < 2; i++) {
      var lamp = sim.lamps[i];
      if (!lamp.burnt && !lamp.burning && c.lampI[i] > LAMP_IMAX[i] + 1e-9) {
        lamp.burning = true;
        startBurn(i);
      }
    }
    lastSim = c;
    renderControls();
    renderStage(c);
    renderReadouts(c);
    checkMissions(c);
    renderMissions();
    renderHomeProgress();
  }

  /* ---------- التنسيق ---------- */

  function fmtNum(x, d) {
    var digits = d === undefined ? 2 : d;
    var v = Number(x);
    if (Math.abs(v) < 5e-4) v = 0;
    var s = v.toFixed(digits);
    if (s.indexOf(".") !== -1) s = s.replace(/0+$/, "").replace(/\.$/, "");
    return s.replace("-", "\u200E−");
  }

  /* ---------- الشحنات المتحركة ---------- */

  var flow = (function () {
    var g = $("#electrons");
    if (!g) return { update: function () {}, stop: function () {} };
    var NS = "http://www.w3.org/2000/svg";
    var dots = [];
    for (var i = 0; i < 64; i++) {
      var dot = document.createElementNS(NS, "circle");
      dot.setAttribute("r", "4.6");
      dot.style.display = "none";
      g.appendChild(dot);
      dots.push(dot);
    }
    var DEFS = {
      series: [
        { key: "main", pts: [[362, 360], [110, 360], [110, 86], [650, 86], [650, 360], [400, 360]] }
      ],
      parallel: [
        { key: "main", pts: [[362, 360], [110, 360], [110, 86], [380, 86]] },
        { key: "b1", pts: [[380, 86], [610, 86]] },
        { key: "b2", pts: [[380, 86], [380, 240], [610, 240], [610, 86]] },
        { key: "main", pts: [[610, 86], [650, 86], [650, 360], [400, 360]] }
      ]
    };
    var paths = {};
    Object.keys(DEFS).forEach(function (mode) {
      paths[mode] = DEFS[mode].map(function (p) {
        var segs = [], total = 0;
        for (var k = 0; k < p.pts.length - 1; k++) {
          var a = p.pts[k], b = p.pts[k + 1];
          var len = Math.hypot(b[0] - a[0], b[1] - a[1]);
          segs.push({ a: a, b: b, len: len, start: total });
          total += len;
        }
        return { key: p.key, segs: segs, len: total };
      });
    });

    var active = [];
    var raf = null, lastT = 0, currentMode = null;

    function pointAt(path, s) {
      var segs = path.segs;
      for (var k = 0; k < segs.length; k++) {
        var sg = segs[k];
        if (s <= sg.start + sg.len || k === segs.length - 1) {
          var t = sg.len ? (s - sg.start) / sg.len : 0;
          t = Math.max(0, Math.min(1, t));
          return [sg.a[0] + (sg.b[0] - sg.a[0]) * t, sg.a[1] + (sg.b[1] - sg.a[1]) * t];
        }
      }
      return segs[segs.length - 1].b;
    }

    function hideAll() {
      for (var i = 0; i < dots.length; i++) dots[i].style.display = "none";
      active = [];
      if (raf) { cancelAnimationFrame(raf); raf = null; }
    }

    function tick(t) {
      if (!active.length) { raf = null; return; }
      var dt = Math.min(0.05, (t - lastT) / 1000);
      lastT = t;
      for (var p = 0; p < active.length; p++) {
        var ap = active[p];
        ap.phase = (ap.phase + ap.speed * dt) % ap.len;
        for (var k = 0; k < ap.count; k++) {
          var s = (ap.phase + k * ap.spacing) % ap.len;
          var pos = pointAt(ap.path, s);
          var d = dots[ap.dotStart + k];
          d.setAttribute("cx", pos[0].toFixed(1));
          d.setAttribute("cy", pos[1].toFixed(1));
        }
      }
      raf = requestAnimationFrame(tick);
    }

    function update(mode, currents, running) {
      var total = currents.main || 0;
      if (!running || reduceMotion || total <= 1e-6) { hideAll(); currentMode = null; return; }
      var modeChanged = currentMode !== mode;
      currentMode = mode;
      active = [];
      var di = 0;
      paths[mode].forEach(function (path) {
        var cur = currents[path.key] || 0;
        if (cur <= 1e-6) return;
        var count = Math.max(1, Math.round(path.len / 58));
        var spacing = path.len / count;
        var speed = Math.max(62, 250 * (cur / 0.6));
        var ap = { path: path, len: path.len, count: count, spacing: spacing, speed: speed, phase: 0, dotStart: di };
        active.push(ap);
        for (var k = 0; k < count; k++) {
          var d = dots[di + k];
          d.style.display = "";
          var pos = pointAt(path, k * spacing);
          d.setAttribute("cx", pos[0].toFixed(1));
          d.setAttribute("cy", pos[1].toFixed(1));
        }
        di += count;
      });
      for (var r = di; r < dots.length; r++) dots[r].style.display = "none";
      if (modeChanged && raf) { cancelAnimationFrame(raf); raf = null; }
      if (!raf && active.length) {
        lastT = performance.now();
        raf = requestAnimationFrame(tick);
      }
    }

    return { update: update, stop: hideAll };
  })();

  /* ---------- عناصر الواجهة ---------- */

  var MODE_NAMES = { series: "توصيل التسلسل", parallel: "توصيل التوازي" };

  function renderControls() {
    var segs = document.querySelectorAll("[data-mode-btn]");
    for (var i = 0; i < segs.length; i++) {
      var on = segs[i].getAttribute("data-mode-btn") === sim.mode;
      segs[i].classList.toggle("is-active", on);
      segs[i].setAttribute("aria-pressed", on ? "true" : "false");
    }
    var sw = $("#switchBtn");
    if (sw) {
      sw.classList.toggle("is-open", !sim.closed);
      sw.setAttribute("aria-pressed", sim.closed ? "true" : "false");
      $("#switchText").textContent = sim.closed ? "المفتاح مغلق: التيار يمرّ" : "أغلق المفتاح ليبدأ التيار";
      $("#switchPill").textContent = sim.closed ? "مغلق" : "مفتوح";
    }
    var vR = $("#vRange"), rR = $("#rRange");
    if (vR) {
      vR.value = String(sim.V);
      vR.style.setProperty("--fill", (((sim.V - V_MIN) / (V_MAX - V_MIN)) * 100).toFixed(1) + "%");
    }
    if (rR) {
      rR.value = String(sim.R);
      rR.style.setProperty("--fill", (((sim.R - R_MIN) / (R_MAX - R_MIN)) * 100).toFixed(1) + "%");
    }
    var vVal = $("#vVal"), rVal = $("#rVal");
    if (vVal) vVal.textContent = sim.V.toFixed(1) + " V";
    if (rVal) rVal.textContent = sim.R + " Ω";
    var svgV = $("#svgVLabel");
    if (svgV) svgV.textContent = "V = " + sim.V.toFixed(1) + " V";
  }

  function renderStage(c) {
    var svg = $("#cxSvg");
    if (!svg) return;
    svg.setAttribute("data-mode", sim.mode);
    svg.classList.toggle("is-open", !sim.closed);

    var mp = $("#stageModePill");
    mp.className = "cx-pill";
    mp.innerHTML = Lab.icon(sim.mode === "series" ? "flip" : "bolt") + MODE_NAMES[sim.mode];
    var sp = $("#stageSwitchPill");
    sp.className = "cx-pill " + (sim.closed ? "is-ok" : "is-warn");
    sp.innerHTML = Lab.icon("power") + (sim.closed ? "المفتاح مغلق" : "المفتاح مفتوح");

    var positions = sim.mode === "series"
      ? [{ x: 400, y: 86 }, { x: 545, y: 86 }]
      : [{ x: 500, y: 86 }, { x: 500, y: 240 }];

    for (var i = 0; i < 2; i++) {
      var lamp = sim.lamps[i];
      var el = $("#lamp" + (i + 1));
      if (!el) continue;
      el.style.transform = "translate(" + positions[i].x + "px, " + positions[i].y + "px)";
      el.classList.toggle("is-burnt", lamp.burnt);
      el.classList.toggle("is-burning", lamp.burning);
      var glow = el.querySelector(".lamp-glow");
      var rays = el.querySelector(".lamp-rays");
      var core = el.querySelector(".lamp-core");
      var read = el.querySelector(".lamp-read");
      var b = c.lampP[i] / PMAX;
      if (lamp.burnt) {
        glow.style.opacity = "0";
        glow.style.transform = "scale(0.5)";
        rays.style.opacity = "0";
        core.style.opacity = "0";
        read.textContent = "0 A";
      } else if (lamp.burning) {
        glow.style.opacity = "1";
        glow.style.transform = "scale(1.16)";
        rays.style.opacity = "1";
        core.style.opacity = "1";
        core.style.fill = "#fff3b0";
        read.textContent = fmtNum(c.lampI[i], 2) + " A";
      } else if (sim.closed && c.lampI[i] > 1e-6) {
        var bb = Math.max(0, Math.min(1, b));
        glow.style.opacity = (0.3 + 0.7 * bb).toFixed(2);
        glow.style.transform = "scale(" + (0.55 + 0.55 * Math.sqrt(bb)).toFixed(3) + ")";
        rays.style.opacity = (0.15 + 0.85 * bb).toFixed(2);
        core.style.opacity = (0.35 + 0.65 * bb).toFixed(2);
        core.style.fill = bb > 0.55 ? "#fff3b0" : "#ffb347";
        read.textContent = fmtNum(c.lampI[i], 2) + " A";
      } else {
        glow.style.opacity = "0";
        glow.style.transform = "scale(0.5)";
        rays.style.opacity = "0";
        core.style.opacity = "0";
        read.textContent = "0 A";
      }
    }

    flow.update(sim.mode, { main: c.totalI, b1: c.lampI[0], b2: c.lampI[1] }, labActive && sim.closed && !c.broken);
  }

  function lampCardHTML(i, c) {
    var lamp = sim.lamps[i];
    var name = i === 0 ? "L₁" : "L₂";
    var pctVal = Math.round((c.lampP[i] / PMAX) * 100);
    var barW = Math.max(0, Math.min(100, pctVal));
    var cls = "is-off", status = "مطفأ";
    if (lamp.burnt) { cls = "is-burnt"; status = "محترق"; pctVal = 0; barW = 0; }
    else if (lamp.burning) { cls = "is-burning"; status = "يتوهج… خطر!"; }
    else if (sim.closed && c.lampI[i] > 1e-6) {
      cls = "is-on";
      var b = c.lampP[i] / PMAX;
      status = b < 0.24 ? "مضيء — خافت" : b < 0.62 ? "مضيء — متوسط" : "مضيء — ساطع";
    } else if (!sim.closed) status = "مطفأ — المفتاح مفتوح";
    else if (sim.mode === "series" && c.broken) status = "مطفأ — الدارة مفتوحة";

    var glyph = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="7.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8.6 8.6l6.8 6.8M15.4 8.6l-6.8 6.8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
    if (lamp.burnt) glyph = Lab.icon("x");
    else if (lamp.burning) glyph = Lab.icon("bolt");

    return '<article class="cx-lampcard ' + cls + '" aria-live="polite">' +
      '<div class="cx-lampcard-head">' +
        '<span class="cx-lampcard-icon" aria-hidden="true">' + glyph + "</span>" +
        "<h4>المصباح " + name + "</h4>" +
        '<span class="cx-lamp-status">' + status + "</span>" +
      "</div>" +
      '<div class="cx-lamp-vals">' +
        "<div><span>شدة التيار I_L</span><b>" + fmtNum(c.lampI[i], 2) + " A</b></div>" +
        "<div><span>الجهد V_L</span><b>" + fmtNum(c.lampV[i], 2) + " V</b></div>" +
        "<div><span>القدرة P_L</span><b>" + fmtNum(c.lampP[i], 2) + " W</b></div>" +
      "</div>" +
      '<div class="cx-bright-row"><span class="lbl">شدة الإضاءة</span><span class="cx-bright-bar" aria-hidden="true"><i style="width:' + barW + '%"></i></span><span class="pct">' + (lamp.burnt ? 0 : pctVal) + "%</span></div>" +
    "</article>";
  }

  function row(n, html, cls) {
    return '<div class="cx-formula-row' + (cls ? " " + cls : "") + '">' + (n ? '<span class="step-no">' + n + "</span>" : "") + '<span class="math">' + html + "</span></div>";
  }

  function sheetHTML(c) {
    var head = '<h4><svg class="ic"><use href="#i-spark"/></svg>ورقة الحساب خطوةً بخطوة</h4>';
    var V = sim.V.toFixed(1), R = String(sim.R);
    if (!sim.closed) {
      return head + '<div class="cx-sheet-note"><svg class="ic"><use href="#i-info"/></svg><span>المفتاح مفتوح ⇒ الدارة مفتوحة ⇒ شدة التيار <b class="math">I = 0</b>. أغلق المفتاح ليمرّ التيار.</span></div>';
    }
    if (sim.mode === "series") {
      if (c.broken) {
        return head + '<div class="cx-sheet-note is-danger"><svg class="ic"><use href="#i-info"/></svg><span>أحد المصباحين محترق ⇒ انقطعت الدارة على التسلسل ⇒ شدة التيار <span class="math">I = 0</span> في كل مكان. ركّب مصباحين جديدين.</span></div>';
      }
      var I = c.totalI, VL = c.lampV[0], PL = c.lampP[0];
      return head +
        row(1, "R_eq = R + R_L + R_L = " + R + " + 10 + 10 = " + fmtNum(c.totalR, 1) + " Ω") +
        row(2, "I = V ÷ R_eq = " + V + " ÷ " + fmtNum(c.totalR, 1) + " = " + fmtNum(I, 2) + " A") +
        row(3, "V_L = I × R_L = " + fmtNum(I, 2) + " × 10 = " + fmtNum(VL, 2) + " V") +
        row(0, "P_L = I² × R_L = (" + fmtNum(I, 2) + ")² × 10 ≈ " + fmtNum(PL, 2) + " W", "is-result");
    }
    if (c.n === 0) {
      return head + '<div class="cx-sheet-note is-danger"><svg class="ic"><use href="#i-info"/></svg><span>كل المصابيح محترقة ⇒ لا يمرّ تيار. ركّب مصباحين جديدين واضبط الجهد والمقاومة أولاً.</span></div>';
    }
    var n = c.n, Rp = c.Rp, It = c.totalI, Vp = c.lampV[0], Il = c.lampI[0], Pl = c.lampP[0];
    var extra = n === 1 ? '<div class="cx-sheet-note"><svg class="ic"><use href="#i-info"/></svg><span>المصباح المحترق فرعه مفتوح فلا يمرّ فيه تيار؛ تبقى مقاومة المصباح العامل وحده في التوازي.</span></div>' : "";
    return head +
      row(1, "R_par = R_L ÷ " + n + " = 10 ÷ " + n + " = " + fmtNum(Rp, 2) + " Ω") +
      row(2, "R_eq = R + R_par = " + R + " + " + fmtNum(Rp, 2) + " = " + fmtNum(c.totalR, 2) + " Ω") +
      row(3, "I_total = V ÷ R_eq = " + V + " ÷ " + fmtNum(c.totalR, 2) + " = " + fmtNum(It, 2) + " A") +
      row(4, "V_L = I_total × R_par = " + fmtNum(It, 2) + " × " + fmtNum(Rp, 2) + " = " + fmtNum(Vp, 2) + " V") +
      row(5, "I_L = V_L ÷ R_L = " + fmtNum(Vp, 2) + " ÷ 10 = " + fmtNum(Il, 2) + " A") +
      row(0, "P_L = I_L² × R_L = (" + fmtNum(Il, 2) + ")² × 10 ≈ " + fmtNum(Pl, 2) + " W", "is-result") +
      extra;
  }

  function renderReadouts(c) {
    var it = $("#readItot"), rq = $("#readReq"), rqS = $("#readReqSub"), rv = $("#readV");
    if (it) it.textContent = fmtNum(c.totalI, 2) + " A";
    if (rq) rq.textContent = (sim.closed && sim.mode === "series" && c.broken) ? "∞" : fmtNum(c.totalR, 2) + " Ω";
    if (rqS) {
      if (!sim.closed) rqS.textContent = "المفتاح مفتوح — الدارة مفتوحة";
      else if (sim.mode === "series") rqS.textContent = c.broken ? "دارة مفتوحة" : "R + R_L + R_L";
      else rqS.textContent = c.n === 2 ? "R + R_L ÷ 2" : c.n === 1 ? "R + R_L" : "R فقط";
    }
    if (rv) rv.textContent = sim.V.toFixed(1) + " V";
    var cards = $("#lampCards");
    if (cards) cards.innerHTML = lampCardHTML(0, c) + lampCardHTML(1, c);
    var sheet = $("#calcSheet");
    if (sheet) sheet.innerHTML = sheetHTML(c);
  }

  /* ---------- المهام ---------- */

  function missionChecks(c) {
    var lamps = sim.lamps;
    var bothOK = !lamps[0].burnt && !lamps[1].burnt && !lamps[0].burning && !lamps[1].burning;
    var lit = function (i) { return !lamps[i].burnt && c.lampI[i] > 0.02; };
    var lb = sim.lastBurn || {};
    return {
      m_series_lit: sim.mode === "series" && sim.closed && bothOK && lit(0) && lit(1),
      m_parallel_lit: sim.mode === "parallel" && sim.closed && bothOK && lit(0) && lit(1),
      m_parallel_burn: sim.mode === "parallel" && lb.mode === "parallel" && lamps[0].burnt !== lamps[1].burnt && (lit(0) || lit(1)),
      m_series_burn: sim.mode === "series" && lb.mode === "series" && (lamps[0].burnt || lamps[1].burnt) && c.totalI < 1e-6,
      m_parallel_020: sim.mode === "parallel" && sim.closed && bothOK && lit(0) && lit(1) && Math.abs(c.lampI[0] - 0.20) <= 0.006,
      m_series_safe: sim.mode === "series" && sim.closed && bothOK && lit(0) && c.totalI >= 0.30 && c.totalI <= 0.38
    };
  }

  function checkMissions(c) {
    var st = missionChecks(c);
    var fresh = [];
    MISSIONS.forEach(function (m) {
      if (st[m.id] && !state.missions[m.id]) {
        state.missions[m.id] = true;
        state.xp += XP_MISSION;
        fresh.push(m);
      }
    });
    if (!fresh.length) return;
    Lab.setXpChip(state.xp);
    save();
    syncProgress();
    checkBadges();
    fresh.forEach(function (m, i) {
      setTimeout(function () {
        Lab.sound("success");
        Lab.confetti({ count: 46, y: 0.44 });
        Lab.toast("أنجزت المهمة: <b>" + m.title + "</b> <b>+" + XP_MISSION + " XP</b>", { type: "is-xp", icon: "#i-check", ms: 3400 });
      }, 350 + i * 800);
    });
  }

  function renderMissions() {
    var host = $("#cxMissions");
    if (!host) return;
    var active = state.activeMission;
    if (!active) {
      var firstOpen = MISSIONS.filter(function (m) { return !state.missions[m.id]; })[0];
      active = firstOpen ? firstOpen.id : MISSIONS[MISSIONS.length - 1].id;
    }
    host.innerHTML = MISSIONS.map(function (m) {
      var done = !!state.missions[m.id];
      var cls = "cx-mission" + (done ? " is-done" : "") + (active === m.id ? " is-active" : "");
      return '<button class="' + cls + '" type="button" data-cx-mission="' + m.id + '" aria-pressed="' + (active === m.id ? "true" : "false") + '">' +
        '<span class="cx-mission-state" aria-hidden="true"><svg class="ic"><use href="' + (done ? "#i-check" : "#i-chevron") + '"/></svg></span>' +
        '<span class="cx-mission-txt"><b>' + m.title + "</b><small>" + m.desc + "</small></span>" +
      "</button>";
    }).join("");
    var u = progressUnits();
    var a = $("#labSolvedCount"), b = $("#labSideDone");
    if (a) a.textContent = String(u.missions);
    if (b) b.textContent = u.missions + " / " + MISSIONS.length;
  }

  /* ---------- الدرس ---------- */

  var wrongLesson = {};

  function renderLessonSteps() {
    var host = $("#lessonSteps");
    if (!host) return;
    host.innerHTML = LESSON.map(function (s, i) {
      var done = !!state.lesson.quiz[s.id];
      var active = i === state.lesson.step;
      return '<li><button class="cx-lstep-btn' + (active ? " is-active" : "") + (done ? " is-done" : "") + '" type="button" data-lstep="' + i + '">' +
        '<span class="cx-lstep-num">' + (done ? "✓" : i + 1) + '</span><span class="lbl">' + s.title + "</span></button></li>";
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
      var cls = "cx-opt";
      if (done && oi === s.q.correct) cls += " is-correct";
      if (wrong.indexOf(oi) !== -1) cls += " is-wrong";
      var disabled = done || wrong.indexOf(oi) !== -1;
      return '<button class="' + cls + '" type="button" data-opt="' + oi + '"' + (disabled ? " disabled" : "") + '><span class="cx-opt-key">' + keys[oi] + "</span><span>" + o + "</span></button>";
    }).join("");

    var feedback = "";
    if (done) feedback = '<div class="cx-feedback is-ok"><svg class="ic"><use href="#i-check"/></svg><span><b>إجابة صحيحة!</b> ' + s.q.explain + "</span></div>";
    else if (wrong.length) feedback = '<div class="cx-feedback is-bad"><svg class="ic"><use href="#i-info"/></svg><span>ليست الإجابة الصحيحة… عُد إلى الفكرة وجرّب خياراً آخر.</span></div>';

    $("#lessonStage").innerHTML =
      "<h3>" + s.title + "</h3>" +
      s.body.map(function (p) { return "<p>" + p + "</p>"; }).join("") +
      '<div class="cx-fig">' + s.fig + "</div>" +
      '<div class="cx-check"><h4><svg class="ic"><use href="#i-help"/></svg>سؤال سريع: ' + s.q.text + "</h4>" +
      '<div class="cx-opts">' + opts + "</div>" +
      '<div id="lessonFeedback">' + feedback + "</div></div>";

    $("#lessonPrev").disabled = i === 0;
    var nextBtn = $("#lessonNext");
    if (i === LESSON.length - 1) {
      nextBtn.innerHTML = 'إلى المخبر <svg class="ic"><use href="#i-bolt"/></svg>';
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
      var cls = "cx-quiz-dot";
      if (i < quiz.idx) cls += quiz.marks[i] ? " is-ok" : " is-bad";
      else if (i === quiz.idx) cls += " is-now";
      return '<span class="' + cls + '"></span>';
    }).join("");
    var keys = ["أ", "ب", "ج", "د"];
    var opts = q.options.map(function (o, oi) {
      var cls = "cx-opt";
      if (quiz.answered) {
        if (oi === q.correct) cls += " is-correct";
        else if (oi === quiz.picked) cls += " is-wrong";
      }
      return '<button class="' + cls + '" type="button" data-qopt="' + oi + '"' + (quiz.answered ? " disabled" : "") + '><span class="cx-opt-key">' + keys[oi] + "</span><span>" + o + "</span></button>";
    }).join("");
    var fb = "";
    if (quiz.answered) {
      var ok = quiz.picked === q.correct;
      fb = '<div class="cx-feedback ' + (ok ? "is-ok" : "is-bad") + '"><svg class="ic"><use href="' + (ok ? "#i-check" : "#i-x") + '"/></svg><span>' + (ok ? "<b>إجابة صحيحة! +8 XP</b> " : "<b>إجابة غير صحيحة.</b> ") + q.explain + "</span></div>";
    }
    host.innerHTML =
      '<div class="cx-quiz-top"><span>السؤال <b class="num">' + (quiz.idx + 1) + '</b> من <b class="num">' + QUIZ.length + "</b></span>" +
        '<div class="cx-quiz-dots" aria-hidden="true">' + dots + "</div>" +
        '<span>نقاطك: <b class="num">' + quiz.score + "</b></span></div>" +
      '<h3 class="cx-quiz-q">' + q.q + "</h3>" +
      '<div class="cx-opts">' + opts + "</div>" +
      "<div>" + fb + "</div>" +
      '<div class="cx-quiz-foot"><span></span><button class="btn btn-primary" type="button" id="quizNextBtn"' + (quiz.answered ? "" : " hidden") + ">" + (quiz.idx === QUIZ.length - 1 ? "اعرض النتيجة" : "السؤال التالي") + ' <svg class="ic"><use href="#i-chevron"/></svg></button></div>';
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
    var title = score === 8 ? "علامة كاملة! أنت مهندس الدارات" : passed ? "ممتاز! أتقنت قانون أوم" : score >= 4 ? "جيد… بقيت خطوة صغيرة" : "لا بأس؛ راجع الدرس ثم عُد";
    var msg = score === 8
      ? "ثمانية من ثمانية! التيار والتوتر والمقاومة واضحة تماماً عندك."
      : passed
        ? "أجبت عن " + score + " من 8. راجع الأسئلة التي أخطأت فيها ثم جرّب مرة أخرى."
        : "أجبت عن " + score + " من 8. عُد إلى الدرس وركّز على قانون أوم والتوصيلين، ثم أعد التحدي.";
    host.innerHTML =
      '<div class="cx-quiz-result">' +
        '<span class="medal" aria-hidden="true"><svg class="ic"><use href="#i-trophy"/></svg></span>' +
        "<h3>" + title + "</h3>" +
        '<p class="score-line">نتيجتك: <b class="num" dir="ltr">' + score + " / " + QUIZ.length + '</b> · أفضل نتيجة: <b class="num" dir="ltr">' + state.quizBest + " / " + QUIZ.length + "</b></p>" +
        '<p class="score-line">' + msg + "</p>" +
        '<div class="btn-row">' +
          '<button class="btn btn-primary" type="button" id="quizRetryBtn"><svg class="ic"><use href="#i-refresh"/></svg>أعد التحدي</button>' +
          '<button class="btn btn-ghost" type="button" data-view="lab"><svg class="ic"><use href="#i-bolt"/></svg>إلى المخبر</button>' +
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
      progMissions: u.missions + " / " + MISSIONS.length,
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

  function setMode(mode) {
    if (sim.mode === mode) return;
    sim.mode = mode;
    Lab.sound("click");
    refresh();
  }

  function setV(v) {
    v = Math.max(V_MIN, Math.min(V_MAX, Math.round(v * 2) / 2));
    if (v === sim.V) return;
    sim.V = v;
    refresh();
  }

  function setR(r) {
    r = Math.max(R_MIN, Math.min(R_MAX, Math.round(r)));
    if (r === sim.R) return;
    sim.R = r;
    refresh();
  }

  function bind() {
    // التوصيل
    var segs = document.querySelectorAll("[data-mode-btn]");
    for (var i = 0; i < segs.length; i++) {
      (function (btn) {
        btn.addEventListener("click", function () { setMode(btn.getAttribute("data-mode-btn")); });
      })(segs[i]);
    }

    // المفتاح
    $("#switchBtn").addEventListener("click", function () {
      sim.closed = !sim.closed;
      Lab.sound(sim.closed ? "tap" : "click");
      refresh();
    });

    // المؤشرات
    $("#vRange").addEventListener("input", function () { setV(parseFloat(this.value)); });
    $("#vRange").addEventListener("change", function () { Lab.sound("tick"); });
    $("#rRange").addEventListener("input", function () { setR(parseFloat(this.value)); });
    $("#rRange").addEventListener("change", function () { Lab.sound("tick"); });

    // أزرار الزيادة والنقصان
    $("#vMinus").addEventListener("click", function () { Lab.sound("click"); setV(sim.V - 0.5); });
    $("#vPlus").addEventListener("click", function () { Lab.sound("click"); setV(sim.V + 0.5); });
    $("#rMinus").addEventListener("click", function () { Lab.sound("click"); setR(sim.R - 1); });
    $("#rPlus").addEventListener("click", function () { Lab.sound("click"); setR(sim.R + 1); });

    // مصابيح جديدة
    $("#newLampsBtn").addEventListener("click", function () {
      sim.lamps = [{ burnt: false, burning: false }, { burnt: false, burning: false }];
      sim.closed = false;
      Lab.sound("pop");
      Lab.toast("ركّبنا مصباحين جديدين وفتحنا المفتاح — اضبط الجهد والمقاومة ثم أغلق المفتاح.", { icon: "#i-refresh", ms: 3600 });
      refresh();
    });

    // المهام
    var host = $("#cxMissions");
    if (host) host.addEventListener("click", function (ev) {
      var b = ev.target.closest ? ev.target.closest("[data-cx-mission]") : null;
      if (!b) return;
      state.activeMission = b.getAttribute("data-cx-mission");
      save();
      Lab.sound("click");
      renderMissions();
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
      labActive = view === "lab";
      if (view === "learn") renderLesson();
      else if (view === "lab") refresh();
      else {
        flow.stop();
        if (view === "quiz") { if (!quiz || quiz.done) startQuiz(); else renderQuiz(); }
        else renderHomeProgress();
      }
    }
  });
  bind();
  renderHomeProgress();
  Lab.setXpChip(state.xp);
  syncProgress();
})();
