import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { registerHooks } from "node:module";
import { fileURLToPath } from "node:url";

const execCalls = [];
globalThis.__wbTestExecCalls = execCalls;

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "herdr") return { url: "herdr:wb-mock", shortCircuit: true };
    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    if (url === "herdr:wb-mock") {
      return {
        format: "module",
        source: `
          export const exec = async (cmd, args, opts) => {
            globalThis.__wbTestExecCalls.push({ cmd, args, opts });
            if (args[0] === "capabilities" && args[1] === "--json") {
              return {
                code: 0,
                stdout: JSON.stringify({
                  api_version: "v1",
                  ok: true,
                  data: {
                    workbench_v1: true,
                    writes_enabled: true,
                    readonly_db: true,
                    supported_actions: ["gate_approve", "gate_reject", "review_accept", "review_reopen", "retry", "cancel", "clean_preview", "clean_execute", "enqueue", "dispatch"],
                    host_capabilities: { herdr_bridge: true },
                  },
                }),
                stderr: "",
              };
            }
            if (args[0] === "action") {
              return {
                code: 0,
                stdout: JSON.stringify({
                  api_version: "v1",
                  ok: true,
                  data: {
                    status: "ok",
                    action: args[1],
                    clean_preview: { preview_token: "tok-preview-1", targets: [{ kind: "worktree", target: "/tmp/wt" }] },
                    clean_execute: { status: "ok", results: [] },
                  },
                }),
                stderr: "",
              };
            }
            return { code: 0, stdout: "{}", stderr: "" };
          };
          export const checking = () => true;
          export const home = () => "/home/tester";
          export const focused = () => null;
          export const panes = () => [];
          export const spaces = () => [];
          export const agents = () => [];
          export const terminals = () => [];
          export const readTextFile = async () => null;
          export const notify = () => {};
          export const run = () => {};
        `,
        shortCircuit: true,
      };
    }
    return nextLoad(url, context);
  },
});

const {
  classifyWorkbenchColumn,
  executeWorkbenchAction,
  fetchWorkbenchBoard,
  normalizeWorkbenchBoardToQueue,
  probeWorkbenchCapabilities,
  resolveWorkbenchFlags,
} = await import("../mods/booastrum-queue/workbench.js");
const { createActions } = await import("../mods/booastrum-queue/actions.js");

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "../..");
const EXPECTED_BOARD_PATH = path.join(REPO_ROOT, "testdata/workbench/expected/workbench_board.json");

function readExpectedBoard() {
  return JSON.parse(fs.readFileSync(EXPECTED_BOARD_PATH, "utf8"));
}

test("resolveWorkbenchFlags respects BOOASTRUM_WORKBENCH_ENABLED and UI rollback switches", () => {
  assert.deepEqual(resolveWorkbenchFlags(null, {}), {
    workbenchEnabled: true,
    queryEnabled: true,
    actionsEnabled: true,
  });

  assert.deepEqual(resolveWorkbenchFlags(null, { BOOASTRUM_UI_USE_WORKBENCH_QUERY: "0" }), {
    workbenchEnabled: true,
    queryEnabled: false,
    actionsEnabled: true,
  });

  assert.deepEqual(resolveWorkbenchFlags(null, { BOOASTRUM_UI_USE_WORKBENCH_ACTIONS: "0" }), {
    workbenchEnabled: true,
    queryEnabled: true,
    actionsEnabled: false,
  });

  assert.deepEqual(resolveWorkbenchFlags(null, { BOOASTRUM_WORKBENCH_ENABLED: "0" }), {
    workbenchEnabled: false,
    queryEnabled: false,
    actionsEnabled: false,
  });
});

test("probeWorkbenchCapabilities unwraps v1 capabilities envelope and degrades on failure", async () => {
  const caps = await probeWorkbenchCapabilities(async (args) => {
    assert.deepEqual(args, ["capabilities", "--json"]);
    return {
      code: 0,
      stdout: JSON.stringify({
        api_version: "v1",
        ok: true,
        data: {
          workbench_v1: true,
          writes_enabled: true,
          readonly_db: true,
          supported_actions: ["gate_approve", "review_accept", "clean_preview", "clean_execute"],
          host_capabilities: { herdr_bridge: true },
        },
      }),
    };
  });
  assert.equal(caps.workbenchV1, true);
  assert.equal(caps.writesEnabled, true);
  assert.equal(caps.readonlyDb, true);
  assert.deepEqual(caps.supportedActions, ["gate_approve", "review_accept", "clean_preview", "clean_execute"]);

  const degraded = await probeWorkbenchCapabilities(async () => ({ code: 1, stderr: "unknown command" }));
  assert.equal(degraded.workbenchV1, false);
  assert.equal(degraded.writesEnabled, false);
});

test("normalizeWorkbenchBoardToQueue achieves parity with testdata/workbench/expected/workbench_board.json", () => {
  const expectedBoard = readExpectedBoard();
  const queue = normalizeWorkbenchBoardToQueue(expectedBoard);

  assert.equal(classifyWorkbenchColumn("needs_action"), "action");
  assert.equal(queue.columns.ready.length, expectedBoard.columns.ready.length);
  assert.equal(queue.columns.queue.length, expectedBoard.columns.queue.length);
  assert.equal(queue.columns.running.length, expectedBoard.columns.running.length);
  assert.equal(queue.columns.action.length, expectedBoard.columns.needs_action.length);
  assert.equal(queue.columns.review.length, expectedBoard.columns.review.length);
  assert.equal(queue.columns.closed.length, expectedBoard.columns.closed.length);

  // Cross-project same-ID isolation
  const alpha101 = queue.itemsById.get("proj-alpha::demo-101");
  const beta101 = queue.itemsById.get("proj-beta::demo-101");
  assert.equal(alpha101.column, "running");
  assert.equal(beta101.column, "review");

  // Gate vs Review available actions separation
  const gateItem = queue.itemsById.get("proj-alpha::alpha-gate-1");
  assert.equal(gateItem.column, "action");
  assert.deepEqual(gateItem.availableActions, ["approve", "cancel"]);

  const revItem = queue.itemsById.get("proj-alpha::alpha-rev-1");
  assert.equal(revItem.column, "review");
  assert.deepEqual(revItem.availableActions, ["review_accept", "review_reopen"]);

  // Degraded project preserved in projects metadata
  const degradedProj = queue.projects.find((p) => p.id === "proj-degraded");
  assert.equal(degradedProj?.degraded, true);
  assert.equal(queue.envs.length, 3);
});

test("fetchWorkbenchBoard and executeWorkbenchAction pass expected CLI flags", async () => {
  const calls = [];
  const execCli = async (args) => {
    calls.push(args);
    return {
      code: 0,
      stdout: JSON.stringify({
        api_version: "v1",
        ok: true,
        data: { status: "ok", action: args[1], clean_preview: { preview_token: "tok-1", targets: [] } },
      }),
    };
  };

  await fetchWorkbenchBoard(execCli, { projectsFile: "/tmp/p.json", snapshotDir: "/tmp/snaps" }, {
    projectId: "proj-alpha",
    env: "local",
    includeEphemeral: true,
  });
  assert.deepEqual(calls[0], [
    "query",
    "board",
    "--json",
    "--projects-file",
    "/tmp/p.json",
    "--snapshot-dir",
    "/tmp/snaps",
    "--project",
    "proj-alpha",
    "--env",
    "local",
    "--include-ephemeral",
  ]);

  const preview = await executeWorkbenchAction(execCli, { projectsFile: "/tmp/p.json" }, {
    action: "clean_preview",
    projectId: "proj-alpha",
    id: "alpha-failed-1",
  });
  assert.equal(preview.clean_preview.preview_token, "tok-1");
  assert.deepEqual(calls[1], [
    "action",
    "clean_preview",
    "--json",
    "--projects-file",
    "/tmp/p.json",
    "--project",
    "proj-alpha",
    "--id",
    "alpha-failed-1",
  ]);
});

test("createActions routes via shared workbench action CLI and honours rollback switch", async () => {
  const prevRollback = process.env.BOOASTRUM_UI_USE_WORKBENCH_ACTIONS;
  execCalls.length = 0;

  const actions = createActions({
    getCtx: () => ({ projectId: "proj-alpha", db: "/tmp/a.db" }),
    getRunner: () => ({ cmd: "booastrum", prefixArgs: [] }),
  });

  await actions.approveGate("t-gate", "review");
  await actions.approveReview("alpha-rev-1");
  const preview = await actions.cleanPreview({ taskId: "alpha-failed-1" });
  assert.equal(preview.preview_token, "tok-preview-1");
  await actions.executeClean({ taskId: "alpha-failed-1", previewToken: preview.preview_token });

  const actionInvocations = execCalls.filter((c) => c.args[0] === "action").map((c) => c.args[1]);
  assert.deepEqual(actionInvocations, ["gate_approve", "review_accept", "clean_preview", "clean_execute"]);

  // Now test rollback to legacy CLI
  process.env.BOOASTRUM_UI_USE_WORKBENCH_ACTIONS = "0";
  execCalls.length = 0;
  await actions.approveReview("alpha-rev-1");
  const legacyBdCall = execCalls.find((c) => c.args[0] === "bd-exec");
  assert.ok(legacyBdCall, "expected legacy bd-exec call when BOOASTRUM_UI_USE_WORKBENCH_ACTIONS=0");
  assert.deepEqual(legacyBdCall.args.slice(-4), ["update", "alpha-rev-1", "--remove-label", "booastrum-review"]);

  if (prevRollback === undefined) delete process.env.BOOASTRUM_UI_USE_WORKBENCH_ACTIONS;
  else process.env.BOOASTRUM_UI_USE_WORKBENCH_ACTIONS = prevRollback;
});
