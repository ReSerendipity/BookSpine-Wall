import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
const script = html.match(/<script>([\s\S]*?)<\/script>/)?.[1];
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

function extractConstant(name) {
  const marker = `const ${name} = `;
  const start = script.indexOf(marker) + marker.length;
  assert.ok(start >= marker.length, `${name} must exist`);
  const end = script.indexOf(";", start);
  return vm.runInNewContext(`(${script.slice(start, end)})`);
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
  const markup = html.replace(/<script>[\s\S]*?<\/script>/g, "").replace(/<style>[\s\S]*?<\/style>/g, "");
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

test("timeline helper clamps to the visible range", () => {
  const range = { value: 0 };
  const context = {
    BOOKS: [{ y: 9999 }],
    active: 0,
    $: () => range,
  };
  vm.runInNewContext(extractFunction("syncTimeline"), context);
  context.syncTimeline();
  assert.equal(range.value, 2100);
  context.BOOKS[0].y = -9999;
  context.syncTimeline();
  assert.equal(range.value, -1100);
});

test("keyboard and filtered-detail wiring stays guarded", () => {
  assert.match(script, /if\(busy\|\|e\.defaultPrevented\)return;/);
  assert.match(script, /if\(editable\|\|\(state!=="shelf"&&state!=="detail"\)\)return;/);
  assert.match(script, /state==="shelf"&&!interactive/);
  assert.match(script, /el\.tabIndex=selected\?-1:0/);
  assert.match(script, /btn\.disabled=detail;/);
  assert.match(script, /\$\("dPrev"\)\.disabled=busy/);
  assert.match(script, /function stepDetail\(delta\)\{\s*if\(busy\)return;/);
  assert.match(script, /visible\.filter\(\(_,i\)=>i%3===0\)/);
  assert.match(script, /e\.key==="Enter"\|\|e\.key===" "/);
});
