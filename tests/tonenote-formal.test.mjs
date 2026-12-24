import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { registerHooks } from "node:module";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MOD_DIR = path.resolve(__dirname, "../mods/booastrum-queue");

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "herdr") return { url: "herdr:tn-formal-mock", shortCircuit: true };
    if (specifier === "gpui-kit") return { url: "gpui-kit:tn-formal-mock", shortCircuit: true };
    if (specifier === "gpui-base") return { url: "gpui-base:tn-formal-mock", shortCircuit: true };
    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    if (url === "herdr:tn-formal-mock") {
      return {
        format: "module",
        source: `
          export const exec = async () => ({ code: 0, stdout: "", stderr: "" });
          export const hc = async () => ({ code: 0, stdout: "", stderr: "" });
          export const checking = () => true;
          export const home = () => "/tmp/tn-home";
          export const focused = () => null;
          export const panes = () => [];
          export const spaces = () => [];
          export const readTextFile = async (p) => globalThis.__tnReadTextFile ? globalThis.__tnReadTextFile(p) : null;
          export const run = () => null;
          export const notify = () => {};
          export const openOverlay = (cfg) => { globalThis.__tnOverlays?.push(cfg); };
          export const closeOverlay = () => {};
          export const pickFolder = async () => null;
          export const props = () => globalThis.__tnProps || {};
          export const shared = () => null;
          export const setShared = () => {};
          export const watchFolder = async () => [];
          export const nextCommand = async () => new Promise(() => {});
          export const window = () => ({ visible: true });
          export const agents = () => [];
          export const terminals = () => [];
          export const settings = () => ({ font_family: "IBM Plex Mono", zoom: 1 });
          export const fonts = () => ["Instrument Sans", "IBM Plex Mono", "PingFang SC"];
          export const theme = () => ({
            background: "#111111",
            surface: "#181818",
            chrome: "#1a1a1a",
            raised: "#222222",
            popover: "#222222",
            selected: "#282828",
            hover: "#2c2c2c",
            border: "#333333",
            input: "#444444",
            foreground: "#eeeeee",
            muted: "#aaaaaa",
            dim: "#777777",
            accent: "#5599ff",
            accent_foreground: "#ffffff",
            solid: "#ffffff",
            solid_foreground: "#000000",
            working: "#22aa66",
            blocked: "#ee6644",
            done: "#33bb77",
            idle: "#888888",
            ansi1: "#ee4444",
            ansi2: "#33bb77",
            ansi3: "#eebb44",
            ansi5: "#8b7cf6",
          });
        `,
        shortCircuit: true,
      };
    }
    if (url === "gpui-kit:tn-formal-mock" || url === "gpui-base:tn-formal-mock") {
      return {
        format: "module",
        source: `
          function makeEl(kind, initialId = null, extra = {}) {
            const node = {
              kind,
              _id: initialId,
              _children: [],
              _textColor: null,
              _bg: null,
              _borderColor: null,
              _rounded: null,
              _springs: [],
              _transitions: [],
              _w: null,
              _top: null,
              _bottom: null,
              _left: null,
              _right: null,
              ...extra,
            };
            const proxy = new Proxy(node, {
              get(target, prop) {
                if (prop in target) return target[prop];
                if (prop === "child") {
                  return (c) => {
                    if (c !== null && c !== undefined) target._children.push(c);
                    return proxy;
                  };
                }
                if (prop === "children") {
                  return (list) => {
                    if (Array.isArray(list)) {
                      for (const c of list) {
                        if (c !== null && c !== undefined) target._children.push(c);
                      }
                    }
                    return proxy;
                  };
                }
                if (prop === "when") {
                  return (cond, fn) => {
                    if (cond && typeof fn === "function") return fn(proxy) || proxy;
                    return proxy;
                  };
                }
                if (prop === "id") return (v) => { target._id = v; return proxy; };
                if (prop === "text_color") return (c) => { target._textColor = c; return proxy; };
                if (prop === "bg") return (c) => { target._bg = c; return proxy; };
                if (prop === "border_color") return (c) => { target._borderColor = c; return proxy; };
                if (prop === "rounded") return (r) => { target._rounded = r; return proxy; };
                if (prop === "w") return (v) => { target._w = v; return proxy; };
                if (prop === "top") return (v) => { target._top = v; return proxy; };
                if (prop === "bottom") return (v) => { target._bottom = v; return proxy; };
                if (prop === "left") return (v) => { target._left = v; return proxy; };
                if (prop === "right") return (v) => { target._right = v; return proxy; };
                if (prop === "spring") return (p, cfg) => { target._springs.push({ prop: p, cfg }); return proxy; };
                if (prop === "transition") return (p, cfg) => { target._transitions.push({ prop: p, cfg }); return proxy; };
                return () => proxy;
              },
            });
            return proxy;
          }

          export class View {}
          export const div = (id) => makeEl("div", id);
          export const svg = (p) => makeEl("svg", null, { _path: p });
          export const list = (id, count, keyFn, renderFn) => {
            const el = makeEl("list", id);
            for (let i = 0; i < Math.min(count, 5); i++) el._children.push(renderFn(i));
            return el;
          };
          export const h_flex = () => makeEl("h_flex");
          export const v_flex = () => makeEl("v_flex");
          export const Button = { new: (id) => makeEl("Button", id) };
          export const Input = { new: (state) => makeEl("Input", null, { state }) };
          export const InputState = { new: (opts) => ({ _opts: opts, _val: "", value() { return this._val; }, set_value(v) { this._val = v; }, on() {}, focus() {}, blur() {} }) };
          export const Textarea = { new: (state) => makeEl("Textarea", null, { state }) };
          export const TextareaState = { new: (opts) => ({ _opts: opts, _val: "", value() { return this._val; }, set_value(v) { this._val = v; }, on() {}, focus() {}, blur() {} }) };
          export const Popup = { new: (id, trigger) => makeEl("Popup", id, { _trigger: trigger }) };
          export const Select = { new: (id) => makeEl("Select", id) };
          export const Switch = { new: (id) => makeEl("Switch", id) };
          export const Checkbox = { new: (id) => makeEl("Checkbox", id) };
          export const Tabs = { new: (id) => makeEl("Tabs", id) };
          export const Tab = { new: (id) => makeEl("Tab", id) };
          export const Progress = { new: (id) => makeEl("Progress", id) };
          export const ProgressTrack = { new: () => makeEl("ProgressTrack") };
          export const ProgressIndicator = { new: () => makeEl("ProgressIndicator") };
          export const ScrollHandle = { new: () => ({ scroll_to_item() {}, offset: () => ({ x: 0, y: 0 }) }) };
          export const Scrollbar = { vertical: (id) => makeEl("Scrollbar", id) };
          export const TextView = {
            html: (id, html) => makeEl("TextView.html", id, { _html: html }),
            markdown: (id, md) => makeEl("TextView.markdown", id, { _md: md }),
          };
          export const PathBuilder = {
            fill: () => {
              const pts = [];
              return {
                move_to(x, y) { pts.push([x, y]); return this; },
                line_to(x, y) { pts.push([x, y]); return this; },
                add_polygon(poly) { pts.push(...poly); return this; },
                close() { return this; },
                build() { return { kind: "path", pts }; },
              };
            },
            stroke: (width) => {
              const pts = [];
              return {
                move_to(x, y) { pts.push([x, y]); return this; },
                line_to(x, y) { pts.push([x, y]); return this; },
                build() { return { kind: "stroke", width, pts }; },
              };
            },
          };
          export const Background = {
            solid: (color) => ({ kind: "solid", color, opacity() { return this; } }),
            pattern_slash: (color, a, b) => ({ kind: "slash", color, a, b }),
          };
        `,
        shortCircuit: true,
      };
    }
    return nextLoad(url, context);
  },
});

const tokens = await import("../mods/booastrum-queue/tonenote_tokens.js");
const { computeTopRailPoints } = await import("../mods/booastrum-queue/rounded_paths.js");
const { BoardController } = await import("../mods/booastrum-queue/board.js");
const { InspectorController, DRAWER_WIDTH, computeFloatingDrawerWidth } = await import("../mods/booastrum-queue/inspector.js");
const { DepsController } = await import("../mods/booastrum-queue/deps.js");
const { GlassTabsController } = await import("../mods/booastrum-queue/glass_tabs.js");
const { BrandController, renderBrandLockup } = await import("../mods/booastrum-queue/brand.js");
const { DialogController } = await import("../mods/booastrum-queue/dialogs.js");
const { default: BooastrumQueue, guessInitialContext, resolveTopBarMode } = await import("../mods/booastrum-queue/main.js");
const { resolveContext, normalizeProject } = await import("../mods/booastrum-queue/store.js");

function collectNodes(root, predicate, out = []) {
  if (!root || typeof root !== "object") return out;
  if (predicate(root)) out.push(root);
  if (Array.isArray(root._children)) {
    for (const c of root._children) collectNodes(c, predicate, out);
  }
  return out;
}

function collectText(root, out = []) {
  if (typeof root === "string") {
    out.push(root);
  } else if (root && typeof root === "object" && Array.isArray(root._children)) {
    for (const c of root._children) collectText(c, out);
  }
  return out;
}

test("tonenote_tokens: hex-only palettes, legacy theme bridge, formatCardDisplayId, and pending tone", () => {
  for (const mode of ["light", "dark"]) {
    const p = tokens.PALETTES[mode];
    for (const [k, v] of Object.entries(p)) {
      if (typeof v === "string" && k !== "mode") {
        assert.ok(!v.includes("rgba("), `${mode}.${k} must not use rgba(): ${v}`);
        assert.match(v, /^#[0-9a-fA-F]{3,8}$/, `${mode}.${k} must be hex color: ${v}`);
      }
    }
    const bridged = tokens.createToneNoteTheme(mode);
    for (const legacyKey of [
      "background", "canvas", "surface", "chrome", "raised", "popover",
      "selected", "hover", "border", "input", "foreground", "muted", "dim",
      "accent", "accent_foreground", "solid", "solid_foreground",
      "working", "blocked", "done", "idle", "ansi1", "ansi2", "ansi3", "ansi5",
    ]) {
      assert.equal(typeof bridged[legacyKey], "string", `${mode} missing legacy key ${legacyKey}`);
    }
    assert.equal(tokens.stepToneColor("pending", bridged), bridged.inkFaint);
    assert.equal(tokens.stepToneColor(undefined, bridged), bridged.inkFaint);
  }

  assert.equal(tokens.resolveEffectiveTheme("light", "dark"), "light");
  assert.equal(tokens.resolveEffectiveTheme("dark", "light"), "dark");
  assert.equal(tokens.resolveEffectiveTheme("auto", "dark"), "dark");
  assert.equal(tokens.resolveEffectiveTheme("auto", "", "#161513"), "dark");
  assert.equal(tokens.resolveEffectiveTheme("auto", "", "#E9E4DB"), "light");

  assert.deepEqual(tokens.resolveFontStack(["Instrument Sans", "IBM Plex Mono"]), {
    ui: "Instrument Sans",
    mono: "IBM Plex Mono",
  });

  assert.equal(tokens.formatCardDisplayId("tn-12", null, 12), "tn-12");
  assert.equal(tokens.formatCardDisplayId("tn-12", "7", 12), "tn-12 · #7");
  const ellipsized = tokens.formatCardDisplayId("booastrum-very-long-bead-id", "42", 12);
  assert.ok(ellipsized.startsWith("…"));
  assert.ok(ellipsized.endsWith("#42"));
  assert.equal(ellipsized.length, 12);
});

test("rounded_paths: computeTopRailPoints stays inside rounded corners for all lane widths and drawer", () => {
  for (const [w, r, h] of [[270, 13, 2], [302, 13, 2], [334, 13, 3], [DRAWER_WIDTH - 2, 13, 2]]) {
    const pts = computeTopRailPoints(w, r, h, 12);
    assert.ok(pts.length >= 6);
    const first = pts[0];
    const last = pts[pts.length - 1];
    assert.ok(Math.hypot(first[0] - last[0], first[1] - last[1]) < 1e-6);
    for (const [x, y] of pts) {
      assert.ok(x >= -1e-6 && x <= w + 1e-6, `x out of bounds: ${x} for w=${w}`);
      assert.ok(y >= -1e-6 && y <= h + 1e-6, `y out of bounds: ${y} for h=${h}`);
      if (x < r && y < r) {
        assert.ok((x - r) ** 2 + (y - r) ** 2 <= r ** 2 + 1e-6, `top-left arc violation (${x}, ${y})`);
      }
      if (x > w - r && y < r) {
        assert.ok((x - (w - r)) ** 2 + (y - r) ** 2 <= r ** 2 + 1e-6, `top-right arc violation (${x}, ${y})`);
      }
    }
  }
});

test("assets: dual-layer M3 idle stamp and ToneNote icons exist in booastrum-queue", () => {
  for (const rel of [
    "assets/m3-stamp-ink.svg",
    "assets/m3-stamp-star.svg",
    "assets/m3-stamp-light.svg",
    "assets/m3-stamp-dark.svg",
    "assets/layer-skyline.svg",
    "assets/layer-sparkles.svg",
    "assets/layer-left.svg",
    "assets/layer-right.svg",
    "assets/layer-center.svg",
    "assets/icons/copy.svg",
    "assets/icons/sun.svg",
    "assets/icons/moon.svg",
  ]) {
    const full = path.join(MOD_DIR, rel);
    assert.ok(fs.existsSync(full), `missing asset ${rel}`);
    assert.ok(fs.statSync(full).size > 50, `empty asset ${rel}`);
  }
});

test("BoardController: renders ToneNote concentric lanes, painted top rails, leading ellipsis, and actions", () => {
  const painted = [];
  globalThis.window = {
    paint_path: (p, bg) => {
      painted.push({ p, bg });
      return {
        absolute() { return this; },
        top() { return this; },
        left() { return this; },
        w() { return this; },
        h() { return this; },
      };
    },
  };
  try {
    const t = tokens.createToneNoteTheme("light");
    const board = new BoardController(null, { mode: "booastrum" });
    const tabsCtrl = new GlassTabsController();
    const mkItem = (id, col, extra = {}) => ({
      id,
      rawId: id,
      beadId: id,
      title: `Task ${id}`,
      priority: 1,
      column: col,
      issueType: "feature",
      labels: [],
      blockedBy: [],
      steps: [],
      ...extra,
    });
    const queue = {
      envs: [{ name: "local", maxRunning: 2, runningWorkSteps: 1 }],
      items: [
        mkItem("very-long-bead-id-001", "ready"),
        mkItem("tn-run-1", "running", {
          taskId: "9",
          taskStatus: "active",
          hasRunningStep: true,
          steps: [{ stepId: "work", status: "running" }, { stepId: "verify", status: "pending" }],
          currentStep: { stepId: "work", status: "running" },
        }),
        mkItem("tn-act-1", "action", {
          taskId: "10",
          taskStatus: "active",
          actionReason: "waiting_approval",
          waitingStep: { stepId: "gate" },
        }),
      ],
      columns: {
        ready: [mkItem("very-long-bead-id-001", "ready")],
        queue: [],
        running: [mkItem("tn-run-1", "running", { taskId: "9", taskStatus: "active", hasRunningStep: true, steps: [{ stepId: "work", status: "running" }, { stepId: "verify", status: "pending" }], currentStep: { stepId: "work", status: "running" } })],
        action: [mkItem("tn-act-1", "action", { taskId: "10", taskStatus: "active", actionReason: "waiting_approval", waitingStep: { stepId: "gate" } })],
        review: [],
        closed: [],
      },
      bdAvailable: true,
    };
    const actions = { isBusy: () => false };

    for (const density of ["compact", "default", "spacious"]) {
      painted.length = 0;
      const tree = board.render({
        queue,
        selectedId: "tn-run-1",
        actions,
        onOpenDialog: () => {},
        palette: t,
        density,
        fonts: { ui: "Instrument Sans", mono: "IBM Plex Mono" },
        tabsCtrl,
        onChangeDensity: () => {},
      });
      const laneRun = collectNodes(tree, (n) => n._id === "col-booastrum-running")[0];
      assert.ok(laneRun, `${density}: running lane missing`);
      assert.equal(laneRun._rounded, 14);
      assert.equal(laneRun._w, tokens.DENSITY_TOKENS[density].laneWidth);
      assert.ok(painted.length >= 3, `${density}: expected running + action hazard rails painted`);
      assert.ok(collectNodes(tree, (n) => n._id === "act-q-very-long-bead-id-001").length === 1);
      assert.ok(collectNodes(tree, (n) => n._id === "act-app-tn-act-1").length === 1);
      const texts = collectText(tree);
      assert.ok(texts.some((s) => s.startsWith("…")), `${density}: expected leading-ellipsis card ID`);
    }
  } finally {
    delete globalThis.window;
  }
});

test("InspectorController: floating dark drawer uses left spring, explicit TextView colors, pending contrast, and legacy fallback", () => {
  const darkT = tokens.createToneNoteTheme("dark");
  const insp = new InspectorController(null);
  const item = {
    id: "tn-dark-1",
    rawId: "tn-dark-1",
    beadId: "tn-dark-1",
    taskId: "42",
    title: "Dark mode drawer check",
    priority: 1,
    bdStatus: "in_progress",
    taskStatus: "active",
    column: "running",
    env: "local",
    hcAddress: "local:pane-1",
    body: "Sample **description** text",
    notes: "Sample note text",
    labels: [],
    blockedBy: [],
    steps: [
      { step_id: "build", kind: "work", status: "running", detail: "Running build" },
      { step_id: "verify", kind: "verify", status: "pending" },
    ],
  };
  insp.hcTail = "all green";
  insp.hcAddress = "local:pane-1";

  const floatingTree = insp.render({
    item,
    open: true,
    palette: darkT,
    fonts: { ui: "Instrument Sans", mono: "IBM Plex Mono" },
    detail: { summary: "Summary text", events: [{ id: 1, kind: "step_start", detail: "Event detail" }] },
    actions: { isBusy: () => false },
    onClose: () => {},
  });

  const anchor = collectNodes(floatingTree, (n) => n._id === "detail-drawer-anchor")[0];
  const shell = collectNodes(floatingTree, (n) => n._id === "detail-drawer-shell")[0];
  assert.ok(anchor && shell);
  assert.equal(anchor._w, 0);
  assert.equal(shell._w, DRAWER_WIDTH);
  assert.equal(shell._left, -(DRAWER_WIDTH + 8));
  assert.ok(!shell._springs.some((s) => s.prop === "right"));

  const textViews = collectNodes(floatingTree, (n) => String(n.kind).startsWith("TextView."));
  assert.ok(textViews.length >= 4);
  for (const tv of textViews) {
    assert.ok(tv._textColor, `${tv._id} missing explicit text_color`);
    assert.notEqual(tv._textColor.toLowerCase(), "#000000");
  }
  const termView = textViews.find((tv) => tv._id === "insp-hc-tail-tn-dark-1");
  assert.equal(termView?._textColor, darkT.terminalInk);

  const pendingStep = collectNodes(floatingTree, (n) => n._id === "insp-step-verify")[0];
  const pendingBadge = collectNodes(pendingStep, (n) => n._bg === darkT.chipBg && n._borderColor === darkT.borderStrong && n._textColor === darkT.inkSecondary)[0];
  assert.ok(pendingBadge, "pending step badge should use high-contrast ToneNote chip tokens");

  // Legacy fallback (no palette passed) stays non-floating
  const legacyTree = insp.render({ item, actions: { isBusy: () => false } });
  assert.equal(legacyTree._id, "inspector-drawer");
});

test("DepsController: renders deps and mirror modes with ToneNote palette", () => {
  const t = tokens.createToneNoteTheme("light");
  const deps = new DepsController(null);
  const queue = {
    epics: [{ id: "tn-ep-1", rawId: "tn-ep-1", title: "Demo Epic", issueType: "epic", children: [{ id: "tn-1", bdStatus: "closed" }, { id: "tn-2", bdStatus: "open" }] }],
    items: [
      { id: "tn-ep-1", rawId: "tn-ep-1", beadId: "tn-ep-1", title: "Demo Epic", issueType: "epic", bdStatus: "open", blockedBy: [] },
      { id: "tn-1", rawId: "tn-1", beadId: "tn-1", title: "First", bdStatus: "closed", column: "closed", blockedBy: [] },
      { id: "tn-2", rawId: "tn-2", beadId: "tn-2", title: "Second", bdStatus: "open", column: "blocked", blockedBy: ["tn-1"] },
    ],
    mirrorIntegrations: [{ group_id: "g-1", target_branch: "feat/demo", status: "done", commit_sha: "abcdef12", detail: "ok" }],
    events: [{ id: 1, task_id: "t-1", step_id: "work", kind: "done", detail: "finished", created_at: "2026-12-21T00:00:00Z" }],
  };
  const depsTree = deps.render({ queue, mode: "deps", palette: t, fonts: { ui: "Instrument Sans", mono: "IBM Plex Mono" } });
  assert.equal(depsTree._id, "deps-root");
  const mirrorTree = deps.render({ queue, mode: "mirror", palette: t, fonts: { ui: "Instrument Sans", mono: "IBM Plex Mono" } });
  assert.equal(mirrorTree._id, "mirror-events-root");
});

test("store.resolveContext: honors single-project props.projects override over projects.json activeProject", async () => {
  globalThis.__tnReadTextFile = async (p) => {
    if (String(p).endsWith("projects.json")) {
      return JSON.stringify({
        version: 1,
        activeProject: "real-prod",
        projects: [{ id: "real-prod", name: "Real Prod", repo: "/real/prod", db: "/real/prod/.booastrum/booastrum.db" }],
      });
    }
    return null;
  };
  try {
    const ctx = await resolveContext({
      projects: [{
        id: "tn-demo",
        name: "ToneNote Demo",
        repo: "/tmp/tn-demo",
        db: "/tmp/tn-demo/.booastrum/booastrum.db",
        bdDir: "/tmp/tn-demo/.beads",
        config: "/tmp/tn-demo/booastrum.toml",
        formulasDir: "/tmp/tn-demo/formulas",
      }],
    });
    assert.equal(ctx.projectId, "tn-demo");
    assert.equal(ctx.repo, "/tmp/tn-demo");
    assert.equal(ctx.source, "props");
  } finally {
    delete globalThis.__tnReadTextFile;
  }
});

function relLuminance(hex) {
  const clean = hex.replace("#", "").slice(0, 6);
  const channels = [0, 2, 4].map((i) => {
    const srgb = parseInt(clean.slice(i, i + 2), 16) / 255;
    return srgb <= 0.03928 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function contrastRatio(hexA, hexB) {
  const la = relLuminance(hexA);
  const lb = relLuminance(hexB);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

test("paint_path receiver: brand.js, board.js, and inspector.js invoke window.paint_path with window as this", () => {
  const receivers = [];
  const fakeWin = {
    paint_path(p, bg) {
      assert.equal(this, fakeWin, "paint_path must be called with host window as receiver");
      receivers.push({ thisRef: this, p, bg });
      return {
        absolute() { return this; },
        top() { return this; },
        left() { return this; },
        w() { return this; },
        h() { return this; },
      };
    },
  };
  globalThis.window = fakeWin;
  try {
    const light = tokens.createToneNoteTheme("light");
    const brand = new BrandController();
    brand.playing = true;
    brand.elapsedSec = 0.5;
    renderBrandLockup(brand, light, { size: 32, uiFont: "Instrument Sans" });
    const brandCalls = receivers.length;
    assert.ok(brandCalls >= 1, "brand.js playing frame must invoke window.paint_path");

    const board = new BoardController(null, { mode: "booastrum" });
    board.render({
      queue: {
        envs: [],
        items: [],
        columns: { ready: [], queue: [], running: [], action: [], review: [], closed: [] },
        bdAvailable: true,
      },
      actions: { isBusy: () => false },
      onOpenDialog: () => {},
      palette: light,
    });
    const boardCalls = receivers.length - brandCalls;
    assert.ok(boardCalls >= 3, "board.js must invoke window.paint_path for running and action rails");

    const insp = new InspectorController(null);
    insp.render({
      item: { id: "tn-1", rawId: "tn-1", title: "Receiver test", labels: [], blockedBy: [], steps: [] },
      open: true,
      palette: light,
      actions: { isBusy: () => false },
      onClose: () => {},
    });
    const inspCalls = receivers.length - brandCalls - boardCalls;
    assert.equal(inspCalls, 1, "inspector.js must invoke window.paint_path for drawer top rail");
    assert.ok(receivers.every((r) => r.thisRef === fakeWin));
  } finally {
    delete globalThis.window;
  }
});

test("storage & dialogs: globalThis/window localStorage compatibility, themePref passthrough, and dark primary contrast", () => {
  for (const mode of ["light", "dark"]) {
    const p = tokens.PALETTES[mode];
    const fgContrast = contrastRatio(p.primary, p.inkOnPrimary);
    assert.ok(fgContrast >= 7, `${mode} primary text contrast too low: ${fgContrast.toFixed(2)}`);
    for (const surface of [p.bg, p.bgSurface, p.bgElevated]) {
      const btnContrast = contrastRatio(p.primary, surface);
      assert.ok(btnContrast >= 4.5, `${mode} primary vs surface contrast too low: ${btnContrast.toFixed(2)}`);
    }
  }

  const mkMemStorage = () => {
    const map = new Map();
    return {
      getItem: (k) => (map.has(k) ? map.get(k) : null),
      setItem: (k, v) => map.set(k, String(v)),
      removeItem: (k) => map.delete(k),
    };
  };

  // Case 1: only globalThis.localStorage (no window.localStorage)
  const prevLS = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  const mem1 = mkMemStorage();
  Object.defineProperty(globalThis, "localStorage", { value: mem1, configurable: true, writable: true });
  delete globalThis.window;
  try {
    tokens.saveThemePref("dark");
    tokens.saveDensityPref("compact");
    assert.equal(tokens.readSavedThemePref("auto"), "dark");
    assert.equal(tokens.readSavedDensityPref("default"), "compact");

    // Reopen BooastrumQueue reads persisted prefs
    const view = new BooastrumQueue();
    view.init({}, { focus_handle: () => ({ focus() {} }) });
    assert.equal(view.themePref, "dark");
    assert.equal(view.density, "compact");

    // Dialog receives explicit themePref passthrough overriding storage ("light" over saved "dark")
    const dlgCx = {
      focus_handle: () => ({ focus() {} }),
      timer: { after: () => ({ cancel() {} }), every: () => ({ cancel() {} }) },
    };
    globalThis.__tnProps = { dialogType: "create", themePref: "light" };
    const dlg = new DialogController({ dialogType: "create", themePref: "light" }, dlgCx);
    const lightTree = dlg.render({});
    assert.equal(lightTree._bg, tokens.PALETTES.light.bgElevated);

    // Dark dialog renders high-contrast primary button (#F5F0E6 / #161513)
    globalThis.__tnProps = { dialogType: "create", themePref: "dark" };
    const darkDlg = new DialogController({ dialogType: "create", themePref: "dark" }, dlgCx);
    const darkTree = darkDlg.render({});
    assert.equal(darkTree._bg, tokens.PALETTES.dark.bgElevated);
    const confirmBtn = collectNodes(darkTree, (n) => n._id === "dlg-confirm")[0];
    assert.equal(confirmBtn._bg, tokens.PALETTES.dark.primary);
    assert.equal(confirmBtn._textColor, tokens.PALETTES.dark.inkOnPrimary);
  } finally {
    delete globalThis.__tnProps;
    if (prevLS) Object.defineProperty(globalThis, "localStorage", prevLS);
    else delete globalThis.localStorage;
  }

  // Case 2: only window.localStorage (no globalThis.localStorage)
  const mem2 = mkMemStorage();
  Object.defineProperty(globalThis, "localStorage", { value: undefined, configurable: true, writable: true });
  globalThis.window = { localStorage: mem2 };
  try {
    tokens.saveThemePref("light");
    tokens.saveDensityPref("spacious");
    assert.equal(tokens.readSavedThemePref("auto"), "light");
    assert.equal(tokens.readSavedDensityPref("default"), "spacious");
  } finally {
    delete globalThis.window;
    if (prevLS) Object.defineProperty(globalThis, "localStorage", prevLS);
    else delete globalThis.localStorage;
  }
});

test("main.js handleKeyDown: does not swallow m/d/r/1-4 when deps.eventInputFocused is true", () => {
  const view = new BooastrumQueue();
  view.init({}, { focus_handle: () => ({ focus() {} }) });
  view.tab = "mirror";
  view.themePref = "light";
  view.density = "default";
  view.deps.eventInputFocused = true;
  let blurred = false;
  let focused = false;
  view.deps.eventFilterInput = { blur: () => { blurred = true; }, focus: () => { focused = true; } };
  view.handle = { focus: () => { focused = true; } };
  const cx = { stop_propagation() {}, notify() {} };

  for (const key of ["m", "d", "r", "t", "n", "1", "2", "3", "4"]) {
    view.handleKeyDown({ key }, cx);
  }
  assert.equal(view.themePref, "light");
  assert.equal(view.density, "default");
  assert.equal(view.tab, "mirror");

  view.handleKeyDown({ key: "escape" }, cx);
  assert.equal(blurred, true);
  assert.equal(focused, true);
});

test("guessInitialContext + normalizeProject: snake_case props.projects[0] aliases isolate frame 1", () => {
  const mem = new Map();
  const prevLS = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", {
    value: {
      getItem: (k) => (mem.has(k) ? mem.get(k) : null),
      setItem: (k, v) => mem.set(k, String(v)),
    },
    configurable: true,
    writable: true,
  });
  try {
    // Seed an unrelated persisted active project mirror + history
    mem.set("booastrum.activeProject.v1", JSON.stringify({ id: "other", repo: "/real/other", db: "/real/other/.booastrum/booastrum.db" }));
    mem.set("booastrum.repoHistory.v1", JSON.stringify([{ repo: "/real/hist", db: "/real/hist/.booastrum/booastrum.db" }]));

    const normalized = normalizeProject({
      id: "snake-proj",
      root: "/tmp/snake-demo",
      db_path: "/tmp/snake-demo/.booastrum/demo.db",
      config_path: "/tmp/snake-demo/booastrum.toml",
      bd_dir: "/tmp/snake-demo/.beads",
      formulas_dir: "/tmp/snake-demo/formulas",
    });
    assert.equal(normalized.repo, "/tmp/snake-demo");
    assert.equal(normalized.db, "/tmp/snake-demo/.booastrum/demo.db");
    assert.equal(normalized.config, "/tmp/snake-demo/booastrum.toml");
    assert.equal(normalized.bdDir, "/tmp/snake-demo/.beads");
    assert.equal(normalized.formulasDir, "/tmp/snake-demo/formulas");
    assert.equal(normalized.name, "snake-demo");

    const ctx = guessInitialContext({
      projects: [{
        id: "snake-proj",
        root: "/tmp/snake-demo",
        db_path: "/tmp/snake-demo/.booastrum/demo.db",
        config_path: "/tmp/snake-demo/booastrum.toml",
      }],
    }, { repo: "/stale/override" });
    assert.equal(ctx.projectId, "snake-proj");
    assert.equal(ctx.repo, "/tmp/snake-demo");
    assert.equal(ctx.db, "/tmp/snake-demo/.booastrum/demo.db");
    assert.equal(ctx.config, "/tmp/snake-demo/booastrum.toml");
    assert.equal(ctx.source, "props");

    // Empty/invalid projects[0] must NOT fall back to unrelated mirror/history
    assert.equal(guessInitialContext({ projects: [{}] }, null), null);
  } finally {
    if (prevLS) Object.defineProperty(globalThis, "localStorage", prevLS);
    else delete globalThis.localStorage;
  }
});

test("narrow responsiveness: top-bar modes, adaptive drawer width, explicit Close button, and view-switch auto-close", () => {
  assert.equal(resolveTopBarMode(520), "narrow");
  assert.equal(resolveTopBarMode(639), "narrow");
  assert.equal(resolveTopBarMode(640), "compact");
  assert.equal(resolveTopBarMode(700), "compact");
  assert.equal(resolveTopBarMode(1060), "compact");
  assert.equal(resolveTopBarMode(1200), "compact");
  assert.equal(resolveTopBarMode(1279), "compact");
  assert.equal(resolveTopBarMode(1280), "wide");
  assert.equal(resolveTopBarMode(1360), "wide");
  assert.ok(computeFloatingDrawerWidth(520) <= 496 && computeFloatingDrawerWidth(520) >= 280);
  assert.ok(computeFloatingDrawerWidth(700) <= 420);
  assert.equal(computeFloatingDrawerWidth(1200), 448);

  const t = tokens.createToneNoteTheme("dark");
  const view = new BooastrumQueue();
  view.init({}, { focus_handle: () => ({ focus() {} }) });
  view.themePref = "dark";
  view.tab = "queue";
  view.ctx = {
    repo: "/tmp/very-long-workspace-project-name-for-boundary-check",
    projectName: "very-long-workspace-project-name-for-boundary-check",
    db: "/tmp/very-long-workspace-project-name-for-boundary-check/.booastrum/booastrum.db",
  };
  view.queue = {
    runner: { active: true, pid: 12345 },
    items: [
      { id: "tn-clean-1", project: "very-long-workspace-project-name-for-boundary-check", pendingCleanup: true, pendingCleanupCount: 12 },
    ],
  };

  for (const w of [520, 700, 1060, 1200, 1279, 1280, 1360]) {
    const bar = view.renderTopBar(t, w);
    const expectedId = w >= 1280 ? "topbar-wide" : "topbar-compact";
    assert.equal(bar._id, expectedId, `width ${w}: expected ${expectedId}`);
    for (const id of [
      "project-picker",
      "main-tabs",
      "tab-beads",
      "tab-queue",
      "tab-deps",
      "tab-mirror",
      "btn-new-wip",
      "btn-new-bead",
      "btn-tick",
      "btn-clean",
      "btn-refresh",
      "btn-theme-toggle",
    ]) {
      assert.equal(collectNodes(bar, (n) => n._id === id).length, 1, `width ${w}: missing ${id}`);
    }
    const cleanBtn = collectNodes(bar, (n) => n._id === "btn-clean")[0];
    assert.ok(collectText(cleanBtn).includes("12"), `width ${w}: missing cleanup badge 12`);
  }

  // Explicit Close button on floating drawer
  const insp = new InspectorController(null);
  const drawer = insp.render({
    item: { id: "tn-1", rawId: "tn-1", title: "Close check", labels: [], blockedBy: [], steps: [] },
    open: true,
    palette: t,
    paneWidth: 700,
    actions: { isBusy: () => false },
    onClose: () => {},
  });
  const shell = collectNodes(drawer, (n) => n._id === "detail-drawer-shell")[0];
  assert.equal(shell._w, computeFloatingDrawerWidth(700));
  const closeBtn = collectNodes(drawer, (n) => n._id === "insp-close")[0];
  assert.ok(closeBtn);
  assert.ok(collectText(closeBtn).includes("Close"));

  // Switching tab closes open drawer so Mirror & Events table is never obscured
  view.selectedId = "tn-1";
  view.setTab("mirror", { notify() {} });
  assert.equal(view.selectedId, null);
  assert.equal(view.tab, "mirror");
});

test("openDialog forwards active themePref into overlay props", () => {
  globalThis.__tnOverlays = [];
  try {
    const view = new BooastrumQueue();
    view.init({}, { focus_handle: () => ({ focus() {} }) });
    view.themePref = "dark";
    view.openDialog("create");
    assert.equal(globalThis.__tnOverlays.length, 1);
    assert.equal(globalThis.__tnOverlays[0].props.themePref, "dark");
  } finally {
    delete globalThis.__tnOverlays;
  }
});
