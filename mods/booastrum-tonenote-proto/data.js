import { checking, exec, home, readTextFile } from "herdr";
import {
  BOOASTRUM_LANES,
  BEADS_LANES,
  PROJECT_META,
  SHOWCASE_ENVS,
  SHOWCASE_EPICS,
  SHOWCASE_MIRRORS,
  SHOWCASE_ITEMS,
  formatCardDisplayId,
  filterBoardItems,
  groupItemsByLane,
} from "./data_model.js";

export {
  BOOASTRUM_LANES,
  BEADS_LANES,
  PROJECT_META,
  SHOWCASE_ENVS,
  SHOWCASE_EPICS,
  SHOWCASE_MIRRORS,
  SHOWCASE_ITEMS,
  formatCardDisplayId,
  filterBoardItems,
  groupItemsByLane,
};

function mapLiveColumn(bead, task) {
  const taskStatus = String(task?.status || "").toLowerCase();
  const bdStatus = String(bead?.status || "").toLowerCase();
  if (bdStatus === "closed" || taskStatus === "done" || taskStatus === "cancelled") {
    return "closed";
  }
  const action = String(task?.action_reason || "").toLowerCase();
  if (action === "waiting_approval" || action === "needs_human" || action === "failed" || action === "invalid") {
    return "action";
  }
  if (taskStatus === "review") return "review";
  if (taskStatus === "active") {
    const hasRunning = Array.isArray(task?.steps) && task.steps.some((s) => s.status === "running");
    return hasRunning ? "running" : "queue";
  }
  const labels = Array.isArray(bead?.labels) ? bead.labels : [];
  if (labels.includes("booastrum")) return "queue";
  return "ready";
}

function mapLiveBeadsColumn(bead, column) {
  const s = String(bead?.status || "").toLowerCase();
  if (s === "closed") return "closed";
  if (s === "deferred") return "backlog";
  if (s === "blocked") return "blocked";
  if (s === "in_progress" || column === "running" || column === "review") return "in_progress";
  return "ready";
}

export async function loadLiveSnapshotReadOnly() {
  if (checking()) {
    return { ok: false, error: "Skipped during herdr-app check" };
  }
  try {
    const cfgPath = `${home()}/.config/booastrum/projects.json`;
    const raw = await readTextFile(cfgPath);
    if (!raw) {
      return { ok: false, error: "No ~/.config/booastrum/projects.json found" };
    }
    const cfg = JSON.parse(raw);
    const projects = Array.isArray(cfg?.projects) ? cfg.projects : [];
    const active = projects.find((p) => p?.id === cfg?.activeProject) || projects[0];
    if (!active) {
      return { ok: false, error: "No active project configured in projects.json" };
    }

    const args = ["snapshot", "--json"];
    if (active.db) args.push("--db", active.db);
    if (active.config) args.push("--config", active.config);
    const bin = active.bin || "booastrum";
    const res = await exec(bin, args, {
      cwd: active.repo || undefined,
      timeout: 8000,
    });
    if (res.code !== 0) {
      return { ok: false, error: res.stderr?.trim() || `booastrum exited ${res.code}` };
    }
    const snap = JSON.parse(res.stdout);
    const beads = Array.isArray(snap?.beads) ? snap.beads : [];
    const tasks = Array.isArray(snap?.tasks) ? snap.tasks : [];
    const taskByBead = new Map();
    for (const task of tasks) {
      if (task?.bead_id) taskByBead.set(task.bead_id, task);
    }

    const items = beads.slice(0, 60).map((b) => {
      const task = taskByBead.get(b.id) || null;
      const column = mapLiveColumn(b, task);
      const beadsColumn = mapLiveBeadsColumn(b, column);
      const steps = Array.isArray(task?.steps)
        ? task.steps.map((s, idx) => ({
            id: s.id || `s-${idx}`,
            name: s.name || s.step_id || `step-${idx + 1}`,
            status: String(s.status || "pending").toLowerCase(),
            attempt: Number(s.attempt || 0),
            elapsed: s.elapsed || "",
            detail: s.error || s.summary || "",
          }))
        : [];
      return {
        id: b.id,
        rawId: b.id,
        beadId: b.id,
        taskId: task?.id ?? null,
        title: b.title || b.id,
        summary: (b.description || "").split("\n")[0].slice(0, 120),
        column,
        beadsColumn,
        bdStatus: b.status || "open",
        priority: typeof b.priority === "number" ? b.priority : 2,
        issueType: b.issue_type || b.type || "task",
        projectId: active.id || "live",
        projectName: active.name || active.id || "live",
        projectColor: "#F23B00",
        epicId: b.parent_id || b.epic_id || "",
        epicTitle: "",
        env: task?.resolved_env || task?.env || active.env || "mac-local",
        formula: task?.formula || "",
        branch: task?.branch || "",
        worktree: task?.worktree || active.repo || "",
        hcAddress: task?.hc_address || null,
        blockedBy: Array.isArray(b.blocked_by) ? b.blocked_by : [],
        ephemeral: Boolean(b.ephemeral),
        deferred: b.status === "deferred",
        pendingCleanupCount: Number(task?.pending_cleanup_count || 0),
        actionReason: task?.action_reason || null,
        steps,
        descriptionMd: b.description || "_No description provided._",
        acceptanceMd: b.acceptance_criteria || "",
        notesMd: b.notes || "",
        terminalTail: [],
        events: Array.isArray(task?.events)
          ? task.events.slice(-8).map((ev) => ({
              time: String(ev.created_at || "").slice(11, 16),
              from: ev.from_status || "",
              to: ev.to_status || "",
              detail: ev.detail || "",
            }))
          : [],
      };
    });

    const envs = Array.isArray(snap?.config?.envs)
      ? snap.config.envs.map((e) => ({
          name: e.name,
          maxRunning: Number(e.max_running || 0),
          runningWorkSteps: Number(e.running_work_steps || 0),
        }))
      : SHOWCASE_ENVS;

    return {
      ok: true,
      projectName: active.name || active.id,
      items,
      envs,
    };
  } catch (err) {
    return { ok: false, error: err?.message || String(err) };
  }
}
