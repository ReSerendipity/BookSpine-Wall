import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
const script = html.match(/<script>([\s\S]*?)<\/script>/i)?.[1];
assert.ok(script, "index.html must contain an inline script");

function extractArray(name) {
  const marker = `const ${name} = `;
  const start = script.indexOf(marker) + marker.length;
  assert.ok(start >= marker.length, `${name} must exist`);
  let depth = 0;
  let quote = null;
  let escaped = false;
  for (let i = start; i < script.length; i++) {
    const ch = script[i];
    if (quote) {
      if (escaped) escaped = false;
      else if (ch === String.fromCharCode(92)) escaped = true;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "`") {
      quote = ch;
      continue;
    }
    if (ch === "[") depth++;
    if (ch === "]" && --depth === 0) return vm.runInNewContext(script.slice(start, i + 1));
  }
  throw new Error(`unterminated array: ${name}`);
}

function extractConstant(name, context = {}) {
  const marker = `const ${name} = `;
  const start = script.indexOf(marker) + marker.length;
  assert.ok(start >= marker.length, `${name} must exist`);
  const end = script.indexOf(";", start);
  return vm.runInNewContext(`(${script.slice(start, end)})`, context);
}

function extractFunction(name) {
  const match = script.match(new RegExp(`function ${name}\\([^)]*\\)\\{[\\s\\S]*?\\n\\}`));
  assert.ok(match, `${name} must exist`);
  return match[0];
}

const books = extractArray("BOOKS");
const covers = extractArray("COVERS");
const coverMap = extractArray("COVER_MAP");
const dynasties = extractArray("DYN");
const palette = extractConstant("PAL");
const bgByDynasty = extractConstant("BGBY");
const configDefaults = extractConstant("CONFIG_DEFAULTS", { PAL: palette, BGBY: bgByDynasty });
const stringDefaults = extractConstant("STRING_DEFAULTS");

test("inline script parses", () => {
  assert.doesNotThrow(() => new Function(script));
});

test("book data stays complete and internally consistent", () => {
  assert.equal(books.length, 30);
  assert.equal(new Set(books.map((book) => book.t)).size, 30);
  assert.equal(books.filter((book) => book.r === "pd").length, 27);
  assert.equal(books.filter((book) => book.r === "md").length, 3);
  assert.ok(script.includes("BOOKS.sort((a,b)=>a.y-b.y)"));
  const years = Array.from(books, (book) => book.y).sort((a, b) => a - b);
  assert.ok(years.every((year, index) => index === 0 || years[index - 1] <= year));
  for (const book of books) {
    for (const field of ["t", "p", "y", "yl", "d", "a", "g", "i", "pg", "h", "r"]) {
      assert.ok(Object.hasOwn(book, field), `${book.t} missing ${field}`);
    }
    assert.ok(dynasties.includes(book.d), `${book.t} has unknown dynasty ${book.d}`);
    if (book.r === "md") {
      assert.ok(!book.q);
      assert.ok(!book.x);
    }
  }
});

test("cover mapping is a one-to-one inline data map", () => {
  assert.equal(covers.length, books.length);
  assert.equal(coverMap.length, books.length);
  assert.deepEqual(Array.from(coverMap).sort((a, b) => a - b), Array.from(books, (_, index) => index));
  assert.equal(covers.filter((cover) => cover.l === "CC0").length, 20);
  for (const cover of covers) {
    assert.match(cover.w, /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/);
    assert.doesNotMatch(cover.w, /^https?:/i);
  }
});

test("runtime keeps the zero-network resource boundary", () => {
  const markup = html.replace(/<script>[\s\S]*?<\/script>/gi, "").replace(/<style>[\s\S]*?<\/style>/gi, "");
  assert.doesNotMatch(markup, /\b(?:src|href)\s*=\s*["'](?:https?:)?\/\//i);
  assert.doesNotMatch(html, /@import\s|url\(\s*["']?https?:/i);
  assert.doesNotMatch(script, /\bfetch\s*\(|XMLHttpRequest|WebSocket/);
  assert.match(html, /http-equiv="Content-Security-Policy"/);
  assert.match(html, /connect-src 'none'/);
  assert.match(html, /img-src data:/);
});

test("cover renderer rejects remote sources and escapes metadata", () => {
  const context = {
    art: () => "fallback",
    esc: (value) => String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"),
    STR: stringDefaults,
  };
  vm.runInNewContext(extractFunction("artHTML"), context);
  assert.equal(context.artHTML({ cover: { w: "https://example.invalid/cover.jpg", l: "CC0", t: "remote" } }), "fallback");
  const local = context.artHTML({ cover: { w: "data:image/jpeg;base64,AA==", l: "CC0", t: 'A"<B' } });
  assert.match(local, /src="data:image\/jpeg;base64,AA=="/);
  assert.match(local, /A&quot;&lt;B/);
  assert.doesNotMatch(local, /<B/);
});

test("motion and gesture baselines remain explicit", () => {
  const motion = extractConstant("MOTION");
  const gesture = extractConstant("GESTURE");
  assert.deepEqual({ ...motion }, {
    lift: 140,
    rest: 300,
    settleGuard: 720,
    mosaic: 520,
    cols: 32,
    rows: 20,
    delayX: 4,
    delayY: 5,
    dissolveGuard: 900,
  });
  assert.deepEqual({ ...gesture }, { minX: 48, maxMs: 800, ratio: 1.2, clickGuard: 350 });
});

function makeLockHarness() {
  const listeners = new Map();
  const makeTarget = () => ({
    addEventListener(type, handler) {
      if (!listeners.has(this)) listeners.set(this, new Map());
      listeners.get(this).set(type, handler);
    },
    removeEventListener(type) {
      listeners.get(this)?.delete(type);
    },
  });
  const card = makeTarget();
  const row = makeTarget();
  let busy = false;
  let timer = null;
  const context = {
    MOTION: extractConstant("MOTION"),
    setTimeout(handler, ms) {
      timer = { handler, ms };
      return 1;
    },
    clearTimeout() {
      timer = null;
    },
    setBusy(value) {
      busy = value;
    },
    $(id) {
      return id === "spineRow" ? row : card;
    },
  };
  vm.runInNewContext(extractFunction("lockUntilSettled"), context);
  const dispatch = (target) => listeners.get(target)?.get("transitionend")?.({ target, propertyName: "transform" });
  return { context, card, row, dispatch, get busy() { return busy; }, get timer() { return timer; } };
}

test("busy waits for both card phases and the row transition", () => {
  const harness = makeLockHarness();
  harness.context.lockUntilSettled(harness.card);
  assert.equal(harness.busy, true);
  assert.equal(harness.timer.ms, 720);
  harness.dispatch(harness.card);
  assert.equal(harness.busy, true);
  harness.dispatch(harness.card);
  assert.equal(harness.busy, true);
  harness.dispatch(harness.row);
  assert.equal(harness.busy, false);
  assert.equal(harness.timer, null);
});

test("busy has a bounded fallback when transition events are missing", () => {
  const harness = makeLockHarness();
  harness.context.lockUntilSettled(harness.card);
  harness.timer.handler();
  assert.equal(harness.busy, false);
});

test("timeline helper clamps to the configured visible range", () => {
  const range = { value: 0 };
  const context = {
    BOOKS: [{ y: 9999 }],
    active: 0,
    CONFIG: configDefaults,
    $: () => range,
  };
  vm.runInNewContext(extractFunction("syncTimeline"), context);
  context.syncTimeline();
  assert.equal(range.value, configDefaults.timeline.max);
  context.BOOKS[0].y = -9999;
  context.syncTimeline();
  assert.equal(range.value, configDefaults.timeline.min);
});

test("keyboard and filtered-detail wiring stays guarded", () => {
  assert.match(script, /if\(busy\|\|e\.defaultPrevented\)return;/);
  assert.match(script, /if\(editable\|\|\(state!=="shelf"&&state!=="detail"\)\)return;/);
  assert.match(script, /state==="shelf"&&!interactive/);
  assert.match(script, /el\.tabIndex=selected\?-1:0/);
  assert.match(script, /btn\.disabled=detail;/);
  assert.match(script, /\$\("dPrev"\)\.disabled=busy/);
  assert.match(script, /function stepDetail\(delta\)\{\s*if\(busy\)return;/);
  assert.match(script, /visible\.filter\(\(_,i\)=>i%CONFIG\.thumbs\.stride===0\)/);
  assert.match(script, /e\.key==="Enter"\|\|e\.key===" "/);
});

test("config defaults pin the tunable contract", () => {
  assert.deepEqual({ ...configDefaults.timeline }, { min: -1100, max: 2100, step: 1 });
  assert.deepEqual({ ...configDefaults.layout }, { pivotYear: 1956, fallbackBg: "#22333f" });
  assert.equal(configDefaults.initialBook, 6);
  assert.equal(configDefaults.theme.palette.length, 12);
  assert.ok(configDefaults.theme.bgByDynasty["先秦"]);
  assert.equal(configDefaults.shelf.ghosts, 18);
  assert.equal(configDefaults.shelf.focusZ, 150);
  assert.deepEqual({ ...configDefaults.card }, { w: 300, h: 420 });
  assert.equal(configDefaults.thumbs.stride, 3);
  assert.equal(configDefaults.motionExt.rowDur, 680);
  assert.equal(configDefaults.motionExt.cardFx, 420);
  assert.ok(configDefaults.motionExt.rowDur < extractConstant("MOTION").settleGuard, "rowDur must stay under the settleGuard fallback");
  assert.deepEqual({ ...configDefaults.keys }, { open: "Enter", close: "Escape", prev: "ArrowLeft", next: "ArrowRight" });
  assert.equal(configDefaults.params, true);
  assert.equal(configDefaults.api, true);
});

test("config layer deep-merges overrides without mutating defaults", () => {
  const context = {};
  vm.runInNewContext(extractFunction("mergeDeep"), context);
  const base = { a: { x: 1, y: 2 }, b: [1, 2, 3], k: "v" };
  assert.equal(context.mergeDeep(base, null), base);
  assert.equal(JSON.stringify(context.mergeDeep(base, {})), JSON.stringify({ a: { x: 1, y: 2 }, b: [1, 2, 3], k: "v" }));
  const merged = context.mergeDeep(base, { a: { y: 9 }, b: [7], k: 2 });
  assert.equal(JSON.stringify(merged), JSON.stringify({ a: { x: 1, y: 9 }, b: [7], k: 2 }));
  assert.equal(JSON.stringify(base), JSON.stringify({ a: { x: 1, y: 2 }, b: [1, 2, 3], k: "v" }), "defaults must not be mutated");
});

test("string layer exposes the fixed copy contract", () => {
  for (const key of [
    "title", "brand", "coverSeal", "footBrand", "hintLeft", "hintRight",
    "rightsPd", "rightsMd", "markPd", "markMd", "introTag", "excerptTag",
    "sourceOriginal", "coverCc0", "coverOrig", "coverPlaceholder",
    "flipV", "flipH", "emptyShelf", "galleryHead", "counterTail", "liveSelect",
    "outroTitle", "outroSub", "outroDesc", "outroLegal",
  ]) {
    assert.equal(typeof stringDefaults[key], "string", `STRING_DEFAULTS.${key} must exist`);
  }
  assert.equal(stringDefaults.rightsPd, "公有领域原著");
  assert.equal(stringDefaults.emptyShelf, "该年代暂无可收录书目，公版与元数据条目待增补");
});

test("deriveBook keeps one derivation path for init and runtime appends", () => {
  const context = { CONFIG: configDefaults, STR: stringDefaults };
  vm.runInNewContext(extractFunction("deriveBook"), context);
  vm.runInNewContext(extractFunction("deriveSource"), context);
  const modern = { t: "测试书", y: 1990, d: "当代", r: "md", pg: 400, h: 330 };
  context.deriveBook(modern, 2);
  assert.equal(modern.id, 3);
  assert.equal(modern.layout, "horizontal");
  assert.equal(modern.rights, stringDefaults.rightsMd);
  assert.equal(modern.bg, configDefaults.theme.bgByDynasty["当代"]);
  assert.equal(modern.c, configDefaults.theme.palette[2]);
  assert.equal(modern.yl, "约1990年", "missing yl falls back to a year label");
  const ancient = { t: "古书", y: 1900, d: "明清", r: "pd" };
  context.deriveBook(ancient, 0);
  assert.equal(ancient.layout, "vertical");
  assert.equal(ancient.rights, stringDefaults.rightsPd);
  const ancientNoYl = { t: "老书", y: -300, d: "先秦", r: "pd" };
  context.deriveBook(ancientNoYl, 1);
  assert.equal(ancientNoYl.yl, "约前300年");
  const coverless = { t: "无封书", r: "md" };
  context.deriveSource(coverless);
  assert.equal(coverless.source, stringDefaults.sourceOriginal);
  const coverlessPd = { t: "无封古书", r: "pd" };
  context.deriveSource(coverlessPd);
  assert.equal(coverlessPd.source, stringDefaults.sourcePdFallback);
  const cc0Book = { t: "有封书", r: "pd", cover: { l: "CC0", t: "溪山行旅", a: "范宽", d: "北宋", s: "u1" } };
  context.deriveSource(cc0Book);
  assert.ok(cc0Book.source.includes("封面：CC0《溪山行旅》"));
  assert.ok(cc0Book.source.includes("克利夫兰艺术博物馆"));
  const origBook = { t: "排封书", r: "md", cover: { l: "原创", t: "排封书", a: "某人", d: "", s: "" } };
  context.deriveSource(origBook);
  assert.equal(origBook.source, `封面：本项目原创排版封面（书名 + 作者 + 印章） · 某人`);
});

test("initial book resolution prefers params over config", () => {
  const context = {
    CONFIG: { initialBook: 6 },
    BOOKS: [{ t: "甲" }, { t: "乙" }, { t: "丙" }],
  };
  vm.runInNewContext(extractFunction("resolveInitIndex"), context);
  assert.equal(context.resolveInitIndex(undefined), 6);
  assert.equal(context.resolveInitIndex(1), 1);
  assert.equal(context.resolveInitIndex(99), -1);
  assert.equal(context.resolveInitIndex("乙"), 1);
  assert.equal(context.resolveInitIndex("不存在"), -1);
});

test("dynasty bar derives a union for runtime books", () => {
  const context = {
    DYN: dynasties,
    BOOKS: [{ d: "先秦" }, { d: "科幻" }, { d: "先秦" }],
  };
  vm.runInNewContext(extractFunction("dynastyList"), context);
  const got = context.dynastyList();
  assert.equal(got.length, dynasties.length + 1);
  dynasties.forEach((d, index) => assert.strictEqual(got[index], d));
  assert.equal(got[dynasties.length], "科幻");
});

test("runtime extension surface stays guarded and cover-aware", () => {
  assert.match(script, /function registerBooks\(list\)\{/);
  assert.match(script, /if\(busy\|\|!Array\.isArray\(list\)\)return;/);
  assert.match(script, /!entry\|\|!entry\.t\|\|typeof entry\.y!=="number"\|\|!entry\.d/);
  assert.match(script, /Number\.isInteger\(b\.coverRef\)&&COVERS\[b\.coverRef\]/);
  assert.match(script, /window\.BookSpineWall=\{/);
  assert.match(script, /version:"1\.0\.0"/);
  assert.match(script, /config\(patch\)\{/);
  assert.match(script, /CONFIG=mergeDeep\(CONFIG,patch\)/);
});

test("config application wiring is pinned", () => {
  assert.match(script, /setProperty\("--dur",CONFIG\.motionExt\.rowDur\+"ms"\)/);
  assert.match(script, /setProperty\("--dur2",CONFIG\.motionExt\.cardFx\+"ms"\)/);
  assert.match(script, /\$\("tlMinLabel"\)\.textContent=fmt\(CONFIG\.timeline\.min\)/);
  assert.match(script, /\$\("tlMaxLabel"\)\.textContent=fmt\(CONFIG\.timeline\.max\)/);
  assert.match(script, /\$\("outroLegal"\)\.innerHTML=STR\.outroLegal;/);
  assert.match(script, /if \(!CONFIG\.params \|\| typeof location === "undefined" \|\| !location\.search\) return \{\};/);
});

test("markup fallback values mirror config defaults", () => {
  assert.ok(html.includes(`id="tlRange" type="range" min="${configDefaults.timeline.min}" max="${configDefaults.timeline.max}"`));
  assert.ok(html.includes(`id="tlMinLabel">前${-configDefaults.timeline.min}</span>`));
  assert.ok(html.includes(`id="tlMaxLabel">${configDefaults.timeline.max}</span>`));
  assert.ok(html.includes(`id="countTail">部书目 · 20 幅 CC0 + 10 幅排版封面</span>`));
  assert.ok(html.includes(`id="hintRight">${stringDefaults.hintRight}</span>`));
  assert.ok(html.includes(`id="outroTitle">${stringDefaults.outroTitle}</h2>`));
});
