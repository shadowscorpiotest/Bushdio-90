/* =====================================================================
   DECK CONTROLLER: stage scaling, navigation, transitions, aurora morph,
   counters, speaker notes, inline editing
   ===================================================================== */
const FA = (s) => String(s).replace(/[0-9]/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[d]).replace(/\./g, "٫");

class SlidePresentation {
  constructor() {
    this.stage = document.getElementById("deckStage");
    this.slides = [...document.querySelectorAll(".slide")];
    this.blobs = [...document.querySelectorAll("#aurora .blob")];
    this.tag = document.getElementById("chapterTag");
    this.pageNo = document.getElementById("pageNo");
    this.bar = document.querySelector("#progress span");
    this.notes = document.getElementById("notes");
    this.current = -1;
    this.lock = false;
    this.fitStage();
    window.addEventListener("resize", () => this.fitStage());
    this.bindInput();
    const fromHash = parseInt(location.hash.slice(1), 10);
    this.show(Number.isFinite(fromHash) ? Math.min(Math.max(fromHash - 1, 0), this.slides.length - 1) : 0, true);
    const help = document.getElementById("help");
    help.classList.add("show");
    setTimeout(() => help.classList.remove("show"), 4500);
  }

  /* === FIXED STAGE: scale 1920×1080 uniformly to the window === */
  fitStage() {
    const f = Math.min(innerWidth / 1920, innerHeight / 1080);
    const x = (innerWidth - 1920 * f) / 2, y = (innerHeight - 1080 * f) / 2;
    this.stage.style.transform = `translate(${x}px, ${y}px) scale(${f})`;
  }

  /* === INPUT: keys, wheel, touch (RTL deck: ← also advances) === */
  bindInput() {
    document.addEventListener("keydown", (e) => {
      if (document.body.classList.contains("editing")) {
        if (e.key === "Escape") editor.toggle(false);
        return;
      }
      const k = e.key;
      if (["ArrowLeft", "ArrowDown", "PageDown", " ", "Enter"].includes(k)) { e.preventDefault(); this.go(this.current + 1); }
      else if (["ArrowRight", "ArrowUp", "PageUp", "Backspace"].includes(k)) { e.preventDefault(); this.go(this.current - 1); }
      else if (k === "Home") this.go(0);
      else if (k === "End") this.go(this.slides.length - 1);
      else if (k === "n" || k === "N" || k === "ی") this.toggleNotes();
      else if (k === "f" || k === "F" || k === "ب") this.fullscreen();
    });
    let wheelAt = 0;
    addEventListener("wheel", (e) => {
      if (document.body.classList.contains("editing") || this.notes.contains(e.target)) return;
      const now = Date.now();
      if (now - wheelAt < 900 || Math.abs(e.deltaY) < 25) return;
      wheelAt = now;
      this.go(this.current + (e.deltaY > 0 ? 1 : -1));
    }, { passive: true });
    let tx = null, ty = null;
    addEventListener("touchstart", (e) => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
    addEventListener("touchend", (e) => {
      if (tx === null || document.body.classList.contains("editing")) return;
      const dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) this.go(this.current + (dx > 0 ? 1 : -1)); // RTL: swipe right = next
      else if (Math.abs(dx) < 10 && Math.abs(dy) < 10 && !e.target.closest("button,a,.notes")) this.go(this.current + 1);
      tx = null;
    }, { passive: true });
  }

  go(i) {
    if (i < 0 || i >= this.slides.length || i === this.current || this.lock) return;
    this.show(i);
  }

  /* === SLIDE SWITCH: entering/leaving animations keyed to data-trans === */
  show(i, first = false) {
    const prev = this.slides[this.current];
    const next = this.slides[i];
    const back = i < this.current;
    this.stage.classList.toggle("back", back);
    if (prev) {
      prev.classList.remove("active");
      prev.classList.add("leaving", "go");
      // the leaving slide plays its exit using the incoming slide's transition style
      prev.dataset.transOld = prev.dataset.trans;
      prev.dataset.trans = next.dataset.trans;
      this.lock = true;
      setTimeout(() => {
        prev.classList.remove("leaving", "go", "visible");
        prev.dataset.trans = prev.dataset.transOld;
        this.lock = false;
      }, 820);
    }
    this.slides.forEach((s) => s !== prev && s !== next && s.classList.remove("active", "visible", "go"));
    next.classList.remove("go");
    void next.offsetWidth; // restart animation
    next.classList.add("active", "visible");
    if (!first) next.classList.add("go");
    this.current = i;
    history.replaceState(null, "", "#" + (i + 1));
    this.morphAurora(next);
    this.updateChrome(next, i);
    this.runCounters(next);
    this.fillNotes();
  }

  /* === AURORA MORPH: blobs glide to per-slide positions === */
  morphAurora(slide) {
    const p = (slide.dataset.aurora || "").split(",").map(Number);
    this.blobs.forEach((b, k) => {
      const w = b.offsetWidth || 900;
      b.style.transform = `translate(${p[k * 2] - w / 2}px, ${p[k * 2 + 1] - w / 2}px)`;
    });
  }

  /* === CHROME: chapter tag, page counter, progress === */
  updateChrome(slide, i) {
    const ch = slide.dataset.chapter;
    if (!ch) this.tag.classList.add("hide");
    else {
      const [num, name] = ch.split("|");
      const changed = this.tag.querySelector("b").textContent !== "محور " + num;
      this.tag.querySelector("b").textContent = "محور " + num;
      this.tag.querySelector("span").textContent = name;
      const wasHidden = this.tag.classList.contains("hide");
      this.tag.classList.remove("hide");
      if (changed && !wasHidden) { this.tag.classList.remove("swap"); void this.tag.offsetWidth; this.tag.classList.add("swap"); }
    }
    const hero = slide.classList.contains("hero");
    this.pageNo.style.opacity = hero ? 0 : 1;
    this.pageNo.textContent = FA(`${i + 1} / ${this.slides.length}`);
    this.bar.style.width = ((i + 1) / this.slides.length) * 100 + "%";
  }

  /* === COUNTERS: animated numbers in Persian digits === */
  runCounters(slide) {
    slide.querySelectorAll(".count").forEach((el) => {
      const to = parseFloat(el.dataset.to), dec = +el.dataset.dec || 0;
      const host = el.closest(".rv");
      const delay = (parseFloat(getComputedStyle(host || el).getPropertyValue("--d")) || 0) * 1000 + 450;
      el.textContent = FA((0).toFixed(dec));
      clearTimeout(el._t);
      el._t = setTimeout(() => {
        const t0 = performance.now(), dur = 1500;
        const step = (t) => {
          const k = Math.min((t - t0) / dur, 1), e = 1 - Math.pow(1 - k, 3);
          el.textContent = FA((to * e).toFixed(dec));
          if (k < 1 && slide.classList.contains("visible")) requestAnimationFrame(step);
          else el.textContent = FA(to.toFixed(dec));
        };
        requestAnimationFrame(step);
      }, delay);
    });
  }

  /* === SPEAKER NOTES (N) === */
  toggleNotes() { this.notes.classList.toggle("open"); this.fillNotes(); }
  fillNotes() {
    const n = NOTES[this.current];
    if (!n) return;
    this.notes.querySelector("h5").textContent = `اسلاید ${FA(this.current + 1)}: ${n.title} · ${n.time}`;
    this.notes.querySelector("div").innerHTML = n.text.map((p) => `<p>${p.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</p>`).join("");
  }
  fullscreen() {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.();
    else document.exitFullscreen?.();
  }
}

/* =====================================================================
   INLINE EDITOR: hover top-left corner or press E; Ctrl+S downloads
   ===================================================================== */
class InlineEditor {
  constructor() {
    this.btn = document.getElementById("editToggle");
    this.zone = document.querySelector(".edit-hotzone");
    this.key = "byd-deck-edits-v1";
    this.targets = () => document.querySelectorAll(".slide h1,.slide h2,.slide h3,.slide h4,.slide p,.slide li,.slide .tl-desc,.slide .chain-lab,.slide .chip,.slide .kicker,.slide .meta span,.slide .crit,.slide .plant span,.slide .sources span");
    this.restore();
    let hide = null;
    const show = () => { clearTimeout(hide); this.btn.classList.add("show"); };
    const later = () => { hide = setTimeout(() => !document.body.classList.contains("editing") && this.btn.classList.remove("show"), 400); };
    this.zone.addEventListener("mouseenter", show);
    this.zone.addEventListener("mouseleave", later);
    this.btn.addEventListener("mouseenter", show);
    this.btn.addEventListener("mouseleave", later);
    this.zone.addEventListener("click", () => this.toggle());
    this.btn.addEventListener("click", () => this.toggle());
    document.addEventListener("keydown", (e) => {
      if ((e.key === "e" || e.key === "E" || e.key === "ث") && !document.body.classList.contains("editing") && !e.target.isContentEditable) { e.preventDefault(); this.toggle(true); }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") { e.preventDefault(); this.download(); }
    });
    document.addEventListener("input", () => this.save());
  }
  toggle(force) {
    const on = force ?? !document.body.classList.contains("editing");
    document.body.classList.toggle("editing", on);
    this.btn.classList.toggle("active", on);
    this.btn.classList.toggle("show", on);
    this.targets().forEach((el) => (on ? el.setAttribute("contenteditable", "true") : el.removeAttribute("contenteditable")));
    if (!on) this.save();
  }
  save() {
    const data = [...this.targets()].map((el) => el.innerHTML);
    try { localStorage.setItem(this.key, JSON.stringify(data)); } catch (_) {}
  }
  restore() {
    try {
      const data = JSON.parse(localStorage.getItem(this.key) || "null");
      const els = [...this.targets()];
      if (data && data.length === els.length) els.forEach((el, i) => (el.innerHTML = data[i]));
    } catch (_) {}
  }
  download() {
    this.toggle(false);
    const clone = document.documentElement.cloneNode(true);
    clone.querySelectorAll(".slide").forEach((s, i) => { s.classList.remove("active", "visible", "leaving", "go"); if (i === 0) s.classList.add("active"); });
    const blob = new Blob(["<!DOCTYPE html>\n" + clone.outerHTML], { type: "text/html" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "BYD_Web_Presentation.html";
    a.click();
  }
}

const deck = new SlidePresentation();
const editor = new InlineEditor();
