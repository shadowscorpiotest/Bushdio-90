const pptxgen = require("pptxgenjs");
const React = require("react");
const RDS = require("react-dom/server");
const sharp = require("sharp");
const fa = require("react-icons/fa6");
const NOTES = require("./notes.js");
const { applyTheme } = require(process.env.SKILL + "/scripts/apply_theme.js");

const THEME = {
  name: "Moon Aurora",
  headFontFace: "B Nazanin",
  bodyFontFace: "B Nazanin",
  colors: {
    dk1: "210635", lt1: "FFFFFF", dk2: "420D4B", lt2: "F5D5E0",
    accent1: "C2399F", accent2: "6667AB", accent3: "7B337E",
    accent4: "4E7BD9", accent5: "6E5F86", accent6: "E06AA8",
    hlink: "6667AB", folHlink: "7B337E",
  },
};
const H = THEME.colors;
const W = 13.333, HT = 7.5;
const FONT = "B Nazanin", FS = (n) => n;

// ---------- background images ----------
function hexPath(cx, cy, r) {
  const pts = [];
  for (let i = 0; i < 6; i++) { const a = Math.PI / 180 * (60 * i + 30); pts.push(`${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)}`); }
  return `M${pts.join("L")}Z`;
}
function hexGrid(w, h, r, color, op) {
  let d = ""; const dx = Math.sqrt(3) * r, dy = 1.5 * r;
  for (let row = -1, y = 0; y < h + r * 2; row++, y = row * dy)
    for (let col = -1; col * dx < w + dx; col++) d += hexPath(col * dx + (row % 2 ? dx / 2 : 0), y, r * 0.94);
  return `<path d="${d}" fill="none" stroke="${color}" stroke-width="1.4" stroke-opacity="${op}"/>`;
}
async function bg(kind) {
  const w = 1920, h = 1080, strong = kind !== "content";
  let lines = "";
  for (let x = 0; x <= w; x += 80) lines += `<line x1="${x}" y1="0" x2="${x}" y2="${h}"/>`;
  for (let y = 0; y <= h; y += 80) lines += `<line x1="0" y1="${y}" x2="${w}" y2="${y}"/>`;
  const blobs = kind === "title"
    ? `<circle cx="380" cy="520" r="420" fill="#C2399F" opacity="0.35"/><circle cx="700" cy="180" r="300" fill="#6667AB" opacity="0.35"/><circle cx="1750" cy="980" r="380" fill="#F5D5E0" opacity="0.9"/><circle cx="1650" cy="120" r="260" fill="#8C8EE6" opacity="0.25"/>`
    : kind === "close"
    ? `<circle cx="960" cy="420" r="460" fill="#C2399F" opacity="0.28"/><circle cx="600" cy="700" r="380" fill="#6667AB" opacity="0.3"/><circle cx="1400" cy="300" r="360" fill="#F5D5E0" opacity="0.9"/>`
    : `<circle cx="1950" cy="-60" r="420" fill="#F5D5E0" opacity="0.95"/><circle cx="1800" cy="120" r="230" fill="#8C8EE6" opacity="0.18"/><circle cx="-80" cy="1120" r="430" fill="#F5D5E0" opacity="0.8"/><circle cx="120" cy="1080" r="220" fill="#C2399F" opacity="0.10"/>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
  <defs><filter id="b" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${strong ? 110 : 90}"/></filter>
   <linearGradient id="base" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FBF8FD"/><stop offset="1" stop-color="#F3EEF8"/></linearGradient></defs>
  <rect width="${w}" height="${h}" fill="url(#base)"/>
  <g filter="url(#b)">${blobs}</g>
  <g stroke="#6667AB" stroke-opacity="${strong ? 0.07 : 0.05}" stroke-width="1">${lines}</g>
  ${strong ? `<circle cx="${kind === "title" ? 430 : 960}" cy="${kind === "title" ? 560 : 420}" r="420" fill="none" stroke="#7B337E" stroke-opacity="0.12" stroke-width="2"/><circle cx="${kind === "title" ? 430 : 960}" cy="${kind === "title" ? 560 : 420}" r="500" fill="none" stroke="#6667AB" stroke-opacity="0.10" stroke-width="1.5" stroke-dasharray="6 12"/>` : ""}
 </svg>`;
  return "image/png;base64," + (await sharp(Buffer.from(svg)).png().toBuffer()).toString("base64");
}

async function icon(Comp, color, size = 256) {
  const svg = RDS.renderToStaticMarkup(React.createElement(Comp, { color: "#" + color, size: String(size) }));
  return "image/png;base64," + (await sharp(Buffer.from(svg)).png().toBuffer()).toString("base64");
}
const orbCache = {};
function shade(hex, f) { const n = parseInt(hex, 16); const c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.max(0, Math.min(255, Math.round(f > 0 ? v + (255 - v) * f : v * (1 + f))))); return "#" + c.map((v) => v.toString(16).padStart(2, "0")).join(""); }
async function orb(hex) {
  if (orbCache[hex]) return orbCache[hex];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><defs>
   <radialGradient id="g" cx="0.38" cy="0.32" r="0.75"><stop offset="0" stop-color="${shade(hex, 0.55)}"/><stop offset="0.5" stop-color="#${hex}"/><stop offset="1" stop-color="${shade(hex, -0.45)}"/></radialGradient>
   <radialGradient id="hl" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#fff" stop-opacity="0.75"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
   <linearGradient id="rim" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0.9"/><stop offset="1" stop-color="#fff" stop-opacity="0.1"/></linearGradient></defs>
   <circle cx="200" cy="200" r="196" fill="url(#g)"/><circle cx="200" cy="200" r="193" fill="none" stroke="url(#rim)" stroke-width="5"/>
   <ellipse cx="160" cy="115" rx="105" ry="60" fill="url(#hl)"/></svg>`;
  return (orbCache[hex] = "image/png;base64," + (await sharp(Buffer.from(svg)).png().toBuffer()).toString("base64"));
}
async function blob() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800"><defs><filter id="b"><feGaussianBlur stdDeviation="40"/></filter>
   <linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F5D5E0"/><stop offset="0.5" stop-color="#C2399F"/><stop offset="1" stop-color="#6667AB"/></linearGradient></defs>
   <circle cx="400" cy="400" r="300" fill="url(#g)" filter="url(#b)" opacity="0.38"/></svg>`;
  return "image/png;base64," + (await sharp(Buffer.from(svg)).png().toBuffer()).toString("base64");
}

// ---------- helpers ----------
const FA_DIG = "۰۱۲۳۴۵۶۷۸۹";
const P = (s) => String(s).replace(/[0-9]/g, (d) => FA_DIG[d]);

(async () => {
  const pres = new pptxgen();
  pres.layout = "LAYOUT_WIDE";
  pres.rtlMode = true;
  pres.title = "استراتژی بین‌المللی BYD";
  pres.subject = "بازاریابی بین‌الملل";
  pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
  const C = pres.SchemeColor;
  const MAP = { tx1: "dk1", tx2: "dk2", bg1: "lt1", bg2: "lt2" };
  const hx = (c) => H[MAP[c] || c] || c;
  const S = pres.shapes;

  const BLOB = await blob();
  let decoI = 0;
  const DECO = [[-1.8, 4.4, 4.2], [10.6, 4.8, 4.0], [-2.4, 1.8, 3.6], [4.8, 5.6, 3.6], [11.4, 2.4, 3.4], [-1.6, 5.2, 3.8], [8.0, 5.8, 3.4], [1.0, 5.9, 3.4]];
  const BG_TITLE = await bg("title"), BG_CONTENT = await bg("content"), BG_CLOSE = await bg("close");

  const base = { rtlMode: true, lang: "fa-IR" };
  pres.defineSlideMaster({
    title: "Title Dark", background: { data: BG_TITLE },
    objects: [],
  });
  pres.defineSlideMaster({
    title: "Content", background: { data: BG_CONTENT },
    objects: [
      { placeholder: { options: { name: "title", type: "title", x: 3.2, y: 0.42, w: 9.53, h: 0.9, align: "right", valign: "middle", fontSize: 32, bold: true, color: C.text1, fontFace: FONT, margin: 0, ...base }, text: "" } },
      { text: { text: "درس بازاریابی بین‌الملل  |  آذر ۱۴۰۵", options: { x: 7.0, y: 6.98, w: 5.73, h: 0.3, fontSize: 11, fontFace: FONT, color: C.accent5, align: "right", margin: 0, ...base } } },
    ],
    slideNumber: { x: 0.6, y: 6.98, w: 0.6, h: 0.3, fontSize: 11, fontFace: FONT, color: C.accent5, align: "left" },
  });
  pres.defineSlideMaster({ title: "Closing", background: { data: BG_CLOSE }, objects: [] });

  // text helper: right aligned RTL text box
  const T = (slide, text, o) => slide.addText(Array.isArray(text) ? text.map((r) => ({ text: r.text, options: { rtlMode: o.rtlMode ?? true, lang: "fa-IR", fontFace: FONT, ...(r.options || {}), ...(r.options && r.options.fontSize ? { fontSize: FS(r.options.fontSize) } : {}) } })) : text, { fontFace: FONT, isTextBox: true, margin: 0, align: "right", valign: "top", color: C.text1, fontSize: 14, ...base, ...o, fontSize: FS(o.fontSize ?? 14) });
  const card = (slide, x, y, w, h, name, o = {}) => slide.addShape(S.ROUNDED_RECTANGLE, {
    x, y, w, h, rectRadius: 0.14, fill: { color: C.background1, transparency: o.tr ?? 18 },
    line: { color: o.line || C.background1, width: 1.25, transparency: o.line ? (o.lineTr ?? 40) : 0 }, objectName: name,
    shadow: { type: "outer", color: "420D4B", blur: 22, offset: 5, angle: 90, opacity: 0.13 },
  });
  const hex = async (slide, x, y, w, color, Ico, name, o = {}) => {
    const h = w * 0.866, d = Math.min(w, h * 1.06);
    slide.addImage({ data: await orb(hx(color)), x: x + (w - d) / 2, y: y + (h - d) / 2, w: d, h: d, objectName: name,
      shadow: { type: "outer", color: hx(color), blur: 16, offset: 6, angle: 90, opacity: 0.35 } });
    if (Ico) { const s2 = d * 0.46; slide.addImage({ data: await icon(Ico, o.icolor || H.lt1), x: x + (w - s2) / 2, y: y + (h - s2) / 2, w: s2, h: s2, objectName: name + "i" }); }
  };
  const tag = (slide, n, label) => {
    slide.addShape(S.ROUNDED_RECTANGLE, { x: 0.6, y: 0.62, w: 2.45, h: 0.48, rectRadius: 0.24, fill: { color: C.accent1, transparency: 78 }, line: { color: C.accent1, width: 1 }, objectName: "!!tagbox" });
    T(slide, [{ text: `محور ${P(n)}  `, options: { bold: true, color: C.accent1 } }, { text: label }], { x: 0.7, y: 0.62, w: 2.25, h: 0.48, fontSize: 12, align: "center", valign: "middle", objectName: "!!tagtxt" });
  };
  const content = (title, sec) => {
    const s = pres.addSlide({ masterName: "Content", sectionTitle: sec });
    const pos = DECO[(decoI++) % DECO.length];
    s.addImage({ data: BLOB, x: pos[0], y: pos[1], w: pos[2], h: pos[2], objectName: "!!deco" });
    s.addText(title, { placeholder: "title", ...base });
    return s;
  };
  let noteI = 0;
  const notes = (s) => s.addNotes(NOTES[noteI++].text.join("\n\n"));
  const chartBase = {
    catAxisLabelColor: H.accent5, valAxisLabelColor: H.accent5, catAxisLabelFontFace: FONT, valAxisLabelFontFace: FONT,
    dataLabelFontFace: FONT, titleFontFace: FONT, legendFontFace: FONT, catAxisLabelFontSize: 13, valAxisLabelFontSize: 11,
    dataLabelColor: H.dk1, dataLabelFontSize: 13, dataLabelFontBold: true, showValue: true,
    valGridLine: { color: "E6DDF0", size: 0.5 }, catGridLine: { style: "none" }, catAxisLineShow: false, valAxisLineShow: false,
    showTitle: false,
  };

  // ================= 1. TITLE =================
  pres.addSection({ title: "مقدمه" });
  {
    const s = pres.addSlide({ masterName: "Title Dark", sectionTitle: "مقدمه" });
    // honeycomb cluster (left)
    await hex(s, 1.15, 1.55, 2.9, C.accent1, null, "a01_zoom_hexBig");
    T(s, "BYD", { x: 1.15, y: 1.55, w: 2.9, h: 2.51, fontSize: 54, bold: true, color: C.background1, align: "center", valign: "middle", rtlMode: false, lang: "en-US", objectName: "a01_zoom_byd" });
    await hex(s, 3.45, 3.55, 1.6, C.accent2, fa.FaBatteryFull, "a02_zoom_h2");
    await hex(s, 0.75, 4.25, 1.35, C.accent3, fa.FaCarSide, "a03_zoom_h3", { icolor: H.lt1 });
    await hex(s, 2.25, 4.95, 1.2, C.accent4, fa.FaEarthAsia, "a04_zoom_h4");
    await hex(s, 4.3, 1.1, 0.9, C.accent5, fa.FaShip, "a04_zoom_h5");

    s.addShape(S.ROUNDED_RECTANGLE, { x: 9.43, y: 1.35, w: 3.3, h: 0.5, rectRadius: 0.25, fill: { color: C.accent2, transparency: 82 }, line: { color: C.accent2, width: 1 }, objectName: "a05_fade_kick" });
    T(s, "درس بازاریابی بین‌الملل", { x: 9.43, y: 1.35, w: 3.3, h: 0.5, fontSize: 14, bold: true, color: C.accent2, align: "center", valign: "middle", objectName: "a05_fade_kickt" });
    T(s, "چگونه شرکت‌های چینی بازارهای جهانی را تصاحب می‌کنند؟", { x: 5.6, y: 2.05, w: 7.13, h: 2.25, fontSize: 36, bold: true, valign: "middle", lineSpacingMultiple: 1.15, objectName: "a06_wipeL_title" });
    T(s, [{ text: "بررسی استراتژی بین‌المللی " }, { text: "BYD", options: { color: C.accent1, bold: true } }], { x: 5.6, y: 4.45, w: 7.13, h: 0.7, fontSize: 26, color: C.accent2, objectName: "a07_fade_sub" });
    T(s, [
      { text: "ارائه‌دهنده: ", options: { color: C.accent5 } }, { text: "[نام و نام خانوادگی]", options: { breakLine: true } },
      { text: "استاد: ", options: { color: C.accent5 } }, { text: "[نام استاد]", options: { breakLine: true } },
      { text: "[نام دانشگاه]  |  آذر ۱۴۰۵", options: { color: C.accent5 } },
    ], { x: 5.6, y: 5.4, w: 7.13, h: 1.3, fontSize: 15, lineSpacingMultiple: 1.25, objectName: "a08_fade_info" });
    notes(s);
  }

  // ================= 2. AGENDA =================
  {
    const s = content("نقشه راه ارائه", "مقدمه");
    const items = [
      ["مزیت رقابتی چین در تولید خودروی برقی", fa.FaFlag, C.accent1],
      ["زنجیره تأمین باتری و کاهش هزینه تولید", fa.FaBatteryThreeQuarters, C.accent2],
      ["استراتژی قیمت‌گذاری در بازارهای خارجی", fa.FaTags, C.accent3],
      ["رقابت BYD با تسلا و خودروسازان اروپایی", fa.FaFlagCheckered, C.accent4],
      ["تعرفه‌های گمرکی و محدودیت‌های تجاری اروپا", fa.FaScaleBalanced, C.accent6],
      ["تأثیر کشور مبدأ بر تصویر برند", fa.FaGem, C.accent2],
    ];
    for (let i = 0; i < 6; i++) {
      const r = Math.floor(i / 3), c = i % 3;
      const x = 0.6 + (2 - c) * 4.16, y = 1.75 + r * 2.55, w = 3.81, h = 2.2, nm = `a${String(i + 1).padStart(2, "0")}_zoom_c${i}`;
      card(s, x, y, w, h, nm);
      await hex(s, x + w - 1.2, y + 0.3, 0.95, items[i][2], items[i][1], nm + "h", { icolor: items[i][2] === C.accent3 ? H.lt1 : H.lt1 });
      T(s, P(i + 1), { x: x + 0.25, y: y + 0.2, w: 1.2, h: 0.9, fontSize: 40, bold: true, color: C.accent5, align: "left", rtlMode: false, objectName: nm + "n" });
      T(s, items[i][0], { x: x + 0.25, y: y + 1.2, w: w - 0.5, h: 0.85, fontSize: 17, bold: true, valign: "middle", objectName: nm + "t" });
    }
    notes(s);
  }

  // ================= 3. BYD AT A GLANCE =================
  {
    const s = content("BYD در یک نگاه: از باتری‌ساز تا رهبر جهانی", "مقدمه");
    const stats = [
      ["۴٫۶ میلیون", "خودرو فروش کل در سال ۲۰۲۵", C.accent1],
      ["۲٫۲۵ میلیون", "خودروی تمام‌برقی — رتبه ۱ جهان", C.accent2],
      ["۱٫۶۹ میلیون", "فروش خارجی در ۱۱ ماه نخست ۲۰۲۶", C.accent3],
    ];
    stats.forEach((st, i) => {
      const x = 0.6 + (2 - i) * 4.16, nm = `a0${i + 1}_zoom_st${i}`;
      card(s, x, 1.65, 3.81, 1.75, nm);
      T(s, st[0], { x: x + 0.25, y: 1.8, w: 3.31, h: 0.85, fontSize: 36, bold: true, color: st[2], align: "center", valign: "middle", objectName: nm + "v" });
      T(s, st[1], { x: x + 0.25, y: 2.7, w: 3.31, h: 0.5, fontSize: 14, color: C.accent5, align: "center", objectName: nm + "l" });
    });
    // timeline
    s.addShape(S.LINE, { x: 1.2, y: 4.75, w: 10.9, h: 0, line: { color: C.accent5, width: 2, dashType: "dash" }, objectName: "a04_wipeL_line" });
    const tl = [
      ["۱۹۹۵", "تأسیس در شنژن؛ سازنده باتری موبایل"], ["۲۰۰۳", "ورود به خودروسازی"], ["۲۰۰۸", "سرمایه‌گذاری وارن بافت"],
      ["۲۰۲۰", "معرفی باتری تیغه‌ای Blade"], ["۲۰۲۲", "توقف کامل تولید خودروی بنزینی"], ["۲۰۲۵", "پیشی گرفتن از تسلا در خودروی تمام‌برقی"],
    ];
    for (let i = 0; i < 6; i++) {
      const cx = 11.68 - i * 2.0, nm = `a${String(5 + i).padStart(2, "0")}_fade_t${i}`;
      const last = i === 5;
      s.addShape(S.OVAL, { x: cx - 0.26, y: 4.49, w: 0.52, h: 0.52, fill: { color: last ? C.accent1 : C.accent2 }, line: { color: C.background1, width: 3 }, shadow: { type: "outer", color: "420D4B", blur: 10, offset: 3, angle: 90, opacity: 0.25 }, objectName: nm + "h" });
      T(s, tl[i][0], { x: cx - 1.0, y: 3.85, w: 2.0, h: 0.5, fontSize: 20, bold: true, color: last ? C.accent1 : C.accent3, align: "center", objectName: nm + "y" });
      T(s, tl[i][1], { x: cx - 0.95, y: 5.2, w: 1.9, h: 1.2, fontSize: 14, align: "center", objectName: nm + "d" });
    }
    notes(s);
  }


  // ================= 4. ENTRY MODES (NEW) =================
  {
    const s = content("مسیر جهانی‌شدن BYD: شیوه‌های ورود", "مقدمه");
    const steps = [
      ["صادرات اولیه", "اتوبوس برقی و باتری؛ نخستین حضور در بازارهای غربی", fa.FaBoxOpen, C.accent5],
      ["شریک توزیع محلی", "واردکنندگان محلی: نروژ ۲۰۲۱، استرالیا و تایلند ۲۰۲۲", fa.FaHandshake, C.accent2],
      ["شبکه فروش", "شعبه‌های ملی BYD و گسترش سریع نمایندگی‌ها", fa.FaStore, C.accent3],
      ["تولید محلی", "سرمایه‌گذاری مستقیم: تایلند، ازبکستان، برزیل، مجارستان", fa.FaIndustry, C.accent1],
    ];
    for (let i = 0; i < 4; i++) {
      const w = 2.85, h = 1.45 + i * 0.25, x = 0.6 + (3 - i) * 3.093, y = 3.95 - h, nm = `a0${i + 1}_zoom_st${i}`;
      card(s, x, y, w, h, nm, { line: steps[i][3], lineTr: 45 });
      await hex(s, x + w - 0.74, y + 0.16, 0.58, steps[i][3], steps[i][2], nm + "h");
      T(s, steps[i][0], { x: x + 0.15, y: y + 0.17, w: w - 0.95, h: 0.5, fontSize: 16, bold: true, color: steps[i][3], valign: "middle", objectName: nm + "t" });
      T(s, steps[i][1], { x: x + 0.15, y: y + 0.78, w: w - 0.3, h: 0.6, fontSize: 12.5, color: C.accent5, objectName: nm + "b" });
    }
    s.addShape(S.LINE, { x: 0.75, y: 4.15, w: 11.85, h: 0, line: { color: C.accent3, width: 2, beginArrowType: "triangle" }, objectName: "a05_wipeL_arrow" });
    T(s, "افزایش تعهد منابع، کنترل و ریسک", { x: 3.9, y: 4.2, w: 5.5, h: 0.35, fontSize: 12, bold: true, color: C.accent3, align: "center", objectName: "a05_wipeL_arrowt" });
    const th = [
      [6.84, "مدل اوپسالا (Johanson & Vahlne)", [["", "ورود تدریجی: از تعهد کم به تعهد زیاد و از بازارهای آشنا به دورتر، همراه با یادگیری از بازار"], ["BYD: ", "اتوبوس و باتری ← واردکننده محلی ← شعبه ← کارخانه"]], fa.FaStairs, C.accent2, "a06"],
      [0.6, "پارادایم OLI دانینگ", [["مالکیت: ", "فناوری باتری و مزیت هزینه"], ["مکان: ", "مجارستان برای دسترسی بدون تعرفه به اروپا"], ["درونی‌سازی: ", "کارخانه و کشتی خودی به‌جای واگذاری لیسانس"]], fa.FaCubes, C.accent1, "a07"],
    ];
    for (const t of th) {
      const nm = `${t[5]}_zoom_th`;
      card(s, t[0], 4.75, 5.89, 1.95, nm);
      await hex(s, t[0] + 5.89 - 1.05, 4.95, 0.85, t[4], t[3], nm + "h");
      T(s, t[1], { x: t[0] + 0.25, y: 4.88, w: 4.5, h: 0.45, fontSize: 16, bold: true, color: t[4], objectName: nm + "t" });
      T(s, t[2].flatMap(([k, v], j) => [...(k ? [{ text: k, options: { bold: true, color: C.text1 } }] : []), { text: v, options: { breakLine: j < t[2].length - 1 } }]),
        { x: t[0] + 0.25, y: 5.35, w: 4.55, h: 1.25, fontSize: 12.5, color: C.accent5, lineSpacingMultiple: 1.1, objectName: nm + "b" });
    }
    notes(s);
  }

  // ================= 4. FOUR PILLARS =================
  pres.addSection({ title: "مزیت رقابتی چین" });
  {
    const s = content("چرا چین؟ چهار ستون مزیت رقابتی", "مزیت رقابتی چین");
    tag(s, 1, "مزیت رقابتی");
    const p = [
      ["بزرگ‌ترین بازار داخلی جهان", "حدود نیمی از خودروهای نو در چین برقی یا هیبرید پلاگین هستند؛ مقیاس اقتصادی پیش از ورود به بازار جهانی", fa.FaUsers, C.accent1],
      ["حمایت هدفمند دولت", "یارانه خرید، معافیت مالیاتی، اعتبار ارزان؛ برآورد CSIS: بیش از ۲۳۰ میلیارد دلار (۲۰۰۹ تا ۲۰۲۳)", fa.FaLandmark, C.accent3],
      ["زنجیره تأمین یکپارچه", "از معدن و پالایش تا سلول باتری و تراشه، همه در یک اکوسیستم صنعتی نزدیک به هم", fa.FaLink, C.accent2],
      ["سرعت و رقابت بی‌رحمانه", "توسعه مدل جدید در ۱۸ تا ۲۴ ماه (در برابر ۴ تا ۵ سال)؛ بیش از ۱۰۰ برند رقیب در بازار داخلی", fa.FaBolt, C.accent4],
    ];
    for (let i = 0; i < 4; i++) {
      const r = Math.floor(i / 2), c = i % 2;
      const x = 0.6 + (1 - c) * 6.24, y = 1.65 + r * 2.6, w = 5.89, h = 2.3, nm = `a0${i + 1}_zoom_p${i}`;
      card(s, x, y, w, h, nm);
      await hex(s, x + w - 1.35, y + 0.35, 1.05, p[i][3], p[i][2], nm + "h", { icolor: p[i][3] === C.accent3 ? H.lt1 : H.lt1 });
      T(s, p[i][0], { x: x + 0.3, y: y + 0.32, w: w - 1.9, h: 0.5, fontSize: 20, bold: true, objectName: nm + "t" });
      T(s, p[i][1], { x: x + 0.3, y: y + 0.92, w: w - 1.9, h: 1.2, fontSize: 14, color: C.accent5, lineSpacingMultiple: 1.2, objectName: nm + "b" });
    }
    notes(s);
  }

  // ================= 5. PORTER DIAMOND =================
  {
    const s = content("الماس پورتر: مزیت رقابتی ملی چین", "مزیت رقابتی چین");
    tag(s, 1, "مزیت رقابتی");
    const cx = 6.667, cy = 4.175;
    s.addShape(S.DIAMOND, { x: cx - 1.35, y: cy - 1.05, w: 2.7, h: 2.1, fill: { color: C.accent1 }, line: { color: C.background1, width: 3 }, shadow: { type: "outer", color: "C2399F", blur: 24, offset: 6, angle: 90, opacity: 0.35 }, objectName: "a01_zoom_dia" });
    T(s, "مزیت رقابتی ملی چین", { x: cx - 0.95, y: cy - 0.5, w: 1.9, h: 1.0, fontSize: 16, bold: true, color: C.background1, align: "center", valign: "middle", objectName: "a01_zoom_diat" });
    const ln = { color: C.accent5, width: 1.5, dashType: "dash" };
    s.addShape(S.LINE, { x: cx, y: 2.8, w: 0, h: cy - 1.05 - 2.8, line: { ...ln }, objectName: "a02_fade_l1" });
    s.addShape(S.LINE, { x: cx, y: cy + 1.05, w: 0, h: 5.45 - cy - 1.05, line: { ...ln }, objectName: "a02_fade_l2" });
    s.addShape(S.LINE, { x: 4.45, y: cy, w: cx - 1.35 - 4.45, h: 0, line: { ...ln }, objectName: "a02_fade_l3" });
    s.addShape(S.LINE, { x: cx + 1.35, y: cy, w: 8.9 - cx - 1.35, h: 0, line: { ...ln }, objectName: "a02_fade_l4" });
    const nodes = [
      [4.867, 1.55, "شرایط عوامل تولید", "نیروی کار مهندسی فراوان و ارزان، مواد اولیه فرآوری‌شده", C.accent2],
      [8.9, 3.55, "شرایط تقاضا", "بازار عظیم شهری و مصرف‌کننده فناوری‌دوست و سخت‌گیر", C.accent3],
      [4.867, 5.45, "صنایع مرتبط و پشتیبان", "خوشه‌های باتری، الکترونیک و تراشه در کنار هم", C.accent1],
      [0.85, 3.55, "استراتژی، ساختار و رقابت", "جنگ قیمت داخلی؛ فقط کارآمدترین‌ها باقی می‌مانند", C.accent2],
    ];
    nodes.forEach((n, i) => {
      const nm = `a0${i + 3}_zoom_n${i}`;
      card(s, n[0], n[1], 3.6, 1.25, nm, { line: n[4], lineTr: 20 });
      T(s, n[2], { x: n[0] + 0.2, y: n[1] + 0.12, w: 3.2, h: 0.42, fontSize: 16, bold: true, color: n[4], objectName: nm + "t" });
      T(s, n[3], { x: n[0] + 0.2, y: n[1] + 0.55, w: 3.2, h: 0.62, fontSize: 13, color: C.accent5, objectName: nm + "b" });
    });
    // government & chance
    [[9.43, "دولت: کاتالیزور", "یارانه، سیاست صنعتی بلندمدت، استانداردها", fa.FaLandmark], [0.6, "شانس / فرصت", "گذار جهانی به خودروی برقی و اهداف اقلیمی", fa.FaWandMagicSparkles]].forEach((g, i) => {
      const nm = `a07_fade_g${i}`;
      s.addShape(S.ROUNDED_RECTANGLE, { x: g[0], y: 1.55, w: 3.3, h: 1.25, rectRadius: 0.12, fill: { color: C.background1, transparency: 100 }, line: { color: C.accent5, width: 1, dashType: "dash" }, objectName: nm });
      T(s, g[1], { x: g[0] + 0.2, y: 1.67, w: 2.9, h: 0.4, fontSize: 15, bold: true, objectName: nm + "t" });
      T(s, g[2], { x: g[0] + 0.2, y: 2.08, w: 2.9, h: 0.62, fontSize: 13, color: C.accent5, objectName: nm + "b" });
    });
    notes(s);
  }

  // ================= 6. BATTERY SHARE =================
  pres.addSection({ title: "زنجیره تأمین باتری" });
  {
    const s = content("چین، کارخانه باتری جهان", "زنجیره تأمین باتری");
    tag(s, 2, "زنجیره باتری");
    T(s, "سهم چین از زنجیره جهانی باتری به درصد (منبع: IEA)", { x: 0.6, y: 1.55, w: 7.3, h: 0.4, fontSize: 14, bold: true, color: C.accent5, align: "center", objectName: "a01_fade_ct06" });
    s.addChart(pres.charts.BAR, [{ name: "سهم چین", labels: ["پالایش لیتیوم", "تولید سلول باتری", "مواد فعال کاتد", "مواد فعال آند"], values: [65, 85, 90, 97] }], {
      x: 0.6, y: 2.0, w: 7.3, h: 4.70, barDir: "bar", ...chartBase,
      chartColors: [H.accent2], dataLabelPosition: "outEnd", dataLabelFormatCode: '0"%"', valAxisHidden: true, valAxisMaxVal: 110, valAxisMinVal: 0,
      valGridLine: { style: "none" }, barGapWidthPct: 55, showLegend: false, catAxisLabelFontSize: 14, objectName: "a01_wipeL_chart",
    });
    const cs = [
      ["۴۸٪", "گران‌تر بودن پک باتری در اروپا نسبت به چین", C.accent1],
      ["۳۱٪", "گران‌تر بودن پک باتری در آمریکا نسبت به چین", C.accent3],
    ];
    cs.forEach((c, i) => {
      const y = 1.65 + i * 1.75, nm = `a0${i + 2}_zoom_cs${i}`;
      card(s, 8.3, y, 4.43, 1.5, nm);
      T(s, c[0], { x: 10.9, y: y + 0.2, w: 1.6, h: 1.1, fontSize: 40, bold: true, color: c[2], align: "center", valign: "middle", objectName: nm + "v" });
      T(s, c[1], { x: 8.55, y: y + 0.2, w: 2.3, h: 1.1, fontSize: 14, valign: "middle", objectName: nm + "l" });
    });
    T(s, "منبع: BloombergNEF، ۲۰۲۴", { x: 8.3, y: 5.12, w: 4.43, h: 0.3, fontSize: 10, color: C.accent5, objectName: "a03_fade_src" });
    card(s, 8.3, 5.5, 4.43, 1.2, "a04_fade_lfp", { line: C.accent2, lineTr: 30 });
    await hex(s, 11.8, 5.72, 0.8, C.accent2, fa.FaFlask, "a04_fade_lfph");
    T(s, [{ text: "شیمی LFP: ", options: { bold: true, color: C.accent2 } }, { text: "بدون کبالت و نیکل؛ ارزان‌تر و ایمن‌تر" }], { x: 8.5, y: 5.6, w: 3.15, h: 1.0, fontSize: 14, valign: "middle", objectName: "a04_fade_lfpt" });
    notes(s);
  }

  // ================= 7. VERTICAL INTEGRATION =================
  {
    const s = content("یکپارچگی عمودی BYD: همه‌چیز در خانه", "زنجیره تأمین باتری");
    tag(s, 2, "زنجیره باتری");
    const chain = [
      ["مواد اولیه و لیتیوم", fa.FaMountain], ["باتری تیغه‌ای (FinDreams)", fa.FaBatteryFull], ["تراشه و نیمه‌هادی", fa.FaMicrochip],
      ["موتور و پلتفرم e‑Platform 3.0", fa.FaGears], ["مونتاژ خودرو", fa.FaIndustry], ["ناوگان کشتی خودروبر", fa.FaShip],
    ];
    const cols = [C.accent5, C.accent2, C.accent4, C.accent3, C.accent6, C.accent1];
    for (let i = 0; i < 6; i++) {
      const cx = 11.9 - i * 2.06, nm = `a${String(i + 1).padStart(2, "0")}_zoom_ch${i}`;
      await hex(s, cx - 0.72, 1.75, 1.44, cols[i], chain[i][1], nm, { icolor: cols[i] === C.accent3 ? H.lt1 : H.lt1 });
      T(s, chain[i][0], { x: cx - 0.98, y: 3.1, w: 1.96, h: 0.8, fontSize: 14, bold: true, align: "center", objectName: nm + "t" });
      if (i < 5) s.addShape(S.CHEVRON, { x: cx - 1.17, y: 2.2, w: 0.26, h: 0.36, flipH: true, fill: { color: C.accent5 }, line: { color: C.accent5, width: 0.5, transparency: 100 }, objectName: nm + "a" });
    }
    const st = [
      ["۷۵٪", "قطعات خودرو که در داخل خود BYD ساخته می‌شود (تقریبی)", C.accent2],
      ["۲۵٪", "مزیت هزینه تقریبی در برابر خودروسازان سنتی", C.accent1],
      ["۳ پیامد", "کنترل قیمت، امنیت تأمین، سرعت تصمیم", C.accent3],
    ];
    st.forEach((t, i) => {
      const x = 0.6 + (2 - i) * 4.16, nm = `a0${7 + i}_zoom_s${i}`;
      card(s, x, 4.3, 3.81, 1.95, nm);
      T(s, t[0], { x: x + 0.2, y: 4.45, w: 3.41, h: 0.8, fontSize: 36, bold: true, color: t[2], align: "center", valign: "middle", objectName: nm + "v" });
      T(s, t[1], { x: x + 0.2, y: 5.3, w: 3.41, h: 0.75, fontSize: 14, align: "center", color: C.accent5, objectName: nm + "l" });
    });
    T(s, "منبع: تحلیل قطعه‌به‌قطعه BYD Seal توسط UBS، ۲۰۲۳", { x: 0.6, y: 6.4, w: 12.13, h: 0.3, fontSize: 10, color: C.accent5, objectName: "a10_fade_src" });
    notes(s);
  }

  // ================= 8. TWO PRICES =================
  pres.addSection({ title: "استراتژی قیمت‌گذاری" });
  {
    const s = content("یک خودرو، دو قیمت", "استراتژی قیمت‌گذاری");
    tag(s, 3, "قیمت‌گذاری");
    T(s, "قیمت پایه تقریبی، به هزار یورو", { x: 0.6, y: 1.55, w: 7.5, h: 0.4, fontSize: 14, bold: true, color: C.accent5, align: "center", objectName: "a01_fade_ct06" });
    s.addChart(pres.charts.BAR, [
      { name: "قیمت در چین", labels: ["Seagull / Dolphin Surf", "Atto 3", "Seal"], values: [9, 15, 23] },
      { name: "قیمت در اروپا", labels: ["Seagull / Dolphin Surf", "Atto 3", "Seal"], values: [23, 38, 45] },
    ], {
      x: 0.6, y: 2.0, w: 7.5, h: 4.70, barDir: "col", ...chartBase,
      chartColors: [H.accent1, H.accent2], dataLabelPosition: "outEnd", valAxisHidden: true, valAxisMinVal: 0, valAxisMaxVal: 52,
      valGridLine: { style: "none" }, barGapWidthPct: 60, showLegend: true, legendPos: "b", legendColor: H.accent5, legendFontSize: 13, objectName: "a01_wipeU_chart",
    });
    card(s, 8.5, 1.65, 4.23, 2.1, "a02_zoom_k");
    T(s, "۲ تا ۳ برابر", { x: 8.7, y: 1.8, w: 3.83, h: 0.8, fontSize: 34, bold: true, color: C.accent3, objectName: "a02_zoom_kv" });
    T(s, "قیمت در اروپا نسبت به داخل چین؛ پس دامپینگ نیست، بلکه قیمت‌گذاری بر اساس رقیب محلی است", { x: 8.7, y: 2.6, w: 3.83, h: 1.05, fontSize: 14, color: C.accent5, objectName: "a02_zoom_kl" });
    const pts = [
      [fa.FaCarSide, "رقبای هم‌رده: ID.3 فولکس‌واگن و Model 3 تسلا حدود ۳۷ تا ۴۰ هزار یورو"],
      [fa.FaSackDollar, "حاشیه سود صادرات بسیار بالاتر از بازار داخلی چین"],
      [fa.FaShieldHalved, "این حاشیه، هزینه حمل، شبکه فروش و تعرفه را جذب می‌کند"],
    ];
    for (let i = 0; i < 3; i++) {
      const y = 4.0 + i * 0.92, nm = `a0${3 + i}_fade_pt${i}`;
      await hex(s, 12.03, y + 0.05, 0.7, C.accent2, pts[i][0], nm + "h");
      T(s, pts[i][1], { x: 8.5, y, w: 3.4, h: 0.8, fontSize: 14, valign: "middle", objectName: nm + "t" });
    }
    notes(s);
  }

  // ================= 9. PRICING TOOLKIT =================
  {
    const s = content("جعبه‌ابزار قیمت‌گذاری BYD", "استراتژی قیمت‌گذاری");
    tag(s, 3, "قیمت‌گذاری");
    const k = [
      ["قیمت‌گذاری نفوذی", "بازارهای نوظهور", "تایلند، برزیل، مکزیک: ورود با پایین‌ترین قیمت کلاس برای گرفتن سریع سهم بازار", fa.FaArrowTrendDown, C.accent1],
      ["قیمت‌گذاری رقابت‌محور", "اروپا", "کمی پایین‌تر از رقیب محلی هم‌رده؛ نه لزوماً ارزان‌ترین", fa.FaScaleBalanced, C.accent2],
      ["ارزش بیشتر، همان قیمت", "همه بازارها", "تجهیزات کامل به‌صورت استاندارد و گارانتی طولانی باتری", fa.FaGift, C.accent3],
      ["سبد پلکانی محصول", "پوشش همه بخش‌ها", "از Seagull ارزان تا Seal و برندهای لوکس Denza و Yangwang", fa.FaLayerGroup, C.accent4],
    ];
    for (let i = 0; i < 4; i++) {
      const x = 0.6 + (3 - i) * 3.11, w = 2.8, nm = `a0${i + 1}_zoom_k${i}`;
      card(s, x, 1.65, w, 3.75, nm);
      await hex(s, x + (w - 1.1) / 2, 1.9, 1.1, k[i][4], k[i][3], nm + "h", { icolor: k[i][4] === C.accent3 ? H.lt1 : H.lt1 });
      T(s, k[i][0], { x: x + 0.2, y: 2.9, w: w - 0.4, h: 0.75, fontSize: 16, valign: "middle", bold: true, align: "center", objectName: nm + "t" });
      T(s, k[i][1], { x: x + 0.2, y: 3.68, w: w - 0.4, h: 0.35, fontSize: 12, color: k[i][4] === C.accent4 ? C.accent2 : k[i][4], bold: true, align: "center", objectName: nm + "s" });
      T(s, k[i][2], { x: x + 0.2, y: 4.08, w: w - 0.4, h: 1.25, fontSize: 14, color: C.accent5, align: "center", objectName: nm + "b" });
    }
    s.addShape(S.ROUNDED_RECTANGLE, { x: 0.6, y: 5.65, w: 12.13, h: 1.05, rectRadius: 0.12, fill: { color: C.accent1, transparency: 82 }, line: { color: C.accent1, width: 1 }, objectName: "a05_wipeL_risk" });
    s.addImage({ data: await icon(fa.FaTriangleExclamation, H.accent1), x: 12.05, y: 5.9, w: 0.55, h: 0.55, objectName: "a05_wipeL_riski" });
    T(s, [{ text: "ریسک: ", options: { bold: true, color: C.accent1 } }, { text: "کاهش‌های ناگهانی قیمت در تایلند (۲۰۲۴) خشم خریداران قبلی را برانگیخت؛ جنگ قیمت سهم بازار می‌خرد اما به ارزش برند و اعتماد آسیب می‌زند." }],
      { x: 0.85, y: 5.7, w: 11.0, h: 0.95, fontSize: 14, valign: "middle", objectName: "a05_wipeL_riskt" });
    notes(s);
  }


  // ================= 11. MARKETING MIX ADAPTATION (NEW) =================
  {
    const s = content("آمیخته بازاریابی: جهانی یا محلی؟", "استراتژی قیمت‌گذاری");
    tag(s, 3, "آمیخته بازاریابی");
    const m = [
      ["محصول", "پلتفرم e‑Platform 3.0 و باتری Blade در همه بازارها", "فرمان راست، تأکید بر هیبرید پلاگین و نام‌گذاری محلی مدل‌ها", fa.FaCarSide, C.accent1],
      ["قیمت", "ارزش بالا در ازای قیمت و تجهیزات کامل استاندارد", "نفوذی در بازارهای نوظهور، رقابت‌محور در اروپا", fa.FaTags, C.accent2],
      ["توزیع", "تکیه بر شرکای محلی و شبکه نمایندگی، نه فروش آنلاین مستقیم", "فروش ناوگانی: همکاری با Sixt در اروپا، اتوبوس و تاکسی برقی", fa.FaRoute, C.accent3],
      ["ترفیع", "اسپانسری ورزشی جهانی (یورو ۲۰۲۴)", "اروپا: «فناوری و کیفیت»؛ بازارهای نوظهور: «ارزش و دسترسی»", fa.FaBullhorn, C.accent4],
    ];
    for (let i = 0; i < 4; i++) {
      const x = 0.6 + (3 - i) * 3.11, w = 2.8, nm = `a0${i + 1}_zoom_m${i}`;
      card(s, x, 1.65, w, 3.95, nm);
      await hex(s, x + (w - 0.95) / 2, 1.82, 0.95, m[i][4], m[i][3], nm + "h");
      T(s, m[i][0], { x: x + 0.2, y: 2.7, w: w - 0.4, h: 0.45, fontSize: 18, bold: true, align: "center", valign: "middle", objectName: nm + "t" });
      T(s, "هسته جهانی", { x: x + 0.2, y: 3.22, w: w - 0.4, h: 0.3, fontSize: 12, bold: true, color: C.accent2, objectName: nm + "s" });
      T(s, m[i][1], { x: x + 0.2, y: 3.52, w: w - 0.4, h: 0.8, fontSize: 12.5, color: C.accent5, objectName: nm + "b" });
      T(s, "لبه محلی", { x: x + 0.2, y: 4.38, w: w - 0.4, h: 0.3, fontSize: 12, bold: true, color: C.accent1, objectName: nm + "l" });
      T(s, m[i][2], { x: x + 0.2, y: 4.68, w: w - 0.4, h: 0.85, fontSize: 12.5, color: C.accent5, objectName: nm + "d" });
    }
    s.addShape(S.ROUNDED_RECTANGLE, { x: 0.6, y: 5.85, w: 12.13, h: 0.85, rectRadius: 0.12, fill: { color: C.accent3, transparency: 85 }, line: { color: C.accent3, width: 1 }, objectName: "a05_wipeL_ins" });
    T(s, [{ text: "رویکرد «گلوکال»: ", options: { bold: true, color: C.accent3 } }, { text: "فناوری و پلتفرم استاندارد برای صرفه‌جویی مقیاس؛ محصول، کانال و پیام محلی برای پذیرش بازار." }],
      { x: 0.85, y: 5.85, w: 11.63, h: 0.85, fontSize: 14, valign: "middle", objectName: "a05_wipeL_inst" });
    notes(s);
  }

  // ================= 10. BYD vs TESLA =================
  pres.addSection({ title: "رقابت" });
  {
    const s = content("BYD در برابر تسلا: جابه‌جایی تاج", "رقابت");
    tag(s, 4, "رقابت");
    T(s, "فروش خودروی تمام‌برقی، به میلیون دستگاه", { x: 0.6, y: 1.55, w: 7.2, h: 0.4, fontSize: 14, bold: true, color: C.accent5, align: "center", objectName: "a01_fade_ct06" });
    s.addChart(pres.charts.BAR, [
      { name: "تسلا", labels: ["۲۰۲۳", "۲۰۲۴", "۲۰۲۵"], values: [1.81, 1.79, 1.64] },
      { name: "BYD", labels: ["۲۰۲۳", "۲۰۲۴", "۲۰۲۵"], values: [1.57, 1.76, 2.25] },
    ], {
      x: 0.6, y: 2.0, w: 7.2, h: 4.70, barDir: "col", ...chartBase,
      chartColors: ["A99BBE", H.accent1], dataLabelPosition: "outEnd", dataLabelFormatCode: "0.00", valAxisHidden: true, valAxisMinVal: 0, valAxisMaxVal: 2.6,
      valGridLine: { style: "none" }, barGapWidthPct: 55, showLegend: true, legendPos: "b", legendColor: H.accent5, legendFontSize: 13, catAxisLabelFontSize: 15, objectName: "a01_wipeU_chart",
    });
    card(s, 8.2, 1.65, 4.53, 1.75, "a02_zoom_big", { line: C.accent1, lineTr: 20 });
    T(s, "بیش از ۶۰۰ هزار", { x: 8.4, y: 1.75, w: 4.13, h: 0.8, fontSize: 32, bold: true, color: C.accent1, objectName: "a02_zoom_bigv" });
    T(s, "اختلاف فروش تمام‌برقی BYD با تسلا در ۲۰۲۵", { x: 8.4, y: 2.6, w: 4.13, h: 0.6, fontSize: 14, color: C.accent5, objectName: "a02_zoom_bigl" });
    const m = [
      ["مدل تسلا: تمایز", "سبد محدود، برند قوی، نرم‌افزار و رانندگی خودکار", C.accent5, fa.FaRocket],
      ["مدل BYD: هزینه + پوشش", "سبد گسترده، هزینه پایین، برقی و هیبرید هم‌زمان", C.accent1, fa.FaLayerGroup],
    ];
    for (let i = 0; i < 2; i++) {
      const y = 3.65 + i * 1.55, nm = `a0${3 + i}_fade_m${i}`;
      card(s, 8.2, y, 4.53, 1.35, nm);
      await hex(s, 11.75, y + 0.27, 0.9, m[i][2], m[i][3], nm + "h");
      T(s, m[i][0], { x: 8.4, y: y + 0.15, w: 3.2, h: 0.42, fontSize: 16, bold: true, objectName: nm + "t" });
      T(s, m[i][1], { x: 8.4, y: y + 0.57, w: 3.2, h: 0.7, fontSize: 13, color: C.accent5, objectName: nm + "b" });
    }
    notes(s);
  }

  // ================= 11. EUROPE MATRIX =================
  {
    const s = content("نقشه رقابت در اروپا", "رقابت");
    tag(s, 4, "رقابت");
    const colX = { crit: 9.23, byd: 6.48, tesla: 3.73, eu: 0.98 }, cw = 2.75, critW = 3.5;
    const heads = [["BYD", colX.byd, C.accent1], ["تسلا", colX.tesla, C.accent5], ["خودروسازان اروپایی", colX.eu, C.accent4]];
    heads.forEach((h, i) => {
      s.addShape(S.ROUNDED_RECTANGLE, { x: h[1] + 0.1, y: 1.6, w: cw - 0.2, h: 0.55, rectRadius: 0.1, fill: { color: h[2] }, line: { color: h[2], width: 0.5, transparency: 100 }, objectName: `a01_fade_hd${i}` });
      T(s, h[0], { x: h[1] + 0.1, y: 1.6, w: cw - 0.2, h: 0.55, fontSize: 15, bold: true, color: C.background1, align: "center", valign: "middle", objectName: `a01_fade_hdt${i}` });
    });
    const rows = [
      ["هزینه تولید پایین", 3, 2, 1], ["تنوع محصول", 3, 1, 3], ["نرم‌افزار و رانندگی خودکار", 2, 3, 1],
      ["شناخت برند در اروپا", 1, 3, 3], ["شبکه فروش و خدمات", 1, 2, 3], ["تولید محلی در اروپا", 1, 3, 3],
    ];
    rows.forEach((r, i) => {
      const y = 2.3 + i * 0.6, nm = `a${String(i + 2).padStart(2, "0")}_fade_r${i}`;
      s.addShape(S.ROUNDED_RECTANGLE, { x: 0.98, y, w: 11.75, h: 0.52, rectRadius: 0.08, fill: { color: C.background1, transparency: i % 2 ? 40 : 0 }, line: { color: C.background1, width: 0.5, transparency: 100 }, objectName: nm });
      T(s, r[0], { x: colX.crit + 0.15, y, w: critW - 0.3, h: 0.52, fontSize: 14, bold: true, valign: "middle", objectName: nm + "t" });
      [[r[1], colX.byd, C.accent1], [r[2], colX.tesla, C.accent5], [r[3], colX.eu, C.accent4]].forEach((cell, j) => {
        for (let d = 0; d < 3; d++) {
          const dx = cell[1] + cw / 2 + (1 - d) * 0.38 - 0.13;
          const on = d < cell[0];
          s.addShape(S.OVAL, { x: dx, y: y + 0.13, w: 0.26, h: 0.26, fill: { color: cell[2], transparency: on ? 0 : 100 }, line: { color: cell[2], width: 1, transparency: on ? 0 : 40 }, objectName: `${nm}d${j}${d}` });
        }
      });
    });
    s.addShape(S.ROUNDED_RECTANGLE, { x: 0.98, y: 6.0, w: 11.75, h: 0.72, rectRadius: 0.12, fill: { color: C.accent3, transparency: 85 }, line: { color: C.accent3, width: 1 }, objectName: "a08_wipeL_ins" });
    T(s, [{ text: "جمع‌بندی: ", options: { bold: true, color: C.accent3 } }, { text: "مزیت BYD در هزینه و تنوع است؛ جنگ اصلی در اروپا جنگ قیمت نیست، جنگ اعتماد و دسترسی است." }],
      { x: 1.2, y: 6.0, w: 11.3, h: 0.72, fontSize: 14, valign: "middle", objectName: "a08_wipeL_inst" });
    notes(s);
  }

  // ================= 12. TARIFF WALL =================
  pres.addSection({ title: "تعرفه‌ها" });
  {
    const s = content("دیوار تعرفه‌ها", "تعرفه‌ها");
    tag(s, 5, "تعرفه‌ها");
    T(s, "تعرفه کل بر خودروی برقی ساخت چین، به درصد", { x: 0.6, y: 1.55, w: 6.2, h: 0.4, fontSize: 14, bold: true, color: C.accent5, align: "center", objectName: "a01_fade_ct06" });
    s.addChart(pres.charts.BAR, [{ name: "تعرفه کل", labels: ["اتحادیه اروپا", "برزیل ۲۰۲۶", "ترکیه", "آمریکا"], values: [27, 35, 50, 100] }], {
      x: 0.6, y: 2.0, w: 6.2, h: 4.70, barDir: "col", ...chartBase,
      chartColors: [H.accent1], dataLabelPosition: "outEnd", dataLabelFormatCode: '0"%"', valAxisHidden: true, valAxisMinVal: 0, valAxisMaxVal: 115,
      valGridLine: { style: "none" }, barGapWidthPct: 45, showLegend: false, objectName: "a01_wipeU_chart1",
    });
    T(s, "تعرفه تکمیلی اتحادیه اروپا از اکتبر ۲۰۲۴", { x: 7.2, y: 1.55, w: 5.53, h: 0.4, fontSize: 14, bold: true, color: C.accent5, align: "center", objectName: "a01_fade_ct72" });
    s.addChart(pres.charts.BAR, [{ name: "تعرفه تکمیلی", labels: ["SAIC", "Geely", "BYD", "Tesla Shanghai"], values: [35.3, 18.8, 17.0, 7.8] }], {
      x: 7.2, y: 2.0, w: 5.53, h: 3.40, barDir: "bar", ...chartBase,
      chartColors: [H.accent2], dataLabelPosition: "outEnd", dataLabelFormatCode: '0.0"%"', valAxisHidden: true, valAxisMinVal: 0, valAxisMaxVal: 44,
      valGridLine: { style: "none" }, barGapWidthPct: 45, showLegend: false, objectName: "a02_wipeL_chart2",
    });
    card(s, 7.2, 5.6, 5.53, 1.1, "a03_zoom_note", { line: C.accent3, lineTr: 20 });
    T(s, [{ text: "+۱۰٪ ", options: { bold: true, color: C.accent3, fontSize: 22 } }, { text: "تعرفه پایه اروپا روی همه این نرخ‌ها اضافه می‌شود؛ BYD در مجموع ۲۷٪" }],
      { x: 7.4, y: 5.6, w: 5.13, h: 1.1, fontSize: 14, valign: "middle", objectName: "a03_zoom_notet" });
    notes(s);
  }

  // ================= 13. BYD RESPONSE =================
  {
    const s = content("پاسخ BYD: دور زدن دیوار تعرفه", "تعرفه‌ها");
    tag(s, 5, "تعرفه‌ها");
    const plants = [["تایلند", "۲۰۲۴", "فعال", C.accent2], ["ازبکستان", "۲۰۲۴", "فعال", C.accent2], ["برزیل", "۲۰۲۵", "فعال", C.accent2], ["مجارستان", "۲۰۲۷", "آزمایشی از ۲۰۲۶", C.accent3], ["ترکیه", "—", "متوقف", C.accent5]];
    T(s, "کارخانه‌های خارج از چین", { x: 0.6, y: 1.5, w: 12.13, h: 0.4, fontSize: 14, bold: true, color: C.accent5, objectName: "a01_fade_ph" });
    s.addShape(S.LINE, { x: 1.2, y: 2.55, w: 10.9, h: 0, line: { color: C.accent5, width: 2, dashType: "dash" }, objectName: "a01_fade_pl" });
    plants.forEach((p, i) => {
      const cx = 11.6 - i * 2.48, nm = `a0${2 + i}_zoom_pl${i}`;
      s.addShape(S.ROUNDED_RECTANGLE, { x: cx - 1.05, y: 2.0, w: 2.1, h: 1.1, rectRadius: 0.14, fill: { color: C.background1 }, line: { color: p[3], width: 1.5 }, objectName: nm });
      T(s, p[0], { x: cx - 1.0, y: 2.08, w: 2.0, h: 0.42, fontSize: 16, bold: true, align: "center", objectName: nm + "t" });
      T(s, p[1] === "—" ? p[2] : `${p[1]}  ·  ${p[2]}`, { x: cx - 1.0, y: 2.52, w: 2.0, h: 0.45, fontSize: 12, color: p[3], align: "center", objectName: nm + "s" });
    });
    const r = [
      ["تولید محلی (سرمایه‌گذاری مستقیم)", "مجارستان: ظرفیت ۳۰۰ هزار دستگاه؛ برچسب «ساخت اتحادیه اروپا»", fa.FaIndustry, C.accent2],
      ["تغییر ترکیب محصول", "تمرکز بر هیبرید پلاگین (DM‑i) که مشمول تعرفه ضدیارانه اروپا نیست", fa.FaShuffle, C.accent3],
      ["تعهد حداقل قیمت", "راهنمای ژانویه ۲۰۲۶ کمیسیون: حداقل قیمت به‌جای تعرفه", fa.FaHandshake, C.accent4],
      ["جذب تعرفه در حاشیه سود", "شکاف قیمت چین و اروپا اجازه جذب تعرفه بدون گران‌شدن را می‌دهد", fa.FaPercent, C.accent1],
    ];
    for (let i = 0; i < 4; i++) {
      const rr = Math.floor(i / 2), c = i % 2;
      const x = 0.6 + (1 - c) * 6.24, y = 3.45 + rr * 1.65, w = 5.89, nm = `a0${7 + i}_fade_r${i}`;
      await hex(s, x + w - 1.0, y + 0.12, 1.0, r[i][3], r[i][2], nm + "h", { icolor: r[i][3] === C.accent3 ? H.lt1 : H.lt1 });
      T(s, r[i][0], { x, y: y + 0.05, w: w - 1.25, h: 0.45, fontSize: 17, bold: true, objectName: nm + "t" });
      T(s, r[i][1], { x, y: y + 0.52, w: w - 1.25, h: 0.85, fontSize: 14, color: C.accent5, objectName: nm + "b" });
    }
    notes(s);
  }

  // ================= 14. COUNTRY OF ORIGIN =================
  pres.addSection({ title: "کشور مبدأ" });
  {
    const s = content("«ساخت چین»: دارایی یا بدهی؟", "کشور مبدأ");
    tag(s, 6, "کشور مبدأ");
    const cols = [
      [7.53, "تداعی‌های منفی سنتی", ["تردید درباره کیفیت و دوام", "تصویر «ارزان و کپی»", "نگرانی امنیت داده و ارتباط با دولت", "ابهام در ارزش فروش مجدد"], C.accent1, fa.FaThumbsDown, "a01"],
      [0.6, "تداعی‌های مثبت جدید", ["رهبری فناوری باتری و خودروی برقی", "ارزش بالا در ازای قیمت", "نوآوری و به‌روزرسانی سریع", "بزرگ‌ترین تولیدکننده خودروی برقی جهان"], C.accent2, fa.FaThumbsUp, "a03"],
    ];
    for (const c of cols) {
      const nm = `${c[5]}_zoom_col${c[0]}`.replace(".", "");
      s.addShape(S.ROUNDED_RECTANGLE, { x: c[0], y: 1.65, w: 5.2, h: 3.95, rectRadius: 0.14, fill: { color: c[3], transparency: 86 }, line: { color: c[3], width: 1.25 }, objectName: nm });
      s.addImage({ data: await icon(c[4], c[3] === C.accent1 ? H.accent1 : H.accent2), x: c[0] + 4.35, y: 1.88, w: 0.5, h: 0.5, objectName: nm + "i" });
      T(s, c[1], { x: c[0] + 0.3, y: 1.85, w: 3.9, h: 0.55, fontSize: 19, bold: true, color: c[3], valign: "middle", objectName: nm + "t" });
      c[2].forEach((t, j) => {
        const yy = 2.65 + j * 0.72;
        s.addShape(S.OVAL, { x: c[0] + 4.63, y: yy + 0.13, w: 0.24, h: 0.24, fill: { color: c[3] }, line: { color: c[3], width: 0.5, transparency: 100 }, objectName: nm + "m" + j });
        T(s, t, { x: c[0] + 0.3, y: yy, w: 4.17, h: 0.5, fontSize: 16, valign: "middle", objectName: nm + "b" + j });
      });
    }
    await hex(s, 6.0, 2.95, 1.33, C.accent3, fa.FaScaleUnbalancedFlip, "a02_zoom_scale", { icolor: H.lt1 });
    s.addShape(S.ROUNDED_RECTANGLE, { x: 0.6, y: 5.85, w: 12.13, h: 0.85, rectRadius: 0.12, fill: { color: C.background1 }, line: { color: C.accent3, width: 1 }, objectName: "a04_wipeL_ins" });
    T(s, [{ text: "درس تاریخ: ", options: { bold: true, color: C.accent3 } }, { text: "«ساخت ژاپن» در دهه ۱۹۶۰ هم یعنی ارزان و بی‌کیفیت؛ تویوتا و هوندا آن را به نشان کیفیت تبدیل کردند." }],
      { x: 0.85, y: 5.85, w: 11.63, h: 0.85, fontSize: 14, valign: "middle", objectName: "a04_wipeL_inst" });
    notes(s);
  }

  // ================= 15. BRAND TACTICS =================
  {
    const s = content("مدیریت تصویر برند: تاکتیک‌های BYD", "کشور مبدأ");
    tag(s, 6, "کشور مبدأ");
    const t = [
      ["اسپانسری ورزشی جهانی", "حامی رسمی جام ملت‌های اروپا (یورو ۲۰۲۴)", fa.FaFutbol, C.accent1],
      ["طراحی اروپایی", "ولفگانگ اگر، طراح سابق آئودی، مدیر طراحی BYD", fa.FaPenRuler, C.accent2],
      ["اعتبار ایمنی مستقل", "پنج ستاره Euro NCAP برای مدل‌های اصلی", fa.FaShieldHalved, C.accent3],
      ["شرکای توزیع محلی", "همکاری با بنگاه‌های فروش معتبر در هر کشور", fa.FaStore, C.accent4],
      ["محلی‌سازی هویت", "«ساخت مجارستان» به‌جای «ساخت چین»", fa.FaLocationDot, C.accent6],
      ["معماری چندبرندی", "Denza و Yangwang برای بخش لوکس، جدا از برند اصلی", fa.FaCrown, C.accent2],
    ];
    for (let i = 0; i < 6; i++) {
      const r = Math.floor(i / 2), c = i % 2;
      const x = 0.6 + (1 - c) * 6.24, y = 1.65 + r * 1.7, w = 5.89, h = 1.5, nm = `a0${i + 1}_zoom_b${i}`;
      card(s, x, y, w, h, nm);
      await hex(s, x + w - 1.25, y + 0.29, 1.05, t[i][3], t[i][2], nm + "h", { icolor: t[i][3] === C.accent3 ? H.lt1 : H.lt1 });
      T(s, t[i][0], { x: x + 0.3, y: y + 0.22, w: w - 1.8, h: 0.45, fontSize: 18, bold: true, objectName: nm + "t" });
      T(s, t[i][1], { x: x + 0.3, y: y + 0.72, w: w - 1.8, h: 0.6, fontSize: 14, color: C.accent5, objectName: nm + "b" });
    }
    notes(s);
  }

  // ================= 16. LESSONS =================
  pres.addSection({ title: "جمع‌بندی" });

  // ================= 18. SWOT (NEW) =================
  {
    const s = content("تحلیل SWOT: BYD در مسیر جهانی‌شدن", "جمع‌بندی");
    const q = [
      [6.84, 1.6, "S", "نقاط قوت", ["یکپارچگی عمودی و مزیت هزینه حدود ۲۵٪", "فناوری باتری Blade و شیمی LFP", "سبد گسترده برقی و هیبرید پلاگین"], C.accent2],
      [0.6, 1.6, "W", "نقاط ضعف", ["شناخت برند و خدمات پس از فروش ضعیف خارج از چین", "ارزش فروش مجدد نامطمئن", "وابستگی به بازار داخلی درگیر جنگ قیمت"], C.accent6],
      [6.84, 4.2, "O", "فرصت‌ها", ["بازارهای نوظهور: آسه‌آن، آمریکای لاتین، خاورمیانه", "تقاضای جهانی برای خودروی برقی ارزان", "تولید محلی و برچسب «ساخت اروپا»"], C.accent4],
      [0.6, 4.2, "T", "تهدیدها", ["تعرفه‌ها و موج حمایت‌گرایی", "ریسک ژئوپلیتیک و نگرانی امنیت داده", "رقبای چینی (Geely، Chery، MG) و واکنش غربی‌ها"], C.accent1],
    ];
    q.forEach((c, i) => {
      const [x, y, L, h, items, col] = c, w = 5.89, nm = `a0${i + 1}_zoom_q${i}`;
      card(s, x, y, w, 2.45, nm, { line: col, lineTr: 45 });
      s.addShape(S.OVAL, { x: x + w - 1.0, y: y + 0.2, w: 0.75, h: 0.75, fill: { color: col }, line: { color: C.background1, width: 2 }, shadow: { type: "outer", color: "420D4B", blur: 10, offset: 3, angle: 90, opacity: 0.25 }, objectName: nm + "h" });
      T(s, L, { x: x + w - 1.0, y: y + 0.2, w: 0.75, h: 0.75, fontSize: 26, bold: true, color: C.background1, align: "center", valign: "middle", rtlMode: false, lang: "en-US", objectName: nm + "v" });
      T(s, h, { x: x + 0.3, y: y + 0.32, w: w - 1.5, h: 0.5, fontSize: 20, bold: true, color: col, valign: "middle", objectName: nm + "t" });
      items.forEach((t, j) => {
        const yy = y + 1.08 + j * 0.44;
        s.addShape(S.OVAL, { x: x + w - 0.52, y: yy + 0.12, w: 0.18, h: 0.18, fill: { color: col }, line: { color: col, width: 0.5, transparency: 100 }, objectName: nm + "m" + j });
        T(s, t, { x: x + 0.3, y: yy, w: w - 0.95, h: 0.42, fontSize: 14, valign: "middle", objectName: nm + "b" + j });
      });
    });
    notes(s);
  }
  {
    const s = content("درس‌هایی برای بازاریابی بین‌الملل", "جمع‌بندی");
    const L = [
      "مزیت هزینه پایدار از زنجیره تأمین و یکپارچگی عمودی می‌آید، نه فقط از نیروی کار ارزان",
      "قیمت‌گذاری بازار به بازار: نفوذی در بازارهای نوظهور، رقابت‌محور در اروپا",
      "تعرفه را با تولید محلی و انعطاف در ترکیب محصول خنثی کن",
      "اثر منفی کشور مبدأ قابل مدیریت است: کیفیت اثبات‌شده، اسپانسری، محلی‌سازی",
      "سرعت ورود + سبد گسترده = تصاحب سهم بازار پیش از واکنش رقبا",
    ];
    const cl = [C.accent1, C.accent2, C.accent3, C.accent4, C.accent6];
    for (let i = 0; i < 5; i++) {
      const y = 1.6 + i * 1.02, nm = `a0${i + 1}_wipeL_l${i}`;
      card(s, 4.75, y, 7.98, 0.86, nm);
      s.addShape(S.OVAL, { x: 11.9, y: y + 0.1, w: 0.66, h: 0.66, fill: { color: cl[i] }, line: { color: cl[i], width: 0.5, transparency: 100 }, objectName: nm + "h" });
      T(s, P(i + 1), { x: 11.9, y: y + 0.1, w: 0.66, h: 0.66, fontSize: 20, bold: true, align: "center", valign: "middle", color: C.background1, objectName: nm + "n" });
      T(s, L[i], { x: 4.95, y, w: 6.75, h: 0.86, fontSize: 15, valign: "middle", objectName: nm + "t" });
    }
    s.addShape(S.ROUNDED_RECTANGLE, { x: 0.6, y: 1.6, w: 3.85, h: 4.94, rectRadius: 0.16, fill: { color: C.accent1, transparency: 80 }, line: { color: C.accent1, width: 1.25 }, objectName: "a06_zoom_q" });
    await hex(s, 1.92, 1.95, 1.2, C.accent1, fa.FaComments, "a06_zoom_qh");
    T(s, "سؤال برای بحث", { x: 0.8, y: 3.2, w: 3.45, h: 0.5, fontSize: 18, bold: true, color: C.accent1, align: "center", objectName: "a06_zoom_qt" });
    T(s, "آیا اروپا می‌تواند با تعرفه صنعت خودروی خود را نجات دهد، یا باید از رقیب چینی در هزینه و سرعت یاد بگیرد؟",
      { x: 0.85, y: 3.8, w: 3.35, h: 2.5, fontSize: 16, align: "center", lineSpacingMultiple: 1.2, objectName: "a06_zoom_qb" });
    notes(s);
  }

  // ================= 17. Q&A =================
  {
    const s = pres.addSlide({ masterName: "Closing", sectionTitle: "جمع‌بندی" });
    await hex(s, 5.92, 0.95, 1.5, C.accent1, fa.FaQuestion, "a01_zoom_qh");
    T(s, "پرسش و پاسخ", { x: 1.5, y: 2.45, w: 10.33, h: 1.1, fontSize: 48, bold: true, align: "center", valign: "middle", objectName: "a02_fade_t" });
    T(s, "سپاس از توجه شما", { x: 1.5, y: 3.55, w: 10.33, h: 0.6, fontSize: 24, color: C.accent2, align: "center", objectName: "a03_fade_s" });
    s.addShape(S.ROUNDED_RECTANGLE, { x: 1.5, y: 4.75, w: 10.33, h: 1.9, rectRadius: 0.14, fill: { color: C.background1, transparency: 20 }, line: { color: C.accent5, width: 0.75, transparency: 40 }, objectName: "a04_fade_src" });
    T(s, [
      { text: "منابع", options: { bold: true, color: C.accent3, fontSize: 14, breakLine: true } },
      { text: "IEA — Global EV Outlook  ·  BloombergNEF — Battery Price Survey  ·  گزارش‌های رسمی فروش BYD و Tesla", options: { breakLine: true } },
      { text: "European Commission, DG Trade — تعرفه‌های ضدیارانه و راهنمای تعهد قیمت ۲۰۲۶  ·  CSIS (۲۰۲۴)  ·  UBS Evidence Lab (۲۰۲۳)", options: { breakLine: true } },
      { text: "Johanson & Vahlne (۱۹۷۷) — مدل اوپسالا  ·  Dunning — پارادایم OLI", options: { breakLine: true } },
      { text: "CnEVPost  ·  Electrek  ·  Just Auto — داده‌های فروش و کارخانه‌ها (۲۰۲۵–۲۰۲۶)" },
    ], { x: 1.8, y: 4.88, w: 9.73, h: 1.65, fontSize: 12, color: C.accent5, align: "center", lineSpacingMultiple: 1.3, objectName: "a04_fade_srct" });
    notes(s);
  }

  await pres.writeFile({ fileName: "BYD_International_Strategy.pptx" });
  await applyTheme("BYD_International_Strategy.pptx", THEME);
  console.log("done");
})().catch((e) => { console.error(e); process.exit(1); });
