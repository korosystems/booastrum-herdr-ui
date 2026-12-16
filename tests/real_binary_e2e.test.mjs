import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFile, execFileSync } from "node:child_process";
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

globalThis.__realE2EExec = async (cmd, args, opts = {}) => {
  try {
    const { stdout, stderr } = await execFileAsync(cmd, args, {
      cwd: opts.cwd,
      timeout: opts.timeout || 20000,
      env: { ...process.env, ...(opts.env || {}) },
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

const { fetchWorkbenchOrSnapshot, resolveBinary } = await import("../mods/booastrum-queue/store.js");
const { createActions } = await import("../mods/booastrum-queue/actions.js");

test("Herdr UI real-binary E2E: fetchWorkbenchOrSnapshot + createActions mutate isolated SQLite DB & disk worktree", async (t) => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "booastrum-ui-e2e-"));
  t.after(() => fs.rmSync(tmpDir, { recursive: true, force: true }));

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

  // Initialize real SQLite schema via compiled booastrum binary
  execFileSync(binPath, ["list", "--db", dbPath, "--json"]);

  const db = new DatabaseSync(dbPath);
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
  await actions.approveGate("t-gate-1", "gate-step");
  const gateRow = db.prepare("SELECT status FROM steps WHERE task_id = ? AND step_id = ?").get("t-gate-1", "gate-step");
  assert.equal(gateRow.status, "done");

  await actions.retryTask("t-fail-1", "work-step");
  const retryRow = db.prepare("SELECT status FROM steps WHERE task_id = ? AND step_id = ?").get("t-fail-1", "work-step");
  assert.equal(retryRow.status, "pending");

  const preview = await actions.cleanPreview({ taskId: "t-fail-1" });
  assert.ok(preview.preview_token);
  await actions.executeClean({ taskId: "t-fail-1", previewToken: preview.preview_token });
  assert.equal(fs.existsSync(wtPath), false, "clean_execute must remove worktree dir on disk");

  await actions.cancelTask("t-fail-1");
  const cancelRow = db.prepare("SELECT status FROM tasks WHERE id = ?").get("t-fail-1");
  assert.equal(cancelRow.status, "cancelled");

  // 3. Explicit failure when writes are disabled (zero fake success)
  const prevWrite = process.env.BOOASTRUM_WORKBENCH_WRITE_ENABLED;
  process.env.BOOASTRUM_WORKBENCH_WRITE_ENABLED = "0";
  await assert.rejects(() => actions.cancelTask("t-gate-1"), /workbench_writes_disabled|disabled/i);
  if (prevWrite === undefined) delete process.env.BOOASTRUM_WORKBENCH_WRITE_ENABLED;
  else process.env.BOOASTRUM_WORKBENCH_WRITE_ENABLED = prevWrite;

  db.close();
});
