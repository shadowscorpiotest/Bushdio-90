// Generates BYD_Web_Presentation.html: a single self-contained, animated HTML deck (frontend-slides architecture).
// Run: NODE_PATH=<dir with react, react-dom, react-icons> node build_web.js
const fs = require("fs");
const path = require("path");
const React = require("react");
const RDS = require("react-dom/server");
const fa = require("react-icons/fa6");
const NOTES = require("../notes.js");

const ico = (C) => RDS.renderToStaticMarkup(React.createElement(C, { size: "1em", color: "currentColor" }));
const P = (s) => String(s).replace(/[0-9]/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[d]).replace(/\./g, "٫");
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");

/* reveal helper: effect + delay */
let d = 0;
const rv = (fx, delay) => `rv fx-${fx}" style="--d:${delay}s`;
const orb = (color, I, size, fx = "pop", delay = 0.2, extra = "") =>
  `<div class="orb ${color} ${rv(fx, delay)};--s:${size}px${extra}">${I ? `<i class="oi">${ico(I)}</i>` : ""}</div>`;

const CHAPTER = ["", "", "", "", "۱|مزیت رقابتی", "۱|مزیت رقابتی", "۲|زنجیره باتری", "۲|زنجیره باتری", "۳|قیمت‌گذاری", "۳|قیمت‌گذاری", "۳|آمیخته بازاریابی", "۴|رقابت", "۴|رقابت", "۵|تعرفه‌ها", "۵|تعرفه‌ها", "۶|کشور مبدأ", "۶|کشور مبدأ", "", "", ""];
// entrance transition per slide (section openers get the dramatic ones)
const TRANS = ["zoom", "slide", "slide", "slide", "flip", "slide", "cube", "slide", "zoom", "slide", "slide", "flip", "slide", "cube", "slide", "flip", "slide", "zoom", "slide", "zoom"];
// aurora blob positions per slide: [x1,y1,x2,y2,x3,y3] in px; morphs between slides
const AUR = [
  [380, 520, 760, 160, 1720, 960], [1700, 900, 200, 980, 1500, 120], [240, 900, 1650, 960, 900, 80], [1780, 120, 120, 960, 1000, 1040],
  [200, 160, 1760, 960, 960, 1060], [1760, 980, 160, 820, 1300, 60], [140, 980, 1780, 700, 700, 60], [1800, 160, 300, 1000, 1100, 1050],
  [120, 140, 1800, 980, 900, 1060], [1780, 940, 180, 160, 1100, 1060], [200, 1000, 1780, 140, 960, 60], [1760, 160, 180, 1000, 1000, 1060],
  [160, 200, 1780, 1000, 900, 1060], [1800, 960, 140, 160, 1000, 40], [180, 1000, 1760, 200, 900, 1060], [1700, 1000, 200, 120, 1000, 1060],
  [960, 420, 420, 860, 1500, 280],
];
// three slides added later: positions inserted at their slide indexes
AUR.splice(3, 0, [1600, 1000, 300, 200, 1100, 1060]);
AUR.splice(10, 0, [300, 960, 1700, 200, 900, 40]);
AUR.splice(17, 0, [1720, 200, 200, 900, 1000, 1060]);

const S = [];
const add = (html) => S.push(html);
const title = (t, delay = 0.05) => `<h2 class="stitle ${rv("flyr", delay)}">${t}</h2>`;

/* ================= 1. TITLE ================= */
add(`
<div class="title-wrap">
  <div class="hero-orbs">
    <div class="ring r1 ${rv("fade", 0)}"></div><div class="ring r2 ${rv("fade", 0.1)}"></div>
    ${orb("magenta", null, 330, "pop", 0.15, ";right:150px;top:150px")}
    <div class="byd ${rv("pop", 0.3)}">BYD</div>
    ${orb("peri", fa.FaBatteryFull, 170, "pop", 0.55, ";right:60px;top:440px")}
    ${orb("plum", fa.FaCarSide, 140, "pop", 0.7, ";right:470px;top:520px")}
    ${orb("blue", fa.FaEarthAsia, 125, "pop", 0.85, ";right:300px;top:640px")}
    ${orb("slate", fa.FaShip, 95, "pop", 1.0, ";right:520px;top:110px")}
  </div>
  <div class="title-text">
    <div class="kicker ${rv("float", 0.4)}">درس بازاریابی بین‌الملل</div>
    <h1 class="${rv("flyr", 0.55)}">چگونه شرکت‌های چینی<br>بازارهای جهانی را تصاحب می‌کنند؟</h1>
    <p class="sub ${rv("float", 0.85)}">بررسی استراتژی بین‌المللی <b>BYD</b></p>
    <div class="meta ${rv("float", 1.05)}">
      <span><em>ارائه‌دهنده:</em> [نام و نام خانوادگی]</span>
      <span><em>استاد:</em> [نام استاد]</span>
      <span><em>[نام دانشگاه]</em> · آذر ۱۴۰۵</span>
    </div>
  </div>
</div>`);

/* ================= 2. AGENDA ================= */
{
  const items = [
    ["مزیت رقابتی چین در تولید خودروی برقی", fa.FaFlag, "magenta"], ["زنجیره تأمین باتری و کاهش هزینه تولید", fa.FaBatteryThreeQuarters, "peri"],
    ["استراتژی قیمت‌گذاری در بازارهای خارجی", fa.FaTags, "plum"], ["رقابت BYD با تسلا و خودروسازان اروپایی", fa.FaFlagCheckered, "blue"],
    ["تعرفه‌های گمرکی و محدودیت‌های تجاری اروپا", fa.FaScaleBalanced, "pink"], ["تأثیر کشور مبدأ بر تصویر برند", fa.FaGem, "peri"],
  ];
  add(`${title("نقشه راه ارائه")}
  <div class="grid3 agenda">${items.map((it, i) => `
    <div class="card ${rv("rise", 0.25 + i * 0.12)}">
      ${orb(it[2], it[1], 92, "spin", 0.45 + i * 0.12)}
      <div class="num ${rv("pop", 0.5 + i * 0.12)}">${P(i + 1)}</div>
      <h3 class="${rv("float", 0.55 + i * 0.12)}">${it[0]}</h3>
    </div>`).join("")}</div>`);
}

/* ================= 3. AT A GLANCE ================= */
{
  const st = [["4.6", "میلیون", "خودرو فروش کل در سال ۲۰۲۵", "c-magenta"], ["2.25", "میلیون", "خودروی تمام‌برقی، رتبه ۱ جهان", "c-peri"], ["1.69", "میلیون", "فروش خارجی در ۱۱ ماه نخست ۲۰۲۶", "c-plum"]];
  const tl = [["۱۹۹۵", "تأسیس در شنژن؛ سازنده باتری موبایل"], ["۲۰۰۳", "ورود به خودروسازی"], ["۲۰۰۸", "سرمایه‌گذاری وارن بافت"], ["۲۰۲۰", "معرفی باتری تیغه‌ای Blade"], ["۲۰۲۲", "توقف کامل تولید خودروی بنزینی"], ["۲۰۲۵", "پیشی گرفتن از تسلا در خودروی تمام‌برقی"]];
  add(`${title("BYD در یک نگاه: از باتری‌ساز تا رهبر جهانی")}
  <div class="grid3 stats">${st.map((s, i) => `
    <div class="card stat ${rv("rise", 0.2 + i * 0.15)}">
      <div class="big ${s[3]} ${rv("zoom", 0.4 + i * 0.15)} pulse" style="--pd:${1.3 + i * 0.15}s"><span class="count" data-to="${s[0]}" data-dec="${s[0].split(".")[1].length}">۰</span> ${s[1]}</div>
      <p class="${rv("float", 0.55 + i * 0.15)}">${s[2]}</p>
    </div>`).join("")}</div>
  <div class="timeline">
    <div class="tl-line ${rv("wipe", 0.7)}"></div>
    ${tl.map((t, i) => `<div class="tl-item">
      <div class="tl-year ${i === 5 ? "c-magenta" : ""} ${rv("float", 0.9 + i * 0.13)}">${t[0]}</div>
      <div class="tl-dot ${i === 5 ? "hot" : ""} ${rv("pop", 0.95 + i * 0.13)}"></div>
      <div class="tl-desc ${rv("float", 1.0 + i * 0.13)}">${t[1]}</div></div>`).join("")}
  </div>`);
}


/* ================= 4. ENTRY MODES (new) ================= */
{
  const st = [["صادرات اولیه", "اتوبوس برقی و باتری؛ نخستین حضور در بازارهای غربی", fa.FaBoxOpen, "slate"],
    ["شریک توزیع محلی", "واردکنندگان محلی: نروژ ۲۰۲۱، استرالیا و تایلند ۲۰۲۲", fa.FaHandshake, "peri"],
    ["شبکه فروش و برند", "شعبه‌های ملی BYD و گسترش سریع نمایندگی‌ها", fa.FaStore, "plum"],
    ["تولید محلی (FDI)", "سرمایه‌گذاری مستقیم: تایلند، ازبکستان، برزیل، مجارستان", fa.FaIndustry, "magenta"]];
  add(`${title("مسیر جهانی‌شدن BYD: شیوه‌های ورود")}
  <div class="steps">${st.map((x, i) => `
    <div class="card step ${x[3]} ${rv("rise", 0.2 + i * 0.16)};--h:${210 + i * 45}px">${orb(x[3], x[2], 78, "pop", 0.35 + i * 0.16)}
      <div><h4 class="c-${x[3]}">${x[0]}</h4><p>${x[1]}</p></div></div>`).join("")}</div>
  <div class="commit ${rv("wipe", 0.9)}"><span>افزایش تعهد منابع، کنترل و ریسک</span></div>
  <div class="grid2 theory">
    <div class="card row ${rv("rise", 1.1)}">${orb("peri", fa.FaStairs, 96, "spin", 1.25)}<div><h4 class="c-peri">مدل اوپسالا (Johanson &amp; Vahlne)</h4>
      <p>ورود تدریجی: از تعهد کم به زیاد و از بازارهای آشنا به دورتر، همراه با یادگیری از بازار</p><p><b>BYD:</b> اتوبوس و باتری ← واردکننده محلی ← شعبه ← کارخانه</p></div></div>
    <div class="card row ${rv("rise", 1.3)}">${orb("magenta", fa.FaCubes, 96, "spin", 1.45)}<div><h4 class="c-magenta">پارادایم OLI دانینگ</h4>
      <p><b>مالکیت:</b> فناوری باتری و مزیت هزینه</p><p><b>مکان:</b> مجارستان برای دسترسی بدون تعرفه به اروپا</p><p><b>درونی‌سازی:</b> کارخانه و کشتی خودی به‌جای واگذاری لیسانس</p></div></div>
  </div>`);
}

/* ================= 4. FOUR PILLARS ================= */
{
  const p = [
    ["بزرگ‌ترین بازار داخلی جهان", "حدود نیمی از خودروهای نو در چین برقی یا هیبرید پلاگین هستند؛ مقیاس اقتصادی پیش از ورود به بازار جهانی", fa.FaUsers, "magenta"],
    ["حمایت هدفمند دولت", "یارانه خرید، معافیت مالیاتی، اعتبار ارزان؛ برآورد CSIS: بیش از ۲۳۰ میلیارد دلار (۲۰۰۹ تا ۲۰۲۳)", fa.FaLandmark, "plum"],
    ["زنجیره تأمین یکپارچه", "از معدن و پالایش تا سلول باتری و تراشه، همه در یک اکوسیستم صنعتی نزدیک به هم", fa.FaLink, "peri"],
    ["سرعت و رقابت بی‌رحمانه", "توسعه مدل جدید در ۱۸ تا ۲۴ ماه (در برابر ۴ تا ۵ سال)؛ بیش از ۱۰۰ برند رقیب در بازار داخلی", fa.FaBolt, "blue"],
  ];
  add(`${title("چرا چین؟ چهار ستون مزیت رقابتی")}
  <div class="grid2 pillars">${p.map((x, i) => `
    <div class="card row ${rv("rise", 0.2 + i * 0.15)}">
      ${orb(x[3], x[2], 120, "spin", 0.4 + i * 0.15)}
      <div><h3 class="${rv("flyr", 0.45 + i * 0.15)}">${x[0]}</h3><p class="${rv("float", 0.6 + i * 0.15)}">${x[1]}</p></div>
    </div>`).join("")}</div>`);
}

/* ================= 5. PORTER ================= */
add(`${title("الماس پورتر: مزیت رقابتی ملی چین")}
<div class="porter">
  <svg class="porter-lines ${rv("fade", 0.4)}" viewBox="0 0 1760 800"><path d="M880 205 V300 M880 500 V600 M560 400 H720 M1040 400 H1200"/></svg>
  <div class="diamond ${rv("spin", 0.15)}"><span>مزیت رقابتی<br>ملی چین</span></div>
  <div class="pnode top ${rv("rise", 0.5)}"><h4 class="c-peri">شرایط عوامل تولید</h4><p>نیروی کار مهندسی فراوان و ارزان، مواد اولیه فرآوری‌شده</p></div>
  <div class="pnode right ${rv("flyr", 0.65)}"><h4 class="c-plum">شرایط تقاضا</h4><p>بازار عظیم شهری و مصرف‌کننده فناوری‌دوست و سخت‌گیر</p></div>
  <div class="pnode bottom ${rv("rise", 0.8)}"><h4 class="c-magenta">صنایع مرتبط و پشتیبان</h4><p>خوشه‌های باتری، الکترونیک و تراشه در کنار هم</p></div>
  <div class="pnode left ${rv("flyl", 0.95)}"><h4 class="c-peri">استراتژی، ساختار و رقابت</h4><p>جنگ قیمت داخلی؛ فقط کارآمدترین‌ها باقی می‌مانند</p></div>
  <div class="pside gov ${rv("float", 1.15)}"><h4>دولت: کاتالیزور</h4><p>یارانه، سیاست صنعتی بلندمدت، استانداردها</p></div>
  <div class="pside luck ${rv("float", 1.3)}"><h4>شانس / فرصت</h4><p>گذار جهانی به خودروی برقی و اهداف اقلیمی</p></div>
</div>`);

/* ---------- chart helpers ---------- */
const hbars = (rows, max, delay, color = "peri") => `<div class="hbars">${rows.map((r, i) => `
  <div class="hb-row"><span class="hb-lab ${rv("float", delay + i * 0.12)}">${r[0]}</span>
    <div class="hb-track"><div class="hb-fill ${color} grow" style="--v:${(r[1] / max) * 100}%;--d:${delay + 0.1 + i * 0.12}s"><b class="${rv("fade", delay + 0.7 + i * 0.12)}">${r[2] ?? P(r[1]) + "٪"}</b></div></div></div>`).join("")}</div>`;
const cols = (groups, series, max, delay, height = 560) => `
<div class="cols" style="--h:${height}px">${groups.map((g, gi) => `
  <div class="cg"><div class="cg-bars">${g.v.map((v, si) => `
    <div class="cbar ${series[si].c} growy" style="--v:${(v / max) * 100}%;--d:${delay + gi * 0.18 + si * 0.09}s"><b class="${rv("fade", delay + 0.75 + gi * 0.18 + si * 0.09)}">${series[si].f ? series[si].f(v) : P(v)}</b></div>`).join("")}</div>
  <div class="cg-lab ${rv("float", delay + gi * 0.18)}">${g.l}</div></div>`).join("")}</div>
${series.length > 1 ? `<div class="legend ${rv("float", delay + 0.9)}">${series.map((s) => `<span><i class="${s.c}"></i>${s.n}</span>`).join("")}</div>` : ""}`;

/* ================= 6. BATTERY ================= */
add(`${title("چین، کارخانه باتری جهان")}
<div class="split">
  <div class="panel chartpanel ${rv("rise", 0.15)}">
    <div class="ctitle ${rv("float", 0.25)}">سهم چین از زنجیره جهانی باتری به درصد (منبع: IEA)</div>
    ${hbars([["مواد فعال آند", 97], ["مواد فعال کاتد", 90], ["تولید سلول باتری", 85], ["پالایش لیتیوم", 65]], 100, 0.4)}
  </div>
  <div class="side">
    <div class="card kpi ${rv("rise", 0.5)}"><div class="big c-magenta ${rv("zoom", 0.65)} pulse" style="--pd:1.5s">${P(48)}٪</div><p>گران‌تر بودن پک باتری در اروپا نسبت به چین</p></div>
    <div class="card kpi ${rv("rise", 0.7)}"><div class="big c-plum ${rv("zoom", 0.85)} pulse" style="--pd:1.7s">${P(31)}٪</div><p>گران‌تر بودن پک باتری در آمریکا نسبت به چین</p></div>
    <div class="src ${rv("fade", 0.9)}">منبع: BloombergNEF، ۲۰۲۴</div>
    <div class="card row lfp ${rv("rise", 1.0)}">${orb("peri", fa.FaFlask, 84, "spin", 1.15)}<p><b class="c-peri">شیمی LFP:</b> بدون کبالت و نیکل؛ ارزان‌تر و ایمن‌تر</p></div>
  </div>
</div>`);

/* ================= 7. VERTICAL INTEGRATION ================= */
{
  const ch = [["مواد اولیه و لیتیوم", fa.FaMountain, "slate"], ["باتری تیغه‌ای (FinDreams)", fa.FaBatteryFull, "peri"], ["تراشه و نیمه‌هادی", fa.FaMicrochip, "blue"], ["موتور و پلتفرم e‑Platform 3.0", fa.FaGears, "plum"], ["مونتاژ خودرو", fa.FaIndustry, "pink"], ["ناوگان کشتی خودروبر", fa.FaShip, "magenta"]];
  const st = [["75", "٪", "قطعات خودرو که در داخل خود BYD ساخته می‌شود (تقریبی)", "c-peri"], ["25", "٪", "مزیت هزینه تقریبی در برابر خودروسازان سنتی", "c-magenta"], ["3", " پیامد", "کنترل قیمت، امنیت تأمین، سرعت تصمیم", "c-plum"]];
  add(`${title("یکپارچگی عمودی BYD: همه‌چیز در خانه")}
  <div class="chain">${ch.map((c, i) => `
    <div class="chain-item">${orb(c[2], c[1], 150, "pop", 0.2 + i * 0.16)}<div class="chain-lab ${rv("float", 0.35 + i * 0.16)}">${c[0]}</div></div>
    ${i < 5 ? `<div class="chev ${rv("flyr", 0.3 + i * 0.16)}">${ico(fa.FaChevronLeft)}</div>` : ""}`).join("")}</div>
  <div class="grid3 stats s7">${st.map((s, i) => `
    <div class="card stat ${rv("rise", 1.2 + i * 0.15)}"><div class="big ${s[3]} ${rv("zoom", 1.35 + i * 0.15)}"><span class="count" data-to="${s[0]}" data-dec="0">۰</span>${s[1]}</div><p>${s[2]}</p></div>`).join("")}</div>
  <div class="src ${rv("fade", 1.7)}">منبع: تحلیل قطعه‌به‌قطعه BYD Seal توسط UBS، ۲۰۲۳</div>`);
}

/* ================= 8. TWO PRICES ================= */
add(`${title("یک خودرو، دو قیمت")}
<div class="split">
  <div class="panel chartpanel ${rv("rise", 0.15)}">
    <div class="ctitle ${rv("float", 0.25)}">قیمت پایه تقریبی، به هزار یورو</div>
    ${cols([{ l: "Seagull / Dolphin Surf", v: [9, 23] }, { l: "Atto 3", v: [15, 38] }, { l: "Seal", v: [23, 45] }], [{ n: "قیمت در چین", c: "magenta" }, { n: "قیمت در اروپا", c: "peri" }], 50, 0.35, 520)}
  </div>
  <div class="side">
    <div class="card kpi ${rv("rise", 0.5)}"><div class="big c-plum ${rv("zoom", 0.65)} pulse" style="--pd:1.6s">۲ تا ۳ برابر</div><p>قیمت در اروپا نسبت به داخل چین؛ دامپینگ نیست، قیمت‌گذاری بر اساس رقیب محلی است</p></div>
    ${[[fa.FaCarSide, "رقبای هم‌رده: ID.3 فولکس‌واگن و Model 3 تسلا حدود ۳۷ تا ۴۰ هزار یورو"], [fa.FaSackDollar, "حاشیه سود صادرات بسیار بالاتر از بازار داخلی چین"], [fa.FaShieldHalved, "این حاشیه، هزینه حمل، شبکه فروش و تعرفه را جذب می‌کند"]].map((x, i) => `
      <div class="pt">${orb("peri", x[0], 64, "spin", 0.85 + i * 0.15)}<p class="${rv("flyr", 0.9 + i * 0.15)}">${x[1]}</p></div>`).join("")}
  </div>
</div>`);

/* ================= 9. PRICING TOOLKIT ================= */
{
  const k = [["قیمت‌گذاری نفوذی", "بازارهای نوظهور", "تایلند، برزیل، مکزیک: ورود با پایین‌ترین قیمت کلاس برای گرفتن سریع سهم بازار", fa.FaArrowTrendDown, "magenta"],
    ["قیمت‌گذاری رقابت‌محور", "اروپا", "کمی پایین‌تر از رقیب محلی هم‌رده؛ نه لزوماً ارزان‌ترین", fa.FaScaleBalanced, "peri"],
    ["ارزش بیشتر، همان قیمت", "همه بازارها", "تجهیزات کامل به‌صورت استاندارد و گارانتی طولانی باتری", fa.FaGift, "plum"],
    ["سبد پلکانی محصول", "پوشش همه بخش‌ها", "از Seagull ارزان تا Seal و برندهای لوکس Denza و Yangwang", fa.FaLayerGroup, "blue"]];
  add(`${title("جعبه‌ابزار قیمت‌گذاری BYD")}
  <div class="grid4">${k.map((x, i) => `
    <div class="card tool ${rv("rise", 0.2 + i * 0.13)}">${orb(x[4], x[3], 120, "pop", 0.4 + i * 0.13)}
      <h3 class="${rv("float", 0.5 + i * 0.13)}">${x[0]}</h3><div class="chip c-${x[4]} ${rv("float", 0.6 + i * 0.13)}">${x[1]}</div><p class="${rv("float", 0.7 + i * 0.13)}">${x[2]}</p></div>`).join("")}</div>
  <div class="banner risk ${rv("wipe", 1.1)}"><i class="bi">${ico(fa.FaTriangleExclamation)}</i><p><b>ریسک:</b> کاهش‌های ناگهانی قیمت در تایلند (۲۰۲۴) خشم خریداران قبلی را برانگیخت؛ جنگ قیمت سهم بازار می‌خرد اما به ارزش برند و اعتماد آسیب می‌زند.</p></div>`);
}


/* ================= 11. MARKETING MIX (new) ================= */
{
  const m = [["محصول", "پلتفرم e‑Platform 3.0 و باتری Blade در همه بازارها", "فرمان راست، تأکید بر هیبرید پلاگین و نام‌گذاری محلی مدل‌ها", fa.FaCarSide, "magenta"],
    ["قیمت", "ارزش بالا در ازای قیمت و تجهیزات کامل استاندارد", "نفوذی در بازارهای نوظهور، رقابت‌محور در اروپا", fa.FaTags, "peri"],
    ["توزیع", "تکیه بر شرکای محلی و شبکه نمایندگی، نه فروش آنلاین مستقیم", "فروش ناوگانی: همکاری با Sixt در اروپا، اتوبوس و تاکسی برقی", fa.FaRoute, "plum"],
    ["ترفیع", "اسپانسری ورزشی جهانی (یورو ۲۰۲۴)", "اروپا: «فناوری و کیفیت»؛ بازارهای نوظهور: «ارزش و دسترسی»", fa.FaBullhorn, "blue"]];
  add(`${title("آمیخته بازاریابی: جهانی یا محلی؟")}
  <div class="grid4">${m.map((x, i) => `
    <div class="card mixc ${rv("rise", 0.2 + i * 0.13)}">${orb(x[4], x[3], 104, "pop", 0.4 + i * 0.13)}
      <h3 class="${rv("float", 0.5 + i * 0.13)}">${x[0]}</h3>
      <div class="lab c-peri ${rv("float", 0.62 + i * 0.13)}">هسته جهانی</div><p class="${rv("float", 0.66 + i * 0.13)}">${x[1]}</p>
      <div class="lab c-magenta ${rv("float", 0.8 + i * 0.13)}">لبه محلی</div><p class="${rv("float", 0.84 + i * 0.13)}">${x[2]}</p></div>`).join("")}</div>
  <div class="banner gold ${rv("wipe", 1.3)}"><p><b>رویکرد «گلوکال»:</b> فناوری و پلتفرم استاندارد برای صرفه‌جویی مقیاس؛ محصول، کانال و پیام محلی برای پذیرش بازار.</p></div>`);
}

/* ================= 10. BYD vs TESLA ================= */
{
  const f = (v) => P(v.toFixed(2));
  add(`${title("BYD در برابر تسلا: جابه‌جایی تاج")}
  <div class="split">
    <div class="panel chartpanel ${rv("rise", 0.15)}">
      <div class="ctitle ${rv("float", 0.25)}">فروش خودروی تمام‌برقی، به میلیون دستگاه</div>
      ${cols([{ l: "۲۰۲۳", v: [1.81, 1.57] }, { l: "۲۰۲۴", v: [1.79, 1.76] }, { l: "۲۰۲۵", v: [1.64, 2.25] }], [{ n: "تسلا", c: "slate", f }, { n: "BYD", c: "magenta", f }], 2.5, 0.35, 520)}
    </div>
    <div class="side">
      <div class="card kpi hot ${rv("rise", 0.5)}"><div class="big c-magenta ${rv("zoom", 0.7)} pulse" style="--pd:1.7s">بیش از <span class="count" data-to="600" data-dec="0">۰</span> هزار</div><p>اختلاف فروش تمام‌برقی BYD با تسلا در ۲۰۲۵</p></div>
      ${[["مدل تسلا: تمایز", "سبد محدود، برند قوی، نرم‌افزار و رانندگی خودکار", "slate", fa.FaRocket], ["مدل BYD: هزینه + پوشش", "سبد گسترده، هزینه پایین، برقی و هیبرید هم‌زمان", "magenta", fa.FaLayerGroup]].map((m, i) => `
        <div class="card row ${rv("rise", 0.85 + i * 0.15)}">${orb(m[2], m[3], 88, "spin", 1.0 + i * 0.15)}<div><h4>${m[0]}</h4><p>${m[1]}</p></div></div>`).join("")}
    </div>
  </div>`);
}

/* ================= 11. EUROPE MATRIX ================= */
{
  const rows = [["هزینه تولید پایین", 3, 2, 1], ["تنوع محصول", 3, 1, 3], ["نرم‌افزار و رانندگی خودکار", 2, 3, 1], ["شناخت برند در اروپا", 1, 3, 3], ["شبکه فروش و خدمات", 1, 2, 3], ["تولید محلی در اروپا", 1, 3, 3]];
  const dots = (n, c) => `<span class="dots">${[0, 1, 2].map((k) => `<i class="${k < n ? "on " + c : c}"></i>`).join("")}</span>`;
  add(`${title("نقشه رقابت در اروپا")}
  <div class="matrix">
    <div class="mrow head ${rv("float", 0.15)}"><span></span><span class="h magenta">BYD</span><span class="h slate">تسلا</span><span class="h blue">خودروسازان اروپایی</span></div>
    ${rows.map((r, i) => `<div class="mrow ${rv("flyr", 0.3 + i * 0.12)}"><span class="crit">${r[0]}</span>${dots(r[1], "magenta")}${dots(r[2], "slate")}${dots(r[3], "blue")}</div>`).join("")}
  </div>
  <div class="banner gold ${rv("wipe", 1.15)}"><p><b>جمع‌بندی:</b> مزیت BYD در هزینه و تنوع است؛ جنگ اصلی در اروپا جنگ قیمت نیست، جنگ اعتماد و دسترسی است.</p></div>`);
}

/* ================= 12. TARIFF WALL ================= */
add(`${title("دیوار تعرفه‌ها")}
<div class="split even">
  <div class="panel chartpanel ${rv("rise", 0.15)}">
    <div class="ctitle ${rv("float", 0.25)}">تعرفه کل بر خودروی برقی ساخت چین، به درصد</div>
    ${cols([{ l: "اتحادیه اروپا", v: [27] }, { l: "برزیل ۲۰۲۶", v: [35] }, { l: "ترکیه", v: [50] }, { l: "آمریکا", v: [100] }], [{ n: "", c: "magenta", f: (v) => P(v) + "٪" }], 110, 0.35, 560)}
  </div>
  <div class="side">
    <div class="panel chartpanel ${rv("rise", 0.45)}">
      <div class="ctitle ${rv("float", 0.55)}">تعرفه تکمیلی اتحادیه اروپا از اکتبر ۲۰۲۴</div>
      ${hbars([["Tesla Shanghai", 7.8, P("7.8") + "٪"], ["BYD", 17.0, P("17.0") + "٪"], ["Geely", 18.8, P("18.8") + "٪"], ["SAIC", 35.3, P("35.3") + "٪"]], 40, 0.65, "peri")}
    </div>
    <div class="card note ${rv("rise", 1.2)}"><b class="c-plum">+۱۰٪</b><p>تعرفه پایه اروپا روی همه این نرخ‌ها اضافه می‌شود؛ BYD در مجموع ۲۷٪</p></div>
  </div>
</div>`);

/* ================= 13. RESPONSE ================= */
{
  const pl = [["تایلند", "۲۰۲۴ · فعال", "ok"], ["ازبکستان", "۲۰۲۴ · فعال", "ok"], ["برزیل", "۲۰۲۵ · فعال", "ok"], ["مجارستان", "۲۰۲۷ · آزمایشی از ۲۰۲۶", "soon"], ["ترکیه", "متوقف", "off"]];
  const r = [["تولید محلی (سرمایه‌گذاری مستقیم)", "مجارستان: ظرفیت ۳۰۰ هزار دستگاه؛ برچسب «ساخت اتحادیه اروپا»", fa.FaIndustry, "peri"],
    ["تغییر ترکیب محصول", "تمرکز بر هیبرید پلاگین (DM‑i) که مشمول تعرفه ضدیارانه اروپا نیست", fa.FaShuffle, "plum"],
    ["تعهد حداقل قیمت", "راهنمای ژانویه ۲۰۲۶ کمیسیون: حداقل قیمت به‌جای تعرفه", fa.FaHandshake, "blue"],
    ["جذب تعرفه در حاشیه سود", "شکاف قیمت چین و اروپا اجازه جذب تعرفه بدون گران‌شدن را می‌دهد", fa.FaPercent, "magenta"]];
  add(`${title("پاسخ BYD: دور زدن دیوار تعرفه")}
  <div class="plants-cap ${rv("float", 0.15)}">کارخانه‌های خارج از چین</div>
  <div class="plants"><div class="pl-line ${rv("wipe", 0.2)}"></div>${pl.map((p, i) => `
    <div class="plant ${p[2]} ${rv("pop", 0.3 + i * 0.12)}"><h4>${p[0]}</h4><span>${p[1]}</span></div>`).join("")}</div>
  <div class="grid2 resp">${r.map((x, i) => `
    <div class="row plain">${orb(x[3], x[2], 104, "spin", 1.0 + i * 0.14)}<div><h3 class="${rv("flyr", 1.05 + i * 0.14)}">${x[0]}</h3><p class="${rv("float", 1.15 + i * 0.14)}">${x[1]}</p></div></div>`).join("")}</div>`);
}

/* ================= 14. COUNTRY OF ORIGIN ================= */
{
  const neg = ["تردید درباره کیفیت و دوام", "تصویر «ارزان و کپی»", "نگرانی امنیت داده و ارتباط با دولت", "ابهام در ارزش فروش مجدد"];
  const pos = ["رهبری فناوری باتری و خودروی برقی", "ارزش بالا در ازای قیمت", "نوآوری و به‌روزرسانی سریع", "بزرگ‌ترین تولیدکننده خودروی برقی جهان"];
  const col = (cls, h, I, list, base, fx) => `<div class="assoc ${cls} ${rv(fx, base)}"><h3><i>${ico(I)}</i>${h}</h3><ul>${list.map((t, i) => `<li class="${rv("float", base + 0.25 + i * 0.12)}">${t}</li>`).join("")}</ul></div>`;
  add(`${title("«ساخت چین»: دارایی یا بدهی؟")}
  <div class="coo">
    ${col("neg", "تداعی‌های منفی سنتی", fa.FaThumbsDown, neg, 0.2, "flyr")}
    <div class="scale-orb">${orb("plum", fa.FaScaleUnbalancedFlip, 160, "spin", 0.75)}</div>
    ${col("pos", "تداعی‌های مثبت جدید", fa.FaThumbsUp, pos, 1.0, "flyl")}
  </div>
  <div class="banner gold ${rv("wipe", 1.7)}"><p><b>درس تاریخ:</b> «ساخت ژاپن» در دهه ۱۹۶۰ هم یعنی ارزان و بی‌کیفیت؛ تویوتا و هوندا آن را به نشان کیفیت تبدیل کردند.</p></div>`);
}

/* ================= 15. BRAND TACTICS ================= */
{
  const t = [["اسپانسری ورزشی جهانی", "حامی رسمی جام ملت‌های اروپا (یورو ۲۰۲۴)", fa.FaFutbol, "magenta"], ["طراحی اروپایی", "ولفگانگ اگر، طراح سابق آئودی، مدیر طراحی BYD", fa.FaPenRuler, "peri"],
    ["اعتبار ایمنی مستقل", "پنج ستاره Euro NCAP برای مدل‌های اصلی", fa.FaShieldHalved, "plum"], ["شرکای توزیع محلی", "همکاری با بنگاه‌های فروش معتبر در هر کشور", fa.FaStore, "blue"],
    ["محلی‌سازی هویت", "«ساخت مجارستان» به‌جای «ساخت چین»", fa.FaLocationDot, "pink"], ["معماری چندبرندی", "Denza و Yangwang برای بخش لوکس، جدا از برند اصلی", fa.FaCrown, "peri"]];
  add(`${title("مدیریت تصویر برند: تاکتیک‌های BYD")}
  <div class="grid2 tactics">${t.map((x, i) => `
    <div class="card row ${rv("rise", 0.2 + i * 0.12)}">${orb(x[3], x[2], 108, "spin", 0.35 + i * 0.12)}<div><h3>${x[0]}</h3><p>${x[1]}</p></div></div>`).join("")}</div>`);
}


/* ================= 18. SWOT (new) ================= */
{
  const q = [["S", "نقاط قوت", ["یکپارچگی عمودی و مزیت هزینه حدود ۲۵٪", "فناوری باتری Blade و شیمی LFP", "سبد گسترده برقی و هیبرید پلاگین"], "peri"],
    ["W", "نقاط ضعف", ["شناخت برند و خدمات پس از فروش ضعیف خارج از چین", "ارزش فروش مجدد نامطمئن", "وابستگی به بازار داخلی درگیر جنگ قیمت"], "pink"],
    ["O", "فرصت‌ها", ["بازارهای نوظهور: آسه‌آن، آمریکای لاتین، خاورمیانه", "تقاضای جهانی برای خودروی برقی ارزان", "تولید محلی و برچسب «ساخت اروپا»"], "blue"],
    ["T", "تهدیدها", ["تعرفه‌ها و موج حمایت‌گرایی", "ریسک ژئوپلیتیک و نگرانی امنیت داده", "رقبای چینی (Geely، Chery، MG) و واکنش غربی‌ها"], "magenta"]];
  add(`${title("تحلیل SWOT: BYD در مسیر جهانی‌شدن")}
  <div class="grid2 swot">${q.map((x, i) => `
    <div class="card sw ${x[3]} ${rv(i % 2 ? "flyl" : "flyr", 0.2 + i * 0.18)}">
      <div class="sw-head"><span class="letter ${rv("spin", 0.4 + i * 0.18)}">${x[0]}</span><h3 class="c-${x[3]}">${x[1]}</h3></div>
      <ul>${x[2].map((t, j) => `<li class="${rv("float", 0.55 + i * 0.18 + j * 0.1)}">${t}</li>`).join("")}</ul></div>`).join("")}</div>`);
}

/* ================= 16. LESSONS ================= */
{
  const L = ["مزیت هزینه پایدار از زنجیره تأمین و یکپارچگی عمودی می‌آید، نه فقط از نیروی کار ارزان", "قیمت‌گذاری بازار به بازار: نفوذی در بازارهای نوظهور، رقابت‌محور در اروپا",
    "تعرفه را با تولید محلی و انعطاف در ترکیب محصول خنثی کن", "اثر منفی کشور مبدأ قابل مدیریت است: کیفیت اثبات‌شده، اسپانسری، محلی‌سازی", "سرعت ورود + سبد گسترده = تصاحب سهم بازار پیش از واکنش رقبا"];
  const cl = ["magenta", "peri", "plum", "blue", "pink"];
  add(`${title("درس‌هایی برای بازاریابی بین‌الملل")}
  <div class="lessons">
    <div class="lesson-list">${L.map((l, i) => `
      <div class="card lesson ${rv("flyr", 0.2 + i * 0.14)}"><span class="ln ${cl[i]} ${rv("pop", 0.35 + i * 0.14)}">${P(i + 1)}</span><p>${l}</p></div>`).join("")}</div>
    <div class="question ${rv("flyl", 1.0)}">${orb("magenta", fa.FaComments, 130, "pop", 1.2)}<h3>سؤال برای بحث</h3><p>آیا اروپا می‌تواند با تعرفه صنعت خودروی خود را نجات دهد، یا باید از رقیب چینی در هزینه و سرعت یاد بگیرد؟</p></div>
  </div>`);
}

/* ================= 17. Q&A ================= */
add(`
<div class="closing">
  <div class="ring r3 ${rv("fade", 0)}"></div><div class="ring r4 ${rv("fade", 0.1)}"></div>
  ${orb("magenta", fa.FaQuestion, 190, "spin", 0.2)}
  <h1 class="${rv("zoom", 0.5)}">پرسش و پاسخ</h1>
  <p class="sub ${rv("float", 0.75)}">سپاس از توجه شما</p>
  <div class="sources ${rv("rise", 1.0)}"><b>منابع</b>
    <span>IEA — Global EV Outlook · BloombergNEF — Battery Price Survey · گزارش‌های رسمی فروش BYD و Tesla</span>
    <span>European Commission, DG Trade — تعرفه‌های ضدیارانه و راهنمای تعهد قیمت ۲۰۲۶ · CSIS ۲۰۲۴ · UBS Evidence Lab ۲۰۲۳</span>
    <span>Johanson &amp; Vahlne (۱۹۷۷) — مدل اوپسالا · Dunning — پارادایم OLI</span>
    <span>CnEVPost · Electrek · Just Auto — داده‌های فروش و کارخانه‌ها ۲۰۲۵–۲۰۲۶</span></div>
</div>`);

/* ================= assemble ================= */
const base = fs.readFileSync(path.join(process.env.SKILL_DIR || "/root/.claude/skills/frontend-slides", "viewport-base.css"), "utf8");
const css = fs.readFileSync(path.join(__dirname, "deck.css"), "utf8");
const js = fs.readFileSync(path.join(__dirname, "deck.js"), "utf8");
const slides = S.map((h, i) => {
  const ch = CHAPTER[i] ? CHAPTER[i].split("|") : null;
  return `
<!-- ============ SLIDE ${i + 1}: ${esc(NOTES[i].title)} ============
SPEAKER NOTES (${NOTES[i].time}):
${NOTES[i].text.map(esc).join("\n\n").replace(/--/g, "—")}
-->
<section class="slide${i === 0 ? " active" : ""}${i === 0 || i === S.length - 1 ? " hero" : ""}" data-trans="${TRANS[i]}" data-aurora="${AUR[i].join(",")}" data-chapter="${ch ? ch.join("|") : ""}" aria-label="اسلاید ${i + 1}">
${h}
</section>`;
}).join("\n");

const html = `<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>چگونه شرکت‌های چینی بازارهای جهانی را تصاحب می‌کنند؟ — استراتژی بین‌المللی BYD</title>
<!-- B Nazanin is used when installed; Vazirmatn (Google Fonts) is the web fallback -->
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Vazirmatn:wght@400;500;700;800;900&display=swap" rel="stylesheet">
<style>
/* =====================================================================
   VIEWPORT BASE (fixed 1920×1080 stage) — from frontend-slides, verbatim
   ===================================================================== */
${base}
/* =====================================================================
   DECK THEME — Moon Aurora
   ===================================================================== */
${css}
</style>
</head>
<body>
<div class="deck-viewport">
  <main class="deck-stage" id="deckStage">
    <!-- === PERSISTENT BACKGROUND: base gradient, grid, and aurora blobs that glide between slides (morph effect) === -->
    <div class="bg-base"></div>
    <div class="aurora" id="aurora"><span class="blob b1"></span><span class="blob b2"></span><span class="blob b3"></span></div>
    <div class="bg-grid"></div>
    <!-- === PERSISTENT CHROME: chapter tag (morphs), footer and page counter === -->
    <div class="chapter-tag" id="chapterTag"><b></b><span></span></div>
    <div class="footer">درس بازاریابی بین‌الملل&nbsp;&nbsp;|&nbsp;&nbsp;آذر ۱۴۰۵</div>
    <div class="pageno" id="pageNo"></div>
${slides}
  </main>
</div>
<!-- === PRESENTER UI (outside the stage) === -->
<div class="progress" id="progress"><span></span></div>
<aside class="notes" id="notes" aria-live="polite"><h5></h5><div></div><small>N: بستن یادداشت‌ها</small></aside>
<div class="edit-hotzone"></div>
<button class="edit-toggle" id="editToggle" title="حالت ویرایش (E)">✏️</button>
<div class="help" id="help">→ ← / Space: اسلاید بعد و قبل · N: یادداشت سخنران · F: تمام‌صفحه · E: ویرایش</div>
<script>
const NOTES = ${JSON.stringify(NOTES)};
${js}
</script>
</body>
</html>`;
fs.writeFileSync(path.join(__dirname, "BYD_Web_Presentation.html"), html);
console.log("written", (html.length / 1024).toFixed(0) + " KB,", S.length, "slides");
