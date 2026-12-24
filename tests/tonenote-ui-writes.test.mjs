import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFile, execFileSync } from "node:child_process";
import { promisify } from "node:util";
import { registerHooks } from "node:module";
import { DatabaseSync } from "node:sqlite";

const execFileAsync = promisify(execFile);

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "herdr") return { url: "herdr:tn-ui-writes-mock", shortCircuit: true };
    if (specifier === "gpui-kit") return { url: "gpui-kit:tn-ui-writes-mock", shortCircuit: true };
    if (specifier === "gpui-base") return { url: "gpui-base:tn-ui-writes-mock", shortCircuit: true };
    if (specifier === "fs/promises") return { url: "fs-promises:tn-ui-writes-mock", shortCircuit: true };
    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    if (url === "fs-promises:tn-ui-writes-mock") {
      return {
        format: "module",
        source: `
          export const exists = async (p) => Boolean(globalThis.__tnUIExists?.(p));
          export const readFile = async (p) => { throw new Error("not mocked: " + p); };
          export const writeFile = async () => {};
          export const mkdir = async () => {};
          export const stat = async () => { throw new Error("not mocked"); };
        `,
        shortCircuit: true,
      };
    }
    if (url === "herdr:tn-ui-writes-mock") {
      return {
        format: "module",
        source: `
          export const exec = async (cmd, args, opts = {}) => globalThis.__tnUIExec(cmd, args, opts);
          export const hc = async () => ({ code: 0, stdout: "", stderr: "" });
          export const checking = () => false;
          export const home = () => globalThis.__tnUIHome || "/tmp";
          export const focused = () => null;
          export const panes = () => [];
          export const spaces = () => [];
          export const agents = () => [];
          export const terminals = () => [];
          export const readTextFile = async () => null;
          export const exists = async (p) => Boolean(globalThis.__tnUIExists?.(p));
          export const notify = (msg) => { globalThis.__tnUINotifies?.push(msg); };
          export const run = () => null;
          export const settings = () => ({ font_family: "IBM Plex Mono", zoom: 1 });
          export const fonts = () => ["Instrument Sans", "IBM Plex Mono"];
          export const props = () => globalThis.__tnUIProps || {};
          export const setShared = (k, v) => { globalThis.__tnUIShared?.push({ k, v }); };
          export const closeOverlay = () => { globalThis.__tnUIClosed = (globalThis.__tnUIClosed || 0) + 1; };
          export const pickFolder = async () => null;
          export const theme = () => ({
            background: "#161513", surface: "#24221E", chrome: "#161513", raised: "#2E2B26",
            popover: "#2E2B26", selected: "#F23B001F", hover: "#302C27", border: "#34302A",
            input: "#615A4F", foreground: "#F5F0E6", muted: "#AEA698", dim: "#958D80",
            accent: "#F23B00", accent_foreground: "#FFFEF5", solid: "#F5F0E6", solid_foreground: "#161513",
            working: "#9CA6B2", blocked: "#F09A3E", done: "#A78BFA", idle: "#958D80",
            ansi1: "#F2573D", ansi2: "#55B886", ansi3: "#F09A3E", ansi5: "#A78BFA",
          });
        `,
        shortCircuit: true,
      };
    }
    if (url === "gpui-kit:tn-ui-writes-mock" || url === "gpui-base:tn-ui-writes-mock") {
      return {
        format: "module",
        source: `
          function makeEl(kind, initialId = null, extra = {}) {
            const node = { kind, _id: initialId, _children: [], _onClick: null, _disabled: false, ...extra };
            const proxy = new Proxy(node, {
              get(target, prop) {
                if (prop in target) return target[prop];
                if (prop === "id") return (v) => { target._id = v; return proxy; };
                if (prop === "child") return (c) => { if (c !== null && c !== undefined) target._children.push(c); return proxy; };
                if (prop === "children") return (list) => { if (Array.isArray(list)) for (const c of list) if (c !== null && c !== undefined) target._children.push(c); return proxy; };
                if (prop === "when") return (cond, fn) => (cond && typeof fn === "function" ? fn(proxy) || proxy : proxy);
                if (prop === "on_click") return (fn) => { target._onClick = fn; return proxy; };
                if (prop === "disabled") return (v) => { target._disabled = Boolean(v); return proxy; };
                return () => proxy;
              },
            });
            return proxy;
          }
          function makeInputState(opts = {}) {
            return { _opts: opts, _val: opts.default_value || "", value() { return this._val; }, set_value(v) { this._val = String(v ?? ""); }, on() {}, focus() {}, blur() {} };
          }
          export class View {}
          export const div = (id) => makeEl("div", id);
          export const svg = (p) => makeEl("svg", null, { _path: p });
          export const list = (id, count, keyFn, renderFn) => makeEl("list", id);
          export const h_flex = () => makeEl("h_flex");
          export const v_flex = () => makeEl("v_flex");
          export const Button = { new: (id) => makeEl("Button", id) };
          export const Checkbox = { new: (id) => makeEl("Checkbox", id) };
          export const Input = { new: (state) => makeEl("Input", null, { state }) };
          export const InputState = { new: makeInputState };
          export const Textarea = { new: (state) => makeEl("Textarea", null, { state }) };
          export const TextareaState = { new: makeInputState };
          export const Popup = { new: (id, trigger) => makeEl("Popup", id, { _trigger: trigger }) };
          export const Select = { new: (id) => makeEl("Select", id) };
          export const Switch = { new: (id) => makeEl("Switch", id) };
          export const Tabs = { new: (id) => makeEl("Tabs", id) };
          export const Tab = { new: (id) => makeEl("Tab", id) };
          export const Progress = { new: (id) => makeEl("Progress", id) };
          export const ProgressTrack = { new: () => makeEl("ProgressTrack") };
          export const ProgressIndicator = { new: () => makeEl("ProgressIndicator") };
          export const ScrollHandle = { new: () => ({ scroll_to_item() {}, offset: () => ({ x: 0, y: 0 }) }) };
          export const Scrollbar = { vertical: (id) => makeEl("Scrollbar", id) };
          export const TextView = { html: (id) => makeEl("TextView.html", id), markdown: (id) => makeEl("TextView.markdown", id) };
        `,
        shortCircuit: true,
      };
    }
    return nextLoad(url, context);
  },
});

const { createActions } = await import("../mods/booastrum-queue/actions.js");
const { DialogController } = await import("../mods/booastrum-queue/dialogs.js");
const { InspectorController } = await import("../mods/booastrum-queue/inspector.js");
const { BoardController } = await import("../mods/booastrum-queue/board.js");
const tokens = await import("../mods/booastrum-queue/tonenote_tokens.js");

function findById(root, id) {
  if (!root || typeof root !== "object") return null;
  if (root._id === id) return root;
  if (Array.isArray(root._children)) {
    for (const c of root._children) {
      const hit = findById(c, id);
      if (hit) return hit;
    }
  }
  return null;
}

test("UI/action-layer writes: DialogController, InspectorController, and BoardController buttons mutate isolated bd & booastrum DB", async (t) => {
  const resources = new AsyncDisposableStack();
  t.after(() => resources.disposeAsync());

  const tmpDir = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), "tn-ui-writes-"));
  resources.defer(() => fs.rmSync(tmpDir, { recursive: true, force: true }));

  const repoDir = path.join(tmpDir, "fixture");
  const dbDir = path.join(repoDir, ".booastrum");
  const dbPath = path.join(dbDir, "booastrum.db");
  const cfgPath = path.join(repoDir, "booastrum.toml");
  const formulasDir = path.join(repoDir, "formulas");
  fs.mkdirSync(dbDir, { recursive: true });
  fs.mkdirSync(formulasDir, { recursive: true });
  fs.writeFileSync(cfgPath, 'default_env = "local"\n[bd]\ndir = ".beads"\nformulas_dir = "formulas"\n[env.local]\nmax_running = 2\n');

  let bdBin = "bd";
  try {
    bdBin = execFileSync("mise", ["which", "bd"], { encoding: "utf8" }).trim() || "bd";
  } catch {
    bdBin = "bd";
  }
  const env = {
    ...process.env,
    HOME: tmpDir,
    TMPDIR: tmpDir,
    BD_NON_INTERACTIVE: "1",
    BEADS_DIR: path.join(repoDir, ".beads"),
    BOOASTRUM_HOME: dbDir,
    BOOASTRUM_BD_BIN: bdBin,
    BOOASTRUM_T3_BIN: "none",
    BOOASTRUM_HERDR_BIN: "none",
    BOOASTRUM_HERDR_APP_BIN: "none",
  };
  const prefix = `t${Date.now().toString(36).slice(-4)}`;
  execFileSync("git", ["init", "-b", "main"], { cwd: repoDir, env });
  execFileSync(bdBin, ["init", "--prefix", prefix, "--database", prefix, "--non-interactive", "--stealth"], { cwd: repoDir, env });
  execFileSync("booastrum", ["list", "--db", dbPath, "--json"], { cwd: repoDir, env });

  const db = new DatabaseSync(dbPath);
  resources.defer(() => {
    try {
      const stateFile = `${dbPath}.runner.json`;
      if (fs.existsSync(stateFile)) {
        const st = JSON.parse(fs.readFileSync(stateFile, "utf8"));
        if (st?.pid) process.kill(st.pid, "SIGTERM");
      }
    } catch {
      // Ignore already exited test runner.
    }
    db.close();
  });
  db.exec(`
    INSERT INTO tasks (id, title, body, formula_name, formula_text, status, resolved_env, project, vars_json, created_at, updated_at)
    VALUES ('t-gate-1', 'Gate Task', '', 'demo', '', 'active', 'local', 'tn-fixture', '{}', '2026-12-21T00:00:00Z', '2026-12-21T00:00:00Z');
    INSERT INTO steps (task_id, step_id, ordinal, kind, status, max_attempts, max_rounds, created_at, updated_at)
    VALUES ('t-gate-1', 'gate', 0, 'gate', 'waiting_approval', 1, 1, '2026-12-21T00:00:00Z', '2026-12-21T00:00:00Z');
  `);

  const ctx = {
    projectId: "tn-fixture",
    repo: repoDir,
    db: dbPath,
    bdDir: path.join(repoDir, ".beads"),
    config: cfgPath,
    formulasDir,
  };

  let refreshedCount = 0;
  globalThis.__tnUIHome = tmpDir;
  globalThis.__tnUIExists = (p) => fs.existsSync(p);
  globalThis.__tnUIShared = [];
  globalThis.__tnUINotifies = [];
  globalThis.__tnUIClosed = 0;
  const execLog = [];
  globalThis.__tnUIExec = async (cmd, args, opts = {}) => {
    const resolvedCmd = cmd === "bd" ? bdBin : cmd;
    execLog.push(`${resolvedCmd} ${args.join(" ")}`);
    try {
      const { stdout, stderr } = await execFileAsync(resolvedCmd, args, {
        cwd: opts.cwd || repoDir,
        env: { ...env, ...(opts.env || {}) },
        timeout: opts.timeout || 20000,
      });
      return { code: 0, stdout, stderr };
    } catch (err) {
      execLog.push(`ERR(${err.code}): ${err.stderr || err.message}`);
      return {
        code: typeof err.code === "number" ? err.code : 1,
        stdout: err.stdout || "",
        stderr: err.stderr || err.message || "",
      };
    }
  };
  resources.defer(() => {
    delete globalThis.__tnUIHome;
    delete globalThis.__tnUIExists;
    delete globalThis.__tnUIShared;
    delete globalThis.__tnUINotifies;
    delete globalThis.__tnUIClosed;
    delete globalThis.__tnUIExec;
    delete globalThis.__tnUIProps;
  });

  const cx = {
    focus_handle: () => ({ focus() {} }),
    notify() {},
    stop_propagation() {},
    write_to_clipboard() {},
    spawn(fn) { return Promise.resolve().then(() => fn(cx)); },
    timer: { after: () => ({ cancel() {} }), every: () => ({ cancel() {} }) },
  };
  const actions = createActions({
    getCtx: () => ctx,
    onRefresh: () => { refreshedCount += 1; },
  });

  const showBead = (id) => {
    const out = JSON.parse(execFileSync(bdBin, ["show", id, "--json"], { cwd: repoDir, env, encoding: "utf8" }));
    return Array.isArray(out) ? out[0] : out;
  };
  const listBeads = () => JSON.parse(execFileSync(bdBin, ["list", "--all", "--json"], { cwd: repoDir, env, encoding: "utf8" }));

  // 1. DialogController("create") button click creates real bead in isolated .beads
  globalThis.__tnUIProps = { dialogType: "create", themePref: "dark", ctx };
  const dlg = new DialogController({ dialogType: "create", themePref: "dark", ctx }, cx);
  dlg.titleInput.set_value("UI button created bead");
  const confirmBtn = findById(dlg.render(cx), "dlg-confirm");
  assert.ok(confirmBtn && !confirmBtn._disabled && typeof confirmBtn._onClick === "function");
  await confirmBtn._onClick({}, cx);
  // Wait for async submit task triggered by DialogController
  const deadline = Date.now() + 8000;
  let created = null;
  while (Date.now() < deadline && (!created || !globalThis.__tnUIShared.some((s) => s.k === "booastrum.refresh"))) {
    if (!created) created = listBeads().find((b) => b.title === "UI button created bead") || null;
    if (!created || !globalThis.__tnUIShared.some((s) => s.k === "booastrum.refresh")) {
      await new Promise((r) => setTimeout(r, 100));
    }
  }
  assert.ok(created, `dlg-confirm button click must create a real bead in isolated .beads (dlg.error=${dlg.error}, notifies=${JSON.stringify(globalThis.__tnUINotifies)})`);
  assert.equal(created.status, "open");
  assert.ok(globalThis.__tnUIShared.some((s) => s.k === "booastrum.refresh"));

  // 2. InspectorController actual button clicks: Defer -> Undefer -> Close -> Reopen
  const insp = new InspectorController(cx);
  const darkT = tokens.createToneNoteTheme("dark");
  const mkBeadItem = (bdStatus) => ({
    id: created.id,
    rawId: created.id,
    beadId: created.id,
    title: created.title,
    bdStatus,
    priority: 2,
    labels: [],
    blockedBy: [],
    steps: [],
    projectCtx: ctx,
  });

  const waitForStatus = async (id, expected) => {
    const end = Date.now() + 8000;
    let cur = showBead(id).status;
    while (cur !== expected && Date.now() < end) {
      await new Promise((r) => setTimeout(r, 120));
      cur = showBead(id).status;
    }
    return cur;
  };

  const waitIdle = async () => {
    const end = Date.now() + 8000;
    while (actions.isBusy() && Date.now() < end) {
      await new Promise((r) => setTimeout(r, 30));
    }
    assert.equal(actions.isBusy(), false, "actions queue must drain to idle");
  };

  await waitIdle();
  const deferBtn = findById(insp.render({ item: mkBeadItem("open"), open: true, palette: darkT, actions, ctx }, cx), "insp-act-defer-bead");
  assert.ok(deferBtn && !deferBtn._disabled && typeof deferBtn._onClick === "function");
  await deferBtn._onClick({}, cx);
  assert.equal(await waitForStatus(created.id, "deferred"), "deferred");

  await waitIdle();
  const undeferBtn = findById(insp.render({ item: mkBeadItem("deferred"), open: true, palette: darkT, actions, ctx }, cx), "insp-act-undefer-bead");
  assert.ok(undeferBtn && !undeferBtn._disabled && typeof undeferBtn._onClick === "function");
  await undeferBtn._onClick({}, cx);
  assert.equal(await waitForStatus(created.id, "open"), "open", `undefer failed: ${JSON.stringify(globalThis.__tnUINotifies)} log=${JSON.stringify(execLog.slice(-6))}`);

  await waitIdle();
  const closeBtn = findById(insp.render({ item: mkBeadItem("open"), open: true, palette: darkT, actions, ctx }, cx), "insp-act-close-bead");
  assert.ok(closeBtn && !closeBtn._disabled && typeof closeBtn._onClick === "function");
  await closeBtn._onClick({}, cx);
  assert.equal(await waitForStatus(created.id, "closed"), "closed");

  await waitIdle();
  const reopenBtn = findById(insp.render({ item: mkBeadItem("closed"), open: true, palette: darkT, actions, ctx }, cx), "insp-act-reopen-bead");
  assert.ok(reopenBtn && !reopenBtn._disabled && typeof reopenBtn._onClick === "function");
  await reopenBtn._onClick({}, cx);
  assert.equal(await waitForStatus(created.id, "open"), "open", `reopen failed: ${JSON.stringify(globalThis.__tnUINotifies)} log=${JSON.stringify(execLog.slice(-6))}`);

  await waitIdle();

  // 3. BoardController actual Approve button click mutates real SQLite gate step
  const board = new BoardController(cx, { mode: "booastrum" });
  const gateItem = {
    id: "task:t-gate-1",
    rawId: "t-gate-1",
    taskId: "t-gate-1",
    title: "Gate Task",
    taskStatus: "active",
    column: "action",
    actionReason: "waiting_approval",
    waitingStep: { stepId: "gate" },
    labels: [],
    blockedBy: [],
    steps: [{ stepId: "gate", status: "waiting_approval" }],
    projectCtx: ctx,
  };
  const boardTree = board.render({
    queue: {
      envs: [{ name: "local", maxRunning: 2, runningWorkSteps: 0 }],
      items: [gateItem],
      columns: { ready: [], queue: [], running: [], action: [gateItem], review: [], closed: [] },
      bdAvailable: true,
    },
    actions,
    onOpenDialog: () => {},
    palette: darkT,
  }, cx);
  const approveBtn = findById(boardTree, "act-app-task:t-gate-1");
  assert.ok(approveBtn && !approveBtn._disabled && typeof approveBtn._onClick === "function");
  await approveBtn._onClick({}, cx);
  await waitIdle();
  const stepEnd = Date.now() + 8000;
  let stepRow = db.prepare("SELECT status FROM steps WHERE task_id = 't-gate-1' AND step_id = 'gate'").get();
  while (stepRow?.status !== "done" && Date.now() < stepEnd) {
    await new Promise((r) => setTimeout(r, 100));
    stepRow = db.prepare("SELECT status FROM steps WHERE task_id = 't-gate-1' AND step_id = 'gate'").get();
  }
  assert.equal(stepRow.status, "done", `approve failed: ${JSON.stringify(globalThis.__tnUINotifies)} log=${JSON.stringify(execLog.slice(-6))}`);
  assert.ok(refreshedCount >= 5, `expected refresh after UI button writes, got ${refreshedCount}`);
});
