/* ==========================================================================
   المختبر الرقمي — الأدوات المشتركة (تخزين، أصوات، نقاط، تنبيهات، تنقّل)
   ========================================================================== */
(function () {
  "use strict";

  var PREFIX = "rafeeLab.";

  /* ---------- التخزين المحلي ---------- */
  function storeGet(key, fallback) {
    try {
      var raw = localStorage.getItem(PREFIX + key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch (e) {
      return fallback;
    }
  }

  function storeSet(key, value) {
    try {
      localStorage.setItem(PREFIX + key, JSON.stringify(value));
    } catch (e) {
      /* التخزين غير متاح — نكمل بدون حفظ */
    }
  }

  /* ---------- المستويات ونقاط الخبرة ---------- */
  var LEVELS = [0, 40, 100, 180, 280, 400, 560];
  var TITLES = ["مبتدئ", "متدرّب", "ماهر", "خبير", "بارع", "نجم المختبر"];

  function levelInfo(xp) {
    xp = Math.max(0, Number(xp) || 0);
    var idx = 0;
    for (var i = 0; i < LEVELS.length; i++) {
      if (xp >= LEVELS[i]) idx = i;
    }
    var level = idx + 1;
    var isMax = idx >= LEVELS.length - 1;
    var cur = LEVELS[idx];
    var next = isMax ? cur : LEVELS[idx + 1];
    var pct = isMax ? 100 : Math.round(((xp - cur) / (next - cur)) * 100);
    return {
      xp: xp,
      level: level,
      title: TITLES[Math.min(idx, TITLES.length - 1)],
      pct: Math.max(0, Math.min(100, pct)),
      next: isMax ? null : next,
      isMax: isMax
    };
  }

  function setXpChip(xp) {
    var info = levelInfo(xp);
    var levelEl = document.getElementById("xpChipLevel");
    var titleEl = document.getElementById("xpChipTitle");
    var barEl = document.getElementById("xpChipBar");
    var xpEl = document.getElementById("xpChipXp");
    if (levelEl) levelEl.textContent = String(info.level);
    if (titleEl) titleEl.textContent = info.title;
    if (barEl) barEl.style.width = info.pct + "%";
    if (xpEl) xpEl.textContent = info.xp + " XP";
    return info;
  }

  /* ---------- سجل تقدّم المختبر (تقرؤه الصفحة الرئيسية) ---------- */
  function syncProgress(id, data) {
    var all = storeGet("progress", {});
    if (typeof all !== "object" || all === null) all = {};
    var prev = all[id] || {};
    all[id] = {
      done: Math.max(0, Number(data.done) || 0),
      total: Math.max(1, Number(data.total) || 1),
      xp: Math.max(0, Number(data.xp) || 0),
      started: data.started !== undefined ? !!data.started : prev.started || (Number(data.xp) || 0) > 0,
      updated: Date.now()
    };
    storeSet("progress", all);
  }

  /* ---------- الأصوات (مُركّبة داخل المتصفح — بلا ملفات) ---------- */
  var audioCtx = null;
  var soundOn = storeGet("sound", true) !== false;

  function getCtx() {
    if (!audioCtx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try {
        audioCtx = new AC();
      } catch (e) {
        return null;
      }
    }
    if (audioCtx.state === "suspended") {
      try { audioCtx.resume(); } catch (e) {}
    }
    return audioCtx;
  }

  function tone(opts) {
    var ac = getCtx();
    if (!ac) return;
    var t0 = ac.currentTime + (opts.when || 0);
    var osc = ac.createOscillator();
    var gain = ac.createGain();
    osc.type = opts.type || "sine";
    osc.frequency.setValueAtTime(opts.freq || 440, t0);
    if (opts.freq2) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.freq2), t0 + (opts.dur || 0.1));
    }
    var vol = opts.gain || 0.05;
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + (opts.dur || 0.1));
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + (opts.dur || 0.1) + 0.03);
  }

  function noise(opts) {
    var ac = getCtx();
    if (!ac) return;
    var dur = opts.dur || 0.2;
    var frames = Math.floor(ac.sampleRate * dur);
    var buffer = ac.createBuffer(1, frames, ac.sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < frames; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
    }
    var src = ac.createBufferSource();
    src.buffer = buffer;
    var filter = ac.createBiquadFilter();
    filter.type = opts.filter || "highpass";
    filter.frequency.value = opts.hz || 900;
    var gain = ac.createGain();
    gain.gain.value = opts.gain || 0.04;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ac.destination);
    src.start(ac.currentTime + (opts.when || 0));
  }

  var SOUNDS = {
    click: function () { tone({ freq: 560, freq2: 430, type: "triangle", dur: 0.06, gain: 0.045 }); },
    tap: function () { tone({ freq: 360, freq2: 520, type: "sine", dur: 0.07, gain: 0.05 }); },
    pop: function () { tone({ freq: 620, freq2: 980, type: "triangle", dur: 0.09, gain: 0.06 }); },
    step: function () { tone({ freq: 420, freq2: 560, type: "sine", dur: 0.1, gain: 0.05 }); },
    success: function () {
      tone({ freq: 523.25, type: "triangle", dur: 0.14, gain: 0.055, when: 0 });
      tone({ freq: 659.25, type: "triangle", dur: 0.14, gain: 0.055, when: 0.09 });
      tone({ freq: 783.99, type: "triangle", dur: 0.22, gain: 0.06, when: 0.18 });
    },
    win: function () {
      [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) {
        tone({ freq: f, type: "triangle", dur: 0.2, gain: 0.055, when: i * 0.1 });
      });
      tone({ freq: 1318.5, type: "sine", dur: 0.34, gain: 0.045, when: 0.42 });
    },
    error: function () {
      tone({ freq: 220, freq2: 170, type: "sawtooth", dur: 0.13, gain: 0.035, when: 0 });
      tone({ freq: 180, freq2: 130, type: "sawtooth", dur: 0.16, gain: 0.035, when: 0.11 });
    },
    spark: function () {
      noise({ dur: 0.22, hz: 1800, gain: 0.045 });
      tone({ freq: 1400, freq2: 320, type: "sawtooth", dur: 0.18, gain: 0.03 });
    },
    whoosh: function () {
      noise({ dur: 0.28, hz: 420, filter: "bandpass", gain: 0.035 });
    },
    tick: function () { tone({ freq: 900, freq2: 900, type: "square", dur: 0.03, gain: 0.018 }); }
  };

  function sound(name) {
    if (!soundOn) return;
    var fn = SOUNDS[name] || SOUNDS.click;
    try { fn(); } catch (e) {}
  }

  function setSoundEnabled(on) {
    soundOn = !!on;
    storeSet("sound", soundOn);
    updateSoundBtn();
    if (soundOn) sound("pop");
  }

  function updateSoundBtn() {
    var btn = document.getElementById("soundBtn");
    if (!btn) return;
    btn.setAttribute("aria-pressed", soundOn ? "true" : "false");
    btn.setAttribute("aria-label", soundOn ? "إيقاف الأصوات" : "تشغيل الأصوات");
    var use = btn.querySelector("use");
    if (use) use.setAttribute("href", soundOn ? "#i-sound" : "#i-mute");
  }

  /* ---------- القصاصات (Confetti) ---------- */
  var confettiState = null;

  function confetti(opts) {
    opts = opts || {};
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var canvas = document.getElementById("confetti");
    if (!canvas) {
      canvas = document.createElement("canvas");
      canvas.id = "confetti";
      canvas.setAttribute("aria-hidden", "true");
      document.body.appendChild(canvas);
    }
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = window.innerWidth;
    var h = window.innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    var ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    var colors = opts.colors || ["#008253", "#f2c95c", "#cfac5d", "#f08b62", "#8fd0e8", "#d2e7c6", "#fff9ec", "#cbbcf2"];
    var count = opts.count || 84;
    var ox = (opts.x !== undefined ? opts.x : 0.5) * w;
    var oy = (opts.y !== undefined ? opts.y : 0.4) * h;
    var now = performance.now();
    var parts = [];
    for (var i = 0; i < count; i++) {
      var ang = (-90 + (Math.random() - 0.5) * 130) * Math.PI / 180;
      var sp = 6 + Math.random() * 11;
      parts.push({
        x: ox + (Math.random() - 0.5) * 40,
        y: oy + (Math.random() - 0.5) * 20,
        vx: Math.cos(ang) * sp * (0.7 + Math.random() * 0.6),
        vy: Math.sin(ang) * sp,
        w: 7 + Math.random() * 7,
        h: 9 + Math.random() * 9,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 0.32,
        color: colors[i % colors.length],
        life: 1,
        decay: 0.011 + Math.random() * 0.008,
        round: Math.random() < 0.28
      });
    }

    if (confettiState) cancelAnimationFrame(confettiState.raf);
    confettiState = { raf: 0, running: true };

    function frame(t) {
      var dt = Math.min(2.5, (t - now) / 16.67);
      now = t;
      ctx.clearRect(0, 0, w, h);
      var alive = 0;
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];
        if (p.life <= 0) continue;
        alive++;
        p.vy += 0.3 * dt;
        p.vx *= Math.pow(0.985, dt);
        p.vy *= Math.pow(0.985, dt);
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vr * dt;
        p.life -= p.decay * dt;
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 1.4));
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        if (p.round) {
          ctx.beginPath();
          ctx.arc(0, 0, p.w * 0.45, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * (0.5 + 0.5 * Math.abs(Math.cos(p.rot * 1.7))));
        }
        ctx.restore();
      }
      if (alive > 0 && confettiState && confettiState.running) {
        confettiState.raf = requestAnimationFrame(frame);
      } else {
        ctx.clearRect(0, 0, w, h);
        confettiState = null;
      }
    }
    confettiState.raf = requestAnimationFrame(frame);
  }

  /* ---------- التنبيهات ---------- */
  function toast(message, opts) {
    opts = opts || {};
    var stack = document.getElementById("toastStack");
    if (!stack) {
      stack = document.createElement("div");
      stack.id = "toastStack";
      stack.className = "toast-stack";
      stack.setAttribute("aria-live", "polite");
      document.body.appendChild(stack);
    }
    var el = document.createElement("div");
    el.className = "toast" + (opts.type ? " " + opts.type : "");
    el.setAttribute("role", "status");
    var iconName = opts.icon || (opts.type === "is-badge" ? "#i-medal" : opts.type === "is-bad" ? "#i-info" : "#i-check");
    el.innerHTML = '<svg class="ic" aria-hidden="true"><use href="' + iconName + '"/></svg><span></span>';
    el.querySelector("span").innerHTML = message;
    while (stack.children.length >= 3) stack.removeChild(stack.firstElementChild);
    stack.appendChild(el);
    var ms = opts.ms || 2600;
    setTimeout(function () {
      el.classList.add("is-out");
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 260);
    }, ms);
    return el;
  }

  function xpToast(n) {
    return toast("+" + n + " نقطة خبرة", { type: "is-xp", icon: "#i-star", ms: 2000 });
  }

  /* ---------- الوضع الليلي ---------- */
  function applyTheme(theme) {
    var t = theme === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", t);
    storeSet("theme", t);
    var btn = document.getElementById("themeBtn");
    if (btn) {
      btn.setAttribute("aria-label", t === "dark" ? "تبديل الوضع النهاري" : "تبديل الوضع الليلي");
      btn.setAttribute("aria-pressed", t === "dark" ? "true" : "false");
      var use = btn.querySelector("use");
      if (use) use.setAttribute("href", t === "dark" ? "#i-sun" : "#i-moon");
    }
  }

  function toggleTheme() {
    var cur = document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
    applyTheme(cur === "dark" ? "light" : "dark");
    sound("tap");
  }

  /* ---------- التنقّل بين العروض (Hash Router) ---------- */
  var routerCfg = null;

  function go(view) {
    if (!routerCfg) return;
    if (routerCfg.views.indexOf(view) === -1) view = routerCfg.defaultView;
    var prev = routerCfg.current;
    if (prev === view && routerCfg.initialized) return;
    routerCfg.current = view;
    routerCfg.initialized = true;

    var views = document.querySelectorAll(".view");
    for (var i = 0; i < views.length; i++) {
      views[i].classList.toggle("is-active", views[i].id === "view-" + view);
    }
    var btns = document.querySelectorAll("[data-view]");
    for (var j = 0; j < btns.length; j++) {
      var b = btns[j];
      if (b.closest(".mainnav") || b.classList.contains("navbtn")) {
        var on = b.getAttribute("data-view") === view;
        b.classList.toggle("is-active", on);
        if (on) b.setAttribute("aria-current", "page");
        else b.removeAttribute("aria-current");
      }
    }
    try {
      history.replaceState(null, "", "#" + view);
    } catch (e) {
      /* file:// قد يمنع replaceState في بعض المتصفحات */
    }
    if (prev !== view) {
      window.scrollTo({ top: 0, behavior: "auto" });
    }
    if (typeof routerCfg.onChange === "function") routerCfg.onChange(view, prev);
  }

  function router(cfg) {
    routerCfg = {
      views: cfg.views || ["home"],
      defaultView: cfg.defaultView || (cfg.views && cfg.views[0]) || "home",
      onChange: cfg.onChange,
      current: null,
      initialized: false
    };
    document.addEventListener("click", function (ev) {
      var target = ev.target.closest ? ev.target.closest("[data-view]") : null;
      if (!target) return;
      if (target.tagName === "A" && target.getAttribute("href") && target.getAttribute("href").charAt(0) !== "#") return;
      ev.preventDefault();
      sound("click");
      go(target.getAttribute("data-view"));
    });
    var initial = (location.hash || "").replace("#", "");
    if (routerCfg.views.indexOf(initial) === -1) initial = routerCfg.defaultView;
    go(initial);
  }

  /* ---------- أيقونة ---------- */
  function icon(name, cls) {
    var id = name.indexOf("#") === 0 ? name : "#i-" + name;
    return '<svg class="ic' + (cls ? " " + cls : "") + '" aria-hidden="true"><use href="' + id + '"/></svg>';
  }

  /* ---------- التهيئة ---------- */
  function init() {
    applyTheme(storeGet("theme", "light"));
    updateSoundBtn();
    var themeBtn = document.getElementById("themeBtn");
    if (themeBtn) themeBtn.addEventListener("click", toggleTheme);
    var soundBtn = document.getElementById("soundBtn");
    if (soundBtn) soundBtn.addEventListener("click", function () { setSoundEnabled(!soundOn); });
    window.addEventListener("resize", function () {
      if (confettiState) {
        confettiState.running = false;
        confettiState = null;
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  window.Lab = {
    storeGet: storeGet,
    storeSet: storeSet,
    levelInfo: levelInfo,
    setXpChip: setXpChip,
    syncProgress: syncProgress,
    sound: sound,
    isSoundOn: function () { return soundOn; },
    setSoundEnabled: setSoundEnabled,
    confetti: confetti,
    toast: toast,
    xpToast: xpToast,
    applyTheme: applyTheme,
    toggleTheme: toggleTheme,
    router: router,
    go: go,
    icon: icon
  };
})();
