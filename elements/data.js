/* ==========================================================================
   دمج العناصر — البيانات: الأيونات، المركّبات الهدف، الجدول الدوري المبسّط
   ========================================================================== */
(function () {
  "use strict";

  var FAMILIES = {
    alkali:     { label: "فلز قلوي", color: "#e9b64a", soft: "#fbe9bd" },
    alkaline:   { label: "فلز قلوي ترابي", color: "#f08b62", soft: "#ffe0cf" },
    transition: { label: "فلز انتقالي", color: "#8fd0e8", soft: "#d9f0f8" },
    post:       { label: "فلز", color: "#b6dbb5", soft: "#dff0da" },
    poly:       { label: "مجموعة ذرّية", color: "#cbbcf2", soft: "#ece6ff" },
    nonmetal:   { label: "لا فلز", color: "#b6dbb5", soft: "#dff0da" },
    halogen:    { label: "هالوجين", color: "#d8ef8a", soft: "#edf6c8" }
  };

  /* الأيونات: sym = الرمز في الصيغة، disp = العرض مع الشحنة، charge = مقدار الشحنة، sign = + أو − */
  var IONS = {
    H:   { base: "H",  sub: "",  sym: "H",   disp: "H⁺",      charge: 1, sign: "+", name: "الهيدروجين",  cname: "الهيدروجين",  fam: "nonmetal",  poly: false },
    Na:  { base: "Na", sub: "",  sym: "Na",  disp: "Na⁺",     charge: 1, sign: "+", name: "الصوديوم",    cname: "الصوديوم",    fam: "alkali",    poly: false },
    K:   { base: "K",  sub: "",  sym: "K",   disp: "K⁺",      charge: 1, sign: "+", name: "البوتاسيوم",  cname: "البوتاسيوم",  fam: "alkali",    poly: false },
    Ag:  { base: "Ag", sub: "",  sym: "Ag",  disp: "Ag⁺",     charge: 1, sign: "+", name: "الفضة",       cname: "الفضة",       fam: "transition", poly: false },
    NH4: { base: "NH", sub: "4", sym: "NH₄", disp: "NH₄⁺",    charge: 1, sign: "+", name: "الأمونيوم",   cname: "الأمونيوم",   fam: "poly",      poly: true },
    Mg:  { base: "Mg", sub: "",  sym: "Mg",  disp: "Mg²⁺",    charge: 2, sign: "+", name: "المغنيزيوم",  cname: "المغنيزيوم",  fam: "alkaline",  poly: false },
    Ca:  { base: "Ca", sub: "",  sym: "Ca",  disp: "Ca²⁺",    charge: 2, sign: "+", name: "الكالسيوم",   cname: "الكالسيوم",   fam: "alkaline",  poly: false },
    Ba:  { base: "Ba", sub: "",  sym: "Ba",  disp: "Ba²⁺",    charge: 2, sign: "+", name: "الباريوم",    cname: "الباريوم",    fam: "alkaline",  poly: false },
    Cu:  { base: "Cu", sub: "",  sym: "Cu",  disp: "Cu²⁺",    charge: 2, sign: "+", name: "النحاس (II)", cname: "النحاس (II)", fam: "transition", poly: false },
    Zn:  { base: "Zn", sub: "",  sym: "Zn",  disp: "Zn²⁺",    charge: 2, sign: "+", name: "الزنك",       cname: "الزنك",       fam: "transition", poly: false },
    Fe2: { base: "Fe", sub: "",  sym: "Fe",  disp: "Fe²⁺",    charge: 2, sign: "+", name: "الحديد (II)", cname: "الحديد (II)", fam: "transition", poly: false },
    Fe3: { base: "Fe", sub: "",  sym: "Fe",  disp: "Fe³⁺",    charge: 3, sign: "+", name: "الحديد (III)", cname: "الحديد (III)", fam: "transition", poly: false },
    Al:  { base: "Al", sub: "",  sym: "Al",  disp: "Al³⁺",    charge: 3, sign: "+", name: "الألمنيوم",   cname: "الألمنيوم",   fam: "post",      poly: false },

    F:   { base: "F",  sub: "",  sym: "F",   disp: "F⁻",      charge: 1, sign: "−", name: "الفلور",      stem: "فلوريد",   fam: "halogen",  poly: false },
    Cl:  { base: "Cl", sub: "",  sym: "Cl",  disp: "Cl⁻",     charge: 1, sign: "−", name: "الكلور",      stem: "كلوريد",   fam: "halogen",  poly: false },
    Br:  { base: "Br", sub: "",  sym: "Br",  disp: "Br⁻",     charge: 1, sign: "−", name: "البروم",      stem: "بروميد",   fam: "halogen",  poly: false },
    I:   { base: "I",  sub: "",  sym: "I",   disp: "I⁻",      charge: 1, sign: "−", name: "اليود",       stem: "يوديد",    fam: "halogen",  poly: false },
    OH:  { base: "OH", sub: "",  sym: "OH",  disp: "OH⁻",     charge: 1, sign: "−", name: "الهيدروكسيد", stem: "هيدروكسيد", fam: "poly",    poly: true },
    NO3: { base: "NO", sub: "3", sym: "NO₃", disp: "NO₃⁻",    charge: 1, sign: "−", name: "النترات",     stem: "نترات",    fam: "poly",     poly: true },
    O:   { base: "O",  sub: "",  sym: "O",   disp: "O²⁻",     charge: 2, sign: "−", name: "الأكسجين",    stem: "أكسيد",    fam: "nonmetal", poly: false },
    S:   { base: "S",  sub: "",  sym: "S",   disp: "S²⁻",     charge: 2, sign: "−", name: "الكبريت",     stem: "كبريتيد",  fam: "nonmetal", poly: false },
    CO3: { base: "CO", sub: "3", sym: "CO₃", disp: "CO₃²⁻",   charge: 2, sign: "−", name: "الكربونات",   stem: "كربونات",  fam: "poly",     poly: true },
    SO4: { base: "SO", sub: "4", sym: "SO₄", disp: "SO₄²⁻",   charge: 2, sign: "−", name: "الكبريتات",   stem: "كبريتات",  fam: "poly",     poly: true },
    PO4: { base: "PO", sub: "4", sym: "PO₄", disp: "PO₄³⁻",   charge: 3, sign: "−", name: "الفوسفات",    stem: "فوسفات",   fam: "poly",     poly: true }
  };

  var CATIONS = ["H", "Na", "K", "Ag", "NH4", "Mg", "Ca", "Ba", "Cu", "Zn", "Fe2", "Fe3", "Al"];
  var ANIONS = ["F", "Cl", "Br", "I", "OH", "NO3", "O", "S", "CO3", "SO4", "PO4"];

  /* المركّبات الثلاثون في «دفتر المركّبات» */
  var CURATED = [
    ["Na", "Cl"], ["K", "Cl"], ["Na", "F"], ["K", "Br"], ["Na", "OH"], ["Na", "NO3"],
    ["Na", "CO3"], ["Na", "SO4"], ["Ca", "Cl"], ["Ca", "O"], ["Ca", "OH"], ["Ca", "CO3"],
    ["Ca", "SO4"], ["Mg", "O"], ["Mg", "Cl"], ["Al", "Cl"], ["Al", "O"], ["Al", "OH"],
    ["Fe3", "O"], ["Fe3", "Cl"], ["Cu", "SO4"], ["Ag", "NO3"], ["NH4", "Cl"], ["NH4", "SO4"],
    ["H", "Cl"], ["H", "OH"], ["H", "SO4"], ["Ba", "SO4"], ["H", "NO3"], ["NH4", "NO3"]
  ];

  /* أسماء شائعة إضافية لبعض المركّبات */
  var COMMON = {
    "Na|Cl": "ملح الطعام",
    "H|OH": "الماء",
    "Ca|CO3": "الحجر الجيري",
    "Na|OH": "الصودا الكاوية",
    "Ca|O": "الجير الحي",
    "H|Cl": "حمض الهيدروكلوريك",
    "H|SO4": "حمض الكبريتيك",
    "H|NO3": "حمض النيتريك",
    "NH4|NO3": "سماد نترات الأمونيوم",
    "Na|CO3": "صودا الخبز الصناعية (رماد الصودا)",
    "Ba|SO4": "كبريتات الباريوم (صبغة طبية للأشعة)"
  };

  /* أسماء خاصة لمركّبات الهيدروجين */
  var H_NAMES = {
    "H|Cl": "كلوريد الهيدروجين",
    "H|OH": "الماء",
    "H|SO4": "كبريتات الهيدروجين",
    "H|NO3": "نترات الهيدروجين",
    "H|CO3": "كربونات الهيدروجين",
    "H|F": "فلوريد الهيدروجين",
    "H|Br": "بروميد الهيدروجين",
    "H|I": "يوديد الهيدروجين",
    "H|S": "كبريتيد الهيدروجين",
    "H|PO4": "فوسفات الهيدروجين"
  };

  /* الجدول الدوري المبسّط: 29 عنصراً */
  var ELEMENTS = [
    { z: 1,  sym: "H",  ar: "الهيدروجين",  mass: "1",   cat: "nonmetal",  group: 1,  period: 1, ion: "H",   ionText: "يفقد إلكتروناً واحداً فيكوّن H⁺ (أو يشاركه في رابطة تساهمية)." },
    { z: 2,  sym: "He", ar: "الهيليوم",    mass: "4",   cat: "noble",     group: 18, period: 1, ionText: "غاز نبيل مستقر: لا يكوّن أيونات في الظروف العادية." },
    { z: 3,  sym: "Li", ar: "الليثيوم",    mass: "7",   cat: "alkali",    group: 1,  period: 2, ionText: "فلز قلوي: يفقد إلكتروناً واحداً فيكوّن أيوناً بشحنة +1." },
    { z: 4,  sym: "Be", ar: "البيريليوم",  mass: "9",   cat: "alkaline",  group: 2,  period: 2, ionText: "فلز قلوي ترابي: يفقد إلكترونين فيكوّن أيوناً بشحنة +2." },
    { z: 5,  sym: "B",  ar: "البورون",     mass: "11",  cat: "metalloid", group: 13, period: 2, ionText: "شبه فلز: يكوّن روابط تساهمية غالباً." },
    { z: 6,  sym: "C",  ar: "الكربون",     mass: "12",  cat: "nonmetal",  group: 14, period: 2, ionText: "لا فلز: يشارك إلكتروناته في روابط تساهمية." },
    { z: 7,  sym: "N",  ar: "النيتروجين",  mass: "14",  cat: "nonmetal",  group: 15, period: 2, ionText: "لا فلز: يكوّن روابط تساهمية، ويدخل في أيون النترات NO₃⁻." },
    { z: 8,  sym: "O",  ar: "الأكسجين",    mass: "16",  cat: "nonmetal",  group: 16, period: 2, ion: "O",  ionText: "لا فلز: يكتسب إلكترونين فيكوّن أيون الأكسيد O²⁻." },
    { z: 9,  sym: "F",  ar: "الفلور",      mass: "19",  cat: "halogen",   group: 17, period: 2, ion: "F",  ionText: "هالوجين: يكتسب إلكتروناً واحداً فيكوّن F⁻." },
    { z: 10, sym: "Ne", ar: "النيون",      mass: "20",  cat: "noble",     group: 18, period: 2, ionText: "غاز نبيل مستقر: لا يكوّن أيونات في الظروف العادية." },
    { z: 11, sym: "Na", ar: "الصوديوم",    mass: "23",  cat: "alkali",    group: 1,  period: 3, ion: "Na", ionText: "فلز قلوي: يفقد إلكتروناً واحداً فيكوّن Na⁺." },
    { z: 12, sym: "Mg", ar: "المغنيزيوم",  mass: "24",  cat: "alkaline",  group: 2,  period: 3, ion: "Mg", ionText: "فلز قلوي ترابي: يفقد إلكترونين فيكوّن Mg²⁺." },
    { z: 13, sym: "Al", ar: "الألمنيوم",   mass: "27",  cat: "post",      group: 13, period: 3, ion: "Al", ionText: "فلز: يفقد ثلاثة إلكترونات فيكوّن Al³⁺." },
    { z: 14, sym: "Si", ar: "السيليكون",   mass: "28",  cat: "metalloid", group: 14, period: 3, ionText: "شبه فلز: يكوّن روابط تساهمية غالباً (أشباه الموصلات)." },
    { z: 15, sym: "P",  ar: "الفوسفور",    mass: "31",  cat: "nonmetal",  group: 15, period: 3, ionText: "لا فلز: يدخل في أيون الفوسفات PO₄³⁻." },
    { z: 16, sym: "S",  ar: "الكبريت",     mass: "32",  cat: "nonmetal",  group: 16, period: 3, ion: "S",  ionText: "لا فلز: يكتسب إلكترونين فيكوّن S²⁻." },
    { z: 17, sym: "Cl", ar: "الكلور",      mass: "35.5", cat: "halogen",  group: 17, period: 3, ion: "Cl", ionText: "هالوجين: يكتسب إلكتروناً واحداً فيكوّن Cl⁻." },
    { z: 18, sym: "Ar", ar: "الأرغون",     mass: "40",  cat: "noble",     group: 18, period: 3, ionText: "غاز نبيل مستقر: لا يكوّن أيونات في الظروف العادية." },
    { z: 19, sym: "K",  ar: "البوتاسيوم",  mass: "39",  cat: "alkali",    group: 1,  period: 4, ion: "K",  ionText: "فلز قلوي: يفقد إلكتروناً واحداً فيكوّن K⁺." },
    { z: 20, sym: "Ca", ar: "الكالسيوم",   mass: "40",  cat: "alkaline",  group: 2,  period: 4, ion: "Ca", ionText: "فلز قلوي ترابي: يفقد إلكترونين فيكوّن Ca²⁺." },
    { z: 24, sym: "Cr", ar: "الكروم",      mass: "52",  cat: "transition", group: 6, period: 4, ionText: "فلز انتقالي: قد يكوّن أيونات +2 أو +3 (وأحياناً +6)." },
    { z: 25, sym: "Mn", ar: "المنغنيز",    mass: "55",  cat: "transition", group: 7, period: 4, ionText: "فلز انتقالي: يكوّن أيونات بأكثر من شحنة (مثل +2 و+4)." },
    { z: 26, sym: "Fe", ar: "الحديد",      mass: "56",  cat: "transition", group: 8, period: 4, ions: ["Fe2", "Fe3"], ionText: "فلز انتقالي: يكوّن Fe²⁺ (حديد II) أو Fe³⁺ (حديد III)." },
    { z: 29, sym: "Cu", ar: "النحاس",      mass: "63.5", cat: "transition", group: 11, period: 4, ion: "Cu", ionText: "فلز انتقالي: يكوّن في مركّباته الشائعة Cu²⁺." },
    { z: 30, sym: "Zn", ar: "الزنك",       mass: "65",  cat: "transition", group: 12, period: 4, ion: "Zn", ionText: "فلز انتقالي: يفقد إلكترونين فيكوّن Zn²⁺." },
    { z: 35, sym: "Br", ar: "البروم",      mass: "80",  cat: "halogen",   group: 17, period: 4, ion: "Br", ionText: "هالوجين: يكتسب إلكتروناً واحداً فيكوّن Br⁻." },
    { z: 47, sym: "Ag", ar: "الفضة",       mass: "108", cat: "transition", group: 11, period: 5, ion: "Ag", ionText: "فلز انتقالي: يكوّن Ag⁺ في مركّباته الشائعة." },
    { z: 53, sym: "I",  ar: "اليود",       mass: "127", cat: "halogen",   group: 17, period: 5, ion: "I",  ionText: "هالوجين: يكتسب إلكتروناً واحداً فيكوّن I⁻." },
    { z: 56, sym: "Ba", ar: "الباريوم",    mass: "137", cat: "alkaline",  group: 2,  period: 6, ion: "Ba", ionText: "فلز قلوي ترابي: يفقد إلكترونين فيكوّن Ba²⁺." }
  ];

  var CATS = {
    alkali:     { label: "فلزات قلوية", color: "#e9b64a", soft: "#fbe9bd" },
    alkaline:   { label: "فلزات قلوية ترابية", color: "#f08b62", soft: "#ffe0cf" },
    transition: { label: "فلزات انتقالية", color: "#8fd0e8", soft: "#d9f0f8" },
    post:       { label: "فلزات أخرى", color: "#b6dbb5", soft: "#dff0da" },
    metalloid:  { label: "أشباه فلزات", color: "#cbbcf2", soft: "#ece6ff" },
    nonmetal:   { label: "لا فلزات", color: "#9fd8b6", soft: "#dff2e5" },
    halogen:    { label: "هالوجينات", color: "#d8ef8a", soft: "#edf6c8" },
    noble:      { label: "غازات نبيلة", color: "#e7d3b0", soft: "#f6ecd9" }
  };

  window.EL_DATA = {
    FAMILIES: FAMILIES,
    IONS: IONS,
    CATIONS: CATIONS,
    ANIONS: ANIONS,
    CURATED: CURATED,
    COMMON: COMMON,
    H_NAMES: H_NAMES,
    ELEMENTS: ELEMENTS,
    CATS: CATS
  };
})();
