/**
 * Shared Workbench v1 adapter for Herdr UI (`booastrum-queue`).
 *
 * Pure ES2022 (no Node built-ins, no DOM/browser globals) so it runs in both
 * GPUI/Herdr and Node unit tests (`ui/tests/*.test.mjs`).
 */

/**
 * Reads an environment variable safely without assuming `process` exists in GPUI.
 * @param {string} name
 * @param {Record<string, string | undefined> | null | undefined} [envOverride]
 * @returns {string}
 */
function readEnvFlag(name, envOverride = null) {
  if (envOverride && typeof envOverride === "object" && name in envOverride) {
    return String(envOverride[name] ?? "").trim();
  }
  const proc = /** @type {any} */ (globalThis)?.process;
  if (proc && proc.env && typeof proc.env === "object" && name in proc.env) {
    return String(proc.env[name] ?? "").trim();
  }
  return "";
}

/**
 * Resolves per-item rollback switches for Herdr UI.
 * @param {any} [ctx]
 * @param {Record<string, string | undefined> | null | undefined} [envOverride]
 * @returns {{ workbenchEnabled: boolean, queryEnabled: boolean, actionsEnabled: boolean }}
 */
export function resolveWorkbenchFlags(ctx = null, envOverride = null) {
  const globalDisabled =
    readEnvFlag("BOOASTRUM_WORKBENCH_ENABLED", envOverride) === "0" ||
    ctx?.workbenchEnabled === false;
  const queryDisabled =
    globalDisabled ||
    readEnvFlag("BOOASTRUM_UI_USE_WORKBENCH_QUERY", envOverride) === "0" ||
    ctx?.useWorkbenchQuery === false;
  const actionsDisabled =
    globalDisabled ||
    readEnvFlag("BOOASTRUM_UI_USE_WORKBENCH_ACTIONS", envOverride) === "0" ||
    ctx?.useWorkbenchActions === false;
  return {
    workbenchEnabled: !globalDisabled,
    queryEnabled: !queryDisabled,
    actionsEnabled: !actionsDisabled,
  };
}

/**
 * Maps workbench v1 column names to Herdr UI column keys (`needs_action` -> `action`).
 * @param {string} col
 * @returns {string}
 */
export function classifyWorkbenchColumn(col) {
  const key = String(col || "").trim().toLowerCase();
  if (key === "needs_action") return "action";
  if (key === "ready" || key === "queue" || key === "running" || key === "review" || key === "closed" || key === "action") {
    return key;
  }
  return "ready";
}

/**
 * Parses a v1 ResponseEnvelope JSON string.
 * @param {string} stdout
 * @returns {any}
 */
export function parseEnvelopeJSON(stdout) {
  const parsed = JSON.parse(String(stdout || "{}"));
  if (parsed && typeof parsed === "object" && "api_version" in parsed && "ok" in parsed) {
    if (!parsed.ok) {
      const msg = parsed.error?.message || parsed.error?.code || "workbench request failed";
      const err = new Error(msg);
      /** @type {any} */ (err).code = parsed.error?.code || "workbench_error";
      throw err;
    }
    return parsed.data;
  }
  return parsed;
}

/**
 * Probes `booastrum capabilities --json` via the provided exec function.
 * @param {(args: string[], opts?: any) => Promise<{ code: number, stdout?: string, stderr?: string }>} execCliFn
 * @param {any} [ctx]
 * @param {any} [opts]
 * @returns {Promise<{ workbenchV1: boolean, writesEnabled: boolean, readonlyDb: boolean, supportedActions: string[], hostCapabilities: Record<string, boolean> }>}
 */
export async function probeWorkbenchCapabilities(execCliFn, ctx = null, opts = {}) {
  const flags = resolveWorkbenchFlags(ctx, opts?.env);
  if (!flags.workbenchEnabled || typeof execCliFn !== "function") {
    return {
      workbenchV1: false,
      writesEnabled: false,
      readonlyDb: false,
      supportedActions: [],
      hostCapabilities: {},
    };
  }
  try {
    const res = await execCliFn(["capabilities", "--json"], { timeout: opts?.timeout ?? 5000 });
    if (!res || res.code !== 0) {
      return {
        workbenchV1: false,
        writesEnabled: false,
        readonlyDb: false,
        supportedActions: [],
        hostCapabilities: {},
      };
    }
    const data = parseEnvelopeJSON(res.stdout || "{}");
    return {
      workbenchV1: Boolean(data?.workbench_v1),
      writesEnabled: data?.writes_enabled !== false,
      readonlyDb: Boolean(data?.readonly_db),
      supportedActions: Array.isArray(data?.supported_actions) ? data.supported_actions : [],
      hostCapabilities: data?.host_capabilities && typeof data.host_capabilities === "object" ? data.host_capabilities : {},
    };
  } catch {
    return {
      workbenchV1: false,
      writesEnabled: false,
      readonlyDb: false,
      supportedActions: [],
      hostCapabilities: {},
    };
  }
}

/**
 * Builds common registry/snapshot flags for `booastrum query` / `booastrum action`.
 * @param {any} ctx
 * @returns {string[]}
 */
function buildRegistryFlags(ctx) {
  const args = [];
  if (ctx?.projectsFile) args.push("--projects-file", String(ctx.projectsFile));
  if (ctx?.snapshotDir) args.push("--snapshot-dir", String(ctx.snapshotDir));
  if (ctx?.bd === false) args.push("--bd=false");
  return args;
}

/**
 * Fetches unified 6-column board via `booastrum query board --json`.
 * @param {(args: string[], opts?: any) => Promise<{ code: number, stdout?: string, stderr?: string }>} execCliFn
 * @param {any} [ctx]
 * @param {any} [filter]
 * @returns {Promise<any>}
 */
export async function fetchWorkbenchBoard(execCliFn, ctx = null, filter = {}) {
  const args = ["query", "board", "--json", ...buildRegistryFlags(ctx)];
  const projectId = filter?.projectId ?? ctx?.projectId ?? ctx?.project ?? "";
  if (projectId) args.push("--project", String(projectId));
  if (filter?.env) args.push("--env", String(filter.env));
  if (filter?.column) args.push("--column", String(filter.column));
  if (filter?.q) args.push("--q", String(filter.q));
  if (filter?.includeEphemeral) args.push("--include-ephemeral");
  if (filter?.epic) args.push("--epic", String(filter.epic));
  if (filter?.label) args.push("--label", String(filter.label));
  if (filter?.status) args.push("--status", String(filter.status));

  const res = await execCliFn(args, { timeout: filter?.timeout ?? 25000 });
  if (!res || res.code !== 0) {
    throw new Error((res?.stderr || res?.stdout || `query board exited ${res?.code}`).trim());
  }
  return parseEnvelopeJSON(res.stdout || "{}");
}

/**
 * Fetches project-scoped item detail via `booastrum query detail --json`.
 * @param {(args: string[], opts?: any) => Promise<{ code: number, stdout?: string, stderr?: string }>} execCliFn
 * @param {any} ctx
 * @param {string} projectId
 * @param {string} itemId
 * @returns {Promise<any>}
 */
export async function fetchWorkbenchDetail(execCliFn, ctx, projectId, itemId) {
  const args = [
    "query",
    "detail",
    "--json",
    ...buildRegistryFlags(ctx),
    "--project",
    String(projectId),
    "--id",
    String(itemId),
  ];
  const res = await execCliFn(args, { timeout: 15000 });
  if (!res || res.code !== 0) {
    throw new Error((res?.stderr || res?.stdout || `query detail exited ${res?.code}`).trim());
  }
  return parseEnvelopeJSON(res.stdout || "{}");
}

/**
 * Fetches Epic & cycle-safe dependency graph via `booastrum query graph --json`.
 * @param {(args: string[], opts?: any) => Promise<{ code: number, stdout?: string, stderr?: string }>} execCliFn
 * @param {any} ctx
 * @param {string} projectId
 * @returns {Promise<any>}
 */
export async function fetchWorkbenchGraph(execCliFn, ctx, projectId) {
  const args = [
    "query",
    "graph",
    "--json",
    ...buildRegistryFlags(ctx),
    "--project",
    String(projectId),
  ];
  const res = await execCliFn(args, { timeout: 15000 });
  if (!res || res.code !== 0) {
    throw new Error((res?.stderr || res?.stdout || `query graph exited ${res?.code}`).trim());
  }
  return parseEnvelopeJSON(res.stdout || "{}");
}

/**
 * Executes a shared workbench action via `booastrum action <name> --json`.
 * @param {(args: string[], opts?: any) => Promise<{ code: number, stdout?: string, stderr?: string }>} execCliFn
 * @param {any} ctx
 * @param {any} req
 * @returns {Promise<any>}
 */
export async function executeWorkbenchAction(execCliFn, ctx, req) {
  const actionName = String(req?.action || "").trim();
  if (!actionName) throw new Error("action name is required");
  const args = ["action", actionName, "--json", ...buildRegistryFlags(ctx)];
  const projectId = req?.projectId ?? req?.project_id ?? ctx?.projectId ?? ctx?.project ?? "";
  if (projectId) args.push("--project", String(projectId));
  if (req?.id) args.push("--id", String(req.id));
  if (req?.stepId || req?.step) args.push("--step", String(req.stepId || req.step));
  if (req?.reason) args.push("--reason", String(req.reason));
  if (req?.previewToken || req?.preview_token) args.push("--preview-token", String(req.previewToken || req.preview_token));
  if (req?.idempotencyKey || req?.idempotency_key) args.push("--idempotency-key", String(req.idempotencyKey || req.idempotency_key));
  if (req?.title) args.push("--title", String(req.title));
  if (req?.body) args.push("--body", String(req.body));
  if (req?.formula) args.push("--formula", String(req.formula));
  if (req?.env) args.push("--env", String(req.env));
  if (req?.ephemeral) args.push("--ephemeral");

  const res = await execCliFn(args, { timeout: req?.timeout ?? 45000 });
  if (!res || res.code !== 0) {
    throw new Error((res?.stderr || res?.stdout || `action ${actionName} exited ${res?.code}`).trim());
  }
  return parseEnvelopeJSON(res.stdout || "{}");
}

/**
 * Normalizes a `workbench.Board` DTO into the Herdr UI queue object shape.
 * @param {any} board
 * @returns {any}
 */
export function normalizeWorkbenchBoardToQueue(board) {
  const rawCols = board?.columns || {};
  const columns = {
    ready: [],
    queue: [],
    running: [],
    action: [],
    review: [],
    closed: [],
  };
  const items = [];
  const itemsById = new Map();

  const colPairs = [
    ["ready", "ready"],
    ["queue", "queue"],
    ["running", "running"],
    ["needs_action", "action"],
    ["action", "action"],
    ["review", "review"],
    ["closed", "closed"],
  ];

  for (const [srcCol, dstCol] of colPairs) {
    const cards = Array.isArray(rawCols[srcCol]) ? rawCols[srcCol] : [];
    for (const card of cards) {
      const key = card.key || (card.project_id && card.id ? `${card.project_id}::${card.id}` : String(card.id || ""));
      if (!key || itemsById.has(key)) continue;
      const item = {
        id: key,
        rawId: card.id || key,
        beadId: card.orphan === "task_without_bead" ? null : (card.bead_id || card.id || null),
        taskId: card.task_id || null,
        projectId: card.project_id || null,
        project: card.project_id || null,
        title: card.title || card.id || key,
        column: dstCol,
        workbenchColumn: card.column || srcCol,
        actionReason: card.action_kind || null,
        availableActions: Array.isArray(card.available_actions) ? card.available_actions : [],
        ephemeral: Boolean(card.ephemeral),
        orphan: card.orphan || null,
        inCycle: Boolean(card.in_cycle),
        legacyMode: Boolean(card.legacy_mode),
        issueType: card.issue_type || "task",
        status: card.bd_status || card.task_status || "open",
        bdStatus: card.bd_status || null,
        taskStatus: card.task_status || null,
        labels: Array.isArray(card.labels) ? card.labels : [],
        formula: card.formula || null,
        env: card.resolved_env || null,
        dispatchProvider: card.dispatch_provider || "",
        dispatchModel: card.dispatch_model || "",
        dispatchModelLabel: [card.dispatch_provider, card.dispatch_model].filter(Boolean).join(" · "),
        parent: card.parent_id || null,
        epicId: card.parent_id ? `${card.project_id}::${card.parent_id}` : null,
        epicRawId: card.parent_id || null,
        blockedBy: Array.isArray(card.blocked_by) ? card.blocked_by : [],
        blocks: Array.isArray(card.blocks) ? card.blocks : [],
        currentStep: card.current_step ? { stepId: card.current_step } : null,
        pendingCleanupCount: Number(card.pending_cleanup_count || 0),
        pendingCleanup: Number(card.pending_cleanup_count || 0) > 0,
        needsReview: Boolean(card.review_label || dstCol === "review"),
        reviewLabel: card.review_label || null,
        summary: card.summary || "",
      };
      items.push(item);
      itemsById.set(key, item);
      columns[dstCol].push(item);
    }
  }

  const envs = (Array.isArray(board?.capacity) ? board.capacity : []).map((c) => ({
    name: c.env,
    kind: c.kind || "local",
    maxRunning: c.max_running ?? 0,
    runningWorkSteps: c.running_work_steps ?? 0,
    availableSlots: c.available_slots ?? 0,
  }));

  const projects = Array.isArray(board?.projects) ? board.projects : [];
  const beadColumns = {
    backlog: [],
    ready: columns.ready,
    in_progress: columns.running,
    blocked: [],
    closed: columns.closed,
  };
  return {
    items,
    itemsById,
    columns,
    beadColumns,
    envs,
    projects,
    epics: [],
    events: [],
    mirrorIntegrations: [],
    bdAvailable: true,
    workbenchV1: true,
    runner: { lock_path: "", lock_held: false, active: false },
    _rawBoard: board,
  };
}
