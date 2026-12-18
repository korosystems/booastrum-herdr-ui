import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFile, execFileSync, spawn } from "node:child_process";
import { once } from "node:events";
import { setTimeout as delay } from "node:timers/promises";
import { promisify } from "node:util";
import { registerHooks } from "node:module";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "../..");

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "herdr") return { url: "herdr:real-e2e-mock", shortCircuit: true };
    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    if (url === "herdr:real-e2e-mock") {
      return {
        format: "module",
        source: `
          export const exec = async (cmd, args, opts = {}) => {
            return await globalThis.__realE2EExec(cmd, args, opts);
          };
          export const checking = () => true;
          export const home = () => globalThis.__realE2EHome || "/tmp";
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

function isolatedExec(binPath, projDir, env) {
  return async (cmd, args, opts = {}) => {
    assert.equal(cmd, binPath, "only the fixture CLI may run");
    try {
      const { stdout, stderr } = await execFileAsync(cmd, args, {
        cwd: projDir,
        timeout: opts.timeout || 20000,
        env: { ...opts.env, ...env },
      });
      return { code: 0, stdout, stderr };
    } catch (err) {
      return {
        code: typeof err.code === "number" ? err.code : 1,
        stdout: err.stdout || "",
        stderr: err.stderr || err.message || "",
      };
    }
  };
}

// Both approve and retry call `ensure`. Own the foreground runner so neither
// action needs to start a detached process that outlives a failed assertion.
async function startRunner(resources, ctx, env) {
  const child = spawn(ctx.bin, ["--db", ctx.db, "run", "--forever", "--interval", "1h",
    "--config", ctx.config, "--backend", "t3", "--bd=false"], { cwd: ctx.repo, env, stdio: "ignore" });
  await once(child, "spawn");
  resources.defer(async () => {
    if (child.exitCode !== null || child.signalCode !== null) return;
    const exited = once(child, "exit");
    child.kill("SIGTERM");
    const timeout = setTimeout(() => child.kill("SIGKILL"), 3000);
    try {
      await exited;
    } finally {
      clearTimeout(timeout);
    }
  });
  const stateFile = `${ctx.db}.runner.json`;
  const deadline = Date.now() + 5000;
  while (!fs.existsSync(stateFile)) {
    assert.ok(child.exitCode === null && child.signalCode === null && Date.now() < deadline, "runner did not start");
    await delay(25);
  }
  const state = JSON.parse(fs.readFileSync(stateFile, "utf8"));
  assert.equal(state.pid, child.pid);
  assert.equal(state.db, ctx.db);
  return child.pid;
}

const { fetchWorkbenchOrSnapshot, resolveBinary } = await import("../mods/booastrum-queue/store.js");
const { createActions } = await import("../mods/booastrum-queue/actions.js");

test("Herdr UI real-binary E2E: fetchWorkbenchOrSnapshot + createActions mutate isolated SQLite DB & disk worktree", async (t) => {
  const resources = new AsyncDisposableStack();
  t.after(() => resources.disposeAsync());
  const tmpDir = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), "booastrum-ui-e2e-"));
  resources.defer(() => fs.rmSync(tmpDir, { recursive: true, force: true }));

  const binPath = path.join(tmpDir, "booastrum");
  execFileSync("go", ["build", "-o", binPath, "./cmd/booastrum"], { cwd: REPO_ROOT });

  const projDir = path.join(tmpDir, "proj-real");
  const dbDir = path.join(projDir, ".booastrum");
  const dbPath = path.join(dbDir, "booastrum.db");
  const wtPath = path.join(tmpDir, "worktrees", "wt-fail-1");
  fs.mkdirSync(dbDir, { recursive: true });
  fs.mkdirSync(wtPath, { recursive: true });
  fs.writeFileSync(path.join(wtPath, "dirty.txt"), "temp");
  fs.writeFileSync(path.join(projDir, "booastrum.toml"), 'default_env = "local"\n[env.local]\nmax_running = 2\n');

  const projectsFile = path.join(tmpDir, "projects.json");
  fs.writeFileSync(
    projectsFile,
    JSON.stringify({
      version: 1,
      projects: [{ id: "proj-real", name: "Proj Real", root: projDir, config_path: path.join(projDir, "booastrum.toml"), db_path: dbPath }],
    }),
  );

  const env = {
    HOME: tmpDir, TMPDIR: tmpDir, PATH: tmpDir,
    BOOASTRUM_HOME: dbDir, BOOASTRUM_PROJECTS_FILE: projectsFile,
    BOOASTRUM_CLI_BIN: binPath, BOOASTRUM_WORKBENCH_WRITE_ENABLED: "1",
    BOOASTRUM_BD_BIN: "none", BOOASTRUM_T3_BIN: "none",
    BOOASTRUM_HERDR_BIN: "none", BOOASTRUM_HERDR_APP_BIN: "none",
  };
  globalThis.__realE2EHome = tmpDir;
  globalThis.__realE2EExec = isolatedExec(binPath, projDir, env);
  resources.defer(() => {
    delete globalThis.__realE2EHome;
    delete globalThis.__realE2EExec;
  });
  execFileSync(binPath, ["list", "--db", dbPath, "--json"], { cwd: projDir, env });

  const db = new DatabaseSync(dbPath);
  resources.defer(() => db.close());
  db.exec(`
    INSERT INTO tasks (id, title, body, formula_name, formula_text, status, resolved_env, project, vars_json, created_at, updated_at)
    VALUES
      ('t-gate-1', 'Gate Task', '', 'demo', '', 'active', 'local', 'proj-real', '{}', '2026-12-15T00:00:00Z', '2026-12-15T00:00:00Z'),
      ('t-fail-1', 'Fail Task', '', 'demo', '', 'failed', 'local', 'proj-real', '{}', '2026-12-15T00:00:00Z', '2026-12-15T00:00:00Z');
    INSERT INTO steps (task_id, step_id, ordinal, kind, status, max_attempts, max_rounds, created_at, updated_at)
    VALUES
      ('t-gate-1', 'gate-step', 0, 'gate', 'waiting_approval', 1, 1, '2026-12-15T00:00:00Z', '2026-12-15T00:00:00Z'),
      ('t-fail-1', 'work-step', 0, 'work', 'failed', 2, 1, '2026-12-15T00:00:00Z', '2026-12-15T00:00:00Z');
    INSERT INTO attempts (task_id, step_id, n, status, marker, worktree, branch, created_at, updated_at)
    VALUES
      ('t-fail-1', 'work-step', 1, 'failed', '[booastrum:t-fail-1/work-step#1]', '${wtPath.replace(/'/g, "''")}', 'feat/fail', '2026-12-15T00:00:00Z', '2026-12-15T00:00:00Z');
  `);

  const ctx = {
    projectId: "proj-real",
    repo: projDir,
    db: dbPath,
    config: path.join(projDir, "booastrum.toml"),
    projectsFile,
    bin: binPath,
    bd: false,
  };
  const runner = await resolveBinary(ctx, { force: true });

  // 1. Real query path
  const fetched = await fetchWorkbenchOrSnapshot(ctx, runner, { filter: { projectId: "proj-real" } });
  assert.equal(fetched.kind, "workbench");
  assert.equal(fetched.queue.columns.action.length, 2);

  // 2. Real actions path
  const actions = createActions({ getCtx: () => ctx, getRunner: () => runner });
  const pid = await startRunner(resources, ctx, env);
  const approval = await actions.approveGate("t-gate-1", "gate-step");
  assert.equal(approval.runner.pid, pid);
  const gateRow = db.prepare("SELECT status FROM steps WHERE task_id = ? AND step_id = ?").get("t-gate-1", "gate-step");
  assert.equal(gateRow.status, "done");

  const taskId = "t-fail-1";
  const retry = await actions.retryTask(taskId, "work-step");
  assert.equal(retry.runner.pid, pid);
  const task = db.prepare("SELECT status FROM tasks WHERE id = ?");
  const step = db.prepare("SELECT status FROM steps WHERE task_id = ? AND step_id = ?");
  assert.equal(task.get(taskId).status, "active");
  assert.equal(step.get(taskId, "work-step").status, "pending");

  // An active retry still owns the failed attempt's worktree, even on execute.
  const active = await actions.cleanPreview({ taskId });
  assert.ok(active.preview_token);
  // A nil Go slice serializes as null. Require an explicit empty plan.
  assert.ok(active.targets === null || (Array.isArray(active.targets) && active.targets.length === 0));
  assert.equal(active.skipped.length, 1);
  const [skipped] = active.skipped;
  assert.ok(skipped.target_id);
  assert.equal(skipped.reason, "active_task_or_step");
  assert.equal(skipped.task_id, taskId);
  assert.equal(skipped.step_id, "work-step");
  assert.equal(skipped.worktree, wtPath);
  const protectedRun = await actions.executeClean({ taskId, previewToken: active.preview_token });
  assert.equal(protectedRun.status, "ok");
  assert.deepEqual(protectedRun.results, []);
  assert.equal(fs.readFileSync(path.join(wtPath, "dirty.txt"), "utf8"), "temp");

  // Cancel through the real action and obtain a fresh plan for the same path.
  await actions.cancelTask(taskId);
  assert.equal(task.get(taskId).status, "cancelled");
  assert.equal(step.get(taskId, "work-step").status, "cancelled");
  const preview = await actions.cleanPreview({ taskId });
  assert.ok(preview.preview_token);
  assert.notEqual(preview.preview_token, active.preview_token);
  assert.equal(preview.targets.length, 1);
  const [target] = preview.targets;
  assert.equal(target.target_id, skipped.target_id);
  assert.equal(target.worktree, wtPath);
  assert.equal(target.remove_worktree, true);
  assert.equal(fs.readFileSync(path.join(wtPath, "dirty.txt"), "utf8"), "temp");
  const cleaned = await actions.executeClean({ taskId, previewToken: preview.preview_token });
  assert.equal(cleaned.status, "ok");
  assert.deepEqual(cleaned.results, [{ target_id: target.target_id, ok: true }]);
  assert.equal(fs.existsSync(wtPath), false, "clean_execute must remove worktree dir on disk");

  env.BOOASTRUM_WORKBENCH_WRITE_ENABLED = "0";
  await assert.rejects(() => actions.cancelTask("t-gate-1"), /workbench_writes_disabled|disabled/i);
});
