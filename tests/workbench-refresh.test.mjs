import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { registerHooks } from "node:module";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "../..");
const EXPECTED_BOARD_PATH = path.join(REPO_ROOT, "testdata/workbench/expected/workbench_board.json");

const execCalls = [];
globalThis.__wbRefreshMock = {
  exec: async (cmd, args, opts) => {
    execCalls.push({ cmd, args, opts });
    if (args[0] === "snapshot" && args[1] === "--help") {
      return { code: 0, stdout: "--compact --brief --include-ephemeral --all-closed", stderr: "" };
    }
    if (args[0] === "capabilities" && args[1] === "--json") {
      return {
        code: 0,
        stdout: JSON.stringify({
          api_version: "v1",
          ok: true,
          data: { workbench_v1: true, writes_enabled: true, readonly_db: true },
        }),
        stderr: "",
      };
    }
    if (args[0] === "query" && args[1] === "board") {
      const board = JSON.parse(fs.readFileSync(EXPECTED_BOARD_PATH, "utf8"));
      return {
        code: 0,
        stdout: JSON.stringify({ api_version: "v1", ok: true, data: board }),
        stderr: "",
      };
    }
    if (args[0] === "snapshot") {
      return {
        code: 0,
        stdout: JSON.stringify({
          tasks: [],
          bd: { available: false, issues: [] },
          config: { default_env: "local", envs: [] },
        }),
        stderr: "",
      };
    }
    return { code: 0, stdout: "{}", stderr: "" };
  },
};

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "herdr") return { url: "herdr:wb-refresh-mock", shortCircuit: true };
    if (specifier === "gpui-kit") return { url: "gpui-kit:wb-refresh-mock", shortCircuit: true };
    if (specifier === "gpui-base") return { url: "gpui-base:wb-refresh-mock", shortCircuit: true };
    if (specifier === "fs/promises") return { url: "fs-promises:wb-refresh-mock", shortCircuit: true };
    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    if (url === "herdr:wb-refresh-mock") {
      return {
        format: "module",
        source: `
          const mock = () => globalThis.__wbRefreshMock || {};
          export const agents = () => [];
          export const checking = () => false;
          export const closeOverlay = () => null;
          export const exec = (...args) => mock().exec(...args);
          export const focused = () => null;
          export const hc = async () => ({ code: 0, stdout: "", stderr: "" });
          export const home = () => "/home/tester";
          export const nextCommand = () => new Promise(() => {});
          export const notify = () => null;
          export const openOverlay = () => null;
          export const panes = () => [];
          export const pickFolder = async () => null;
          export const props = () => ({});
          export const readTextFile = async () => null;
          export const run = () => null;
          export const setShared = () => null;
          export const shared = () => null;
          export const settings = () => ({});
          export const spaces = () => [];
          export const terminals = () => [];
          export const theme = () => ({});
          export const watchFolder = () => ({ close() {} });
          export const window = () => ({ visible: true });
        `,
        shortCircuit: true,
      };
    }
    if (url === "gpui-kit:wb-refresh-mock") {
      return {
        format: "module",
        source: `
          function makeChain() {
            const proxy = new Proxy(function () {}, {
              get(_target, prop) {
                if (prop === "then") return undefined;
                return () => proxy;
              },
              apply() { return proxy; },
            });
            return proxy;
          }
          function stub() { return makeChain(); }
          stub.new = () => makeChain();
          export class View {}
          export const div = stub;
          export const svg = stub;
          export const list = stub;
        `,
        shortCircuit: true,
      };
    }
    if (url === "gpui-base:wb-refresh-mock") {
      return {
        format: "module",
        source: `
          function makeChain() {
            const proxy = new Proxy(function () {}, {
              get(_target, prop) {
                if (prop === "then") return undefined;
                return () => proxy;
              },
              apply() { return proxy; },
            });
            return proxy;
          }
          function stub() { return makeChain(); }
          stub.new = () => makeChain();
          export const v_flex = stub;
          export const h_flex = stub;
          export const Button = stub;
          export const Checkbox = stub;
          export const Input = stub;
          export const InputState = stub;
          export const Popup = stub;
          export const Progress = stub;
          export const ProgressIndicator = stub;
          export const ProgressTrack = stub;
          export const ScrollHandle = stub;
          export const Scrollbar = stub;
          export const Select = stub;
          export const Switch = stub;
          export const Tab = stub;
          export const Tabs = stub;
          export const TextView = stub;
          export const Textarea = stub;
          export const TextareaState = stub;
        `,
        shortCircuit: true,
      };
    }
    if (url === "fs-promises:wb-refresh-mock") {
      return {
        format: "module",
        source: `
          export const exists = async () => false;
          export const readFile = async () => "";
          export const writeFile = async () => {};
          export const mkdir = async () => {};
          export const stat = async () => ({});
        `,
        shortCircuit: true,
      };
    }
    return nextLoad(url, context);
  },
});

const { default: BooastrumQueue } = await import("../mods/booastrum-queue/main.js");

test("BooastrumQueue.refresh calls fetchWorkbenchOrSnapshot -> capabilities + query board and falls back on BOOASTRUM_UI_USE_WORKBENCH_QUERY=0", async () => {
  const prev = process.env.BOOASTRUM_UI_USE_WORKBENCH_QUERY;
  execCalls.length = 0;

  const view = Object.create(BooastrumQueue.prototype);
  view.closed = false;
  view.refreshSeq = 0;
  view.showEphemeral = true;
  view.loadAllClosed = false;
  view.ctx = { projectId: "proj-alpha", db: "/tmp/proj-alpha/.booastrum/booastrum.db", bin: "booastrum" };
  view.runner = { cmd: "booastrum", prefixArgs: [] };
  view.ensureRunner = async () => view.runner;
  view.ensureWatchers = () => {};
  view.isMultiProject = () => false;
  view.loadItemDetail = async () => {};
  view.board = { setBusy() {}, setError() {} };

  const fakeCx = { notify() {}, spawn(fn) { return fn(fakeCx); } };
  await view.refresh(fakeCx, { forceContext: false });
  await view.refreshTask;
  await view.refreshTask;
  assert.equal(view.error, null, `unexpected refresh error: ${view.error}`);

  assert.ok(execCalls.some((c) => c.args[0] === "capabilities"), "refresh should probe capabilities");
  assert.ok(execCalls.some((c) => c.args[0] === "query" && c.args[1] === "board"), "refresh should invoke query board");
  assert.equal(view.queue.workbenchV1, true);
  assert.equal(view.queue.columns.action.length, 8);
  assert.equal(view.queue.itemsById.get("proj-alpha::demo-101").column, "running");
  assert.equal(view.queue.itemsById.get("proj-beta::demo-101").column, "review");

  // Rollback switch: falls back to legacy `snapshot`
  process.env.BOOASTRUM_UI_USE_WORKBENCH_QUERY = "0";
  execCalls.length = 0;
  await view.refresh(fakeCx, { forceContext: false });
  await view.refreshTask;
  assert.ok(execCalls.some((c) => c.args[0] === "snapshot"), "rollback should invoke legacy snapshot");
  assert.equal(execCalls.some((c) => c.args[0] === "query"), false, "rollback must not invoke query board");

  if (prev === undefined) delete process.env.BOOASTRUM_UI_USE_WORKBENCH_QUERY;
  else process.env.BOOASTRUM_UI_USE_WORKBENCH_QUERY = prev;
});
