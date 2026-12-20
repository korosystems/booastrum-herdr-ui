import { div, svg, PathBuilder } from "gpui-kit";
import { h_flex, v_flex, Button, TextView, Scrollbar } from "gpui-base";
import {
  priorityPalette,
  actionBadgeMeta,
  stepToneColor,
  alpha,
} from "./tokens.js";
import { buildTopRailPath } from "./rounded_paths.js";

const ICONS = "mods/booastrum-tonenote-proto/assets/icons";

export const DRAWER_WIDTH = 420;

export class DetailDrawerController {
  constructor() {
    this.expandedSteps = new Set();
    this.lastItemId = null;
  }

  syncItem(itemId) {
    if (this.lastItemId !== itemId) {
      this.lastItemId = itemId;
      this.expandedSteps.clear();
    }
  }

  toggleStep(stepId, cx) {
    if (this.expandedSteps.has(stepId)) this.expandedSteps.delete(stepId);
    else this.expandedSteps.add(stepId);
    cx?.notify?.();
  }
}

function escapeHtml(text) {
  return String(text ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function drawerBtn(id, label, iconName, { bg, fg, border, onClick, fonts }) {
  return Button.new(id)
    .h(26)
    .px(9)
    .rounded(7)
    .flex()
    .items_center()
    .gap(5)
    .bg(bg)
    .text_color(fg)
    .when(Boolean(border), (el) => el.border_1().border_color(border))
    .cursor_pointer()
    .hover((s) => s.opacity(0.86))
    .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
    .on_click(onClick)
    .when(Boolean(iconName), (el) =>
      el.child(svg(`${ICONS}/${iconName}.svg`).size(12).flex_none()),
    )
    .child(
      div()
        .font_family(fonts.ui)
        .text_size(11.5)
        .font_weight(500)
        .child(label),
    );
}

function metaCell(label, value, t, fonts, dotColor = null) {
  return v_flex()
    .flex_1()
    .min_w(0)
    .gap(2)
    .p(8)
    .rounded(8)
    .bg(t.bgSubtle)
    .border_1()
    .border_color(t.borderSubtle)
    .child(
      div()
        .font_family(fonts.ui)
        .text_size(10.5)
        .font_weight(500)
        .text_color(t.inkFaint)
        .child(label),
    )
    .child(
      h_flex()
        .items_center()
        .gap(5)
        .min_w(0)
        .when(Boolean(dotColor), (el) =>
          el.child(div().size(6).rounded_full().bg(dotColor).flex_none()),
        )
        .child(
          div()
            .font_family(fonts.mono)
            .text_size(11.5)
            .text_color(t.ink)
            .truncate()
            .child(value || "—"),
        ),
    );
}

function sectionTitle(text, t, fonts, extra = null) {
  return h_flex()
    .w_full()
    .items_center()
    .justify_between()
    .pt(6)
    .pb(4)
    .child(
      div()
        .font_family(fonts.ui)
        .text_size(11.5)
        .font_weight(600)
        .text_color(t.inkSecondary)
        .child(text),
    )
    .when(Boolean(extra), (el) =>
      el.child(
        div()
          .font_family(fonts.mono)
          .text_size(10.5)
          .text_color(t.inkFaint)
          .child(extra),
      ),
    );
}

export function renderDetailDrawer({
  item,
  controller,
  t,
  fonts,
  onClose,
  onCopy,
  onOpenEpic,
  onProtoAction,
}) {
  const open = Boolean(item);
  if (item) controller.syncItem(item.id);

  const innerContent = item
    ? (() => {
        const pMeta = priorityPalette(item.priority, t);
        const aMeta = actionBadgeMeta(item.actionReason, t);
        const steps = Array.isArray(item.steps) ? item.steps : [];
        const events = Array.isArray(item.events) ? item.events : [];
        const terminalLines = Array.isArray(item.terminalTail) ? item.terminalTail : [];
        const mdBody = [
          item.descriptionMd,
          item.acceptanceMd ? `## Acceptance\n${item.acceptanceMd}` : "",
          item.notesMd ? `## Notes\n${item.notesMd}` : "",
        ]
          .filter(Boolean)
          .join("\n\n");

        const drawerInnerW = DRAWER_WIDTH - 2;
        const topRailPath = buildTopRailPath(PathBuilder, drawerInnerW, 13, 2);

        return v_flex()
          .size_full()
          .rounded(14)
          .bg(t.borderStrong)
          .p(1)
          .when(t.mode === "light", (el) => el.shadow_lg())
          .when(t.mode === "dark", (el) => el.shadow_xl())
          .child(
            v_flex()
              .relative()
              .size_full()
              .rounded(13)
              .overflow_hidden()
              .bg(t.bgElevated)
              // Sticky header
              .child(
                h_flex()
                  .flex_none()
                  .w_full()
                  .rounded_t(13)
                  .px(14)
                  .pt(12)
                  .pb(10)
                  .items_center()
                  .justify_between()
                  .gap(8)
                  .border_b(1)
                  .border_color(t.border)
                  .bg(t.bgSurface)
              .child(
                h_flex()
                  .min_w(0)
                  .items_center()
                  .gap(6)
                  .child(
                    div()
                      .font_family(fonts.mono)
                      .text_size(12.5)
                      .font_weight(600)
                      .text_color(t.ink)
                      .truncate()
                      .child(item.taskId ? `${item.rawId} · #${item.taskId}` : item.rawId),
                  )
                  .child(
                    Button.new("drawer-copy-id")
                      .w(22)
                      .h(22)
                      .flex()
                      .items_center()
                      .justify_center()
                      .rounded(6)
                      .bg(t.bgSubtle)
                      .border_1()
                      .border_color(t.border)
                      .cursor_pointer()
                      .tooltip("Copy ID")
                      .hover((s) => s.bg(t.bgHover))
                      .on_click((_e, cx) => onCopy?.(item.rawId, "Copied ID", cx))
                      .child(svg(`${ICONS}/copy.svg`).size(12).text_color(t.inkMuted)),
                  )
                  .when(Boolean(pMeta), (el) =>
                    el.child(
                      div()
                        .px(6)
                        .py(2)
                        .rounded(5)
                        .bg(pMeta.bg)
                        .border_1()
                        .border_color(pMeta.border)
                        .font_family(fonts.mono)
                        .text_size(10.5)
                        .font_weight(600)
                        .text_color(pMeta.fg)
                        .child(pMeta.label),
                    ),
                  )
                  .when(Boolean(aMeta), (el) =>
                    el.child(
                      div()
                        .px(6)
                        .py(2)
                        .rounded(5)
                        .bg(aMeta.bg)
                        .border_1()
                        .border_color(aMeta.border)
                        .font_family(fonts.ui)
                        .text_size(10.5)
                        .font_weight(600)
                        .text_color(aMeta.fg)
                        .child(aMeta.label),
                    ),
                  ),
              )
              .child(
                Button.new("drawer-close")
                  .w(26)
                  .h(26)
                  .flex()
                  .items_center()
                  .justify_center()
                  .rounded(7)
                  .bg(t.bgSubtle)
                  .border_1()
                  .border_color(t.border)
                  .cursor_pointer()
                  .tooltip("Close drawer (Esc)")
                  .hover((s) => s.bg(t.bgHover))
                  .on_click((_e, cx) => onClose?.(cx))
                  .child(svg(`${ICONS}/close.svg`).size(13).text_color(t.inkMuted)),
              ),
          )
          // Scrollable body
          .child(
            div()
              .relative()
              .flex_1()
              .min_h(0)
              .w_full()
              .child(
                v_flex()
                  .id("proto-drawer-scroll")
                  .size_full()
                  .overflow_y_scroll()
                  .p(14)
                  .gap(10)
                  // Selectable title
                  .child(
                    div()
                      .font_family(fonts.ui)
                      .text_size(15.5)
                      .line_height(1.38)
                      .font_weight(600)
                      .text_color(t.ink)
                      .child(
                        TextView.html(
                          `drawer-title-${item.id}`,
                          `<span>${escapeHtml(item.title)}</span>`,
                        )
                          .text_color(t.ink)
                          .selectable(true),
                      ),
                  )
                  // Safe prototype action bar
                  .child(
                    h_flex()
                      .flex_wrap()
                      .gap(6)
                      .when(item.column === "action" && item.actionReason === "waiting_approval", (el) =>
                        el.child(
                          drawerBtn("drawer-act-approve", "Approve", "check-circle", {
                            bg: t.m3Orange,
                            fg: t.inkOnAccent,
                            border: null,
                            onClick: (_e, cx) => onProtoAction?.("Approve", item, cx),
                            fonts,
                          }),
                        ),
                      )
                      .when(item.column === "action" && item.actionReason === "failed", (el) =>
                        el.child(
                          drawerBtn("drawer-act-retry", "Retry", "refresh", {
                            bg: t.m3Orange,
                            fg: t.inkOnAccent,
                            border: null,
                            onClick: (_e, cx) => onProtoAction?.("Retry", item, cx),
                            fonts,
                          }),
                        ),
                      )
                      .when(item.column === "ready", (el) =>
                        el.child(
                          drawerBtn("drawer-act-enqueue", "Enqueue", "play", {
                            bg: t.m3Orange,
                            fg: t.inkOnAccent,
                            border: null,
                            onClick: (_e, cx) => onProtoAction?.("Enqueue", item, cx),
                            fonts,
                          }),
                        ),
                      )
                      .when(item.column === "review", (el) =>
                        el.child(
                          drawerBtn("drawer-act-pass", "Pass", "check", {
                            bg: t.success,
                            fg: t.inkOnAccent,
                            border: null,
                            onClick: (_e, cx) => onProtoAction?.("Pass Review", item, cx),
                            fonts,
                          }),
                        ),
                      )
                      .when(Boolean(item.hcAddress), (el) =>
                        el.child(
                          drawerBtn("drawer-act-focus", "Focus Terminal", "terminal", {
                            bg: t.bgSurface,
                            fg: t.ink,
                            border: t.borderStrong,
                            onClick: (_e, cx) => onProtoAction?.("Focus Terminal", item, cx),
                            fonts,
                          }),
                        ),
                      )
                      .child(
                        drawerBtn("drawer-act-copy", "Copy Summary", "copy", {
                          bg: t.bgSurface,
                          fg: t.inkSecondary,
                          border: t.border,
                          onClick: (_e, cx) =>
                            onCopy?.(`${item.rawId}: ${item.title}`, "Copied summary", cx),
                          fonts,
                        }),
                      ),
                  )
                  // Metadata 2-column grid
                  .child(
                    v_flex()
                      .w_full()
                      .gap(6)
                      .child(
                        h_flex()
                          .w_full()
                          .gap(6)
                          .child(metaCell("Project", item.projectName, t, fonts, item.projectColor || t.m3Orange))
                          .child(metaCell("Env", item.env, t, fonts)),
                      )
                      .child(
                        h_flex()
                          .w_full()
                          .gap(6)
                          .child(metaCell("Formula", item.formula || "—", t, fonts))
                          .child(metaCell("Branch", item.branch || "—", t, fonts)),
                      )
                      .child(
                        h_flex()
                          .w_full()
                          .gap(6)
                          .child(metaCell("Worktree", item.worktree || "—", t, fonts))
                          .child(metaCell("Terminal", item.hcAddress || "—", t, fonts)),
                      )
                      .when(Boolean(item.epicId), (el) =>
                        el.child(
                          h_flex()
                            .id("drawer-epic-link")
                            .w_full()
                            .px(10)
                            .py(7)
                            .rounded(8)
                            .items_center()
                            .justify_between()
                            .bg(t.accentSoft)
                            .border_1()
                            .border_color(t.accentBorder)
                            .cursor_pointer()
                            .hover((s) => s.opacity(0.86))
                            .on_click((_e, cx) => onOpenEpic?.(item.epicId, cx))
                            .child(
                              div()
                                .font_family(fonts.mono)
                                .text_size(11.5)
                                .font_weight(500)
                                .text_color(t.accentInk)
                                .child(`epic:${item.epicId}${item.epicTitle ? ` · ${item.epicTitle}` : ""}`),
                            )
                            .child(
                              div()
                                .font_family(fonts.ui)
                                .text_size(11)
                                .text_color(t.accentInk)
                                .child("Open →"),
                            ),
                        ),
                      ),
                  )
                  // Pipeline steps (.boo-step-block)
                  .when(steps.length > 0, (el) =>
                    el.child(
                      v_flex()
                        .w_full()
                        .gap(6)
                        .child(
                          sectionTitle(
                            "Pipeline Steps",
                            t,
                            fonts,
                            `${steps.filter((s) => s.status === "done").length}/${steps.length} done`,
                          ),
                        )
                        .children(
                          steps.map((step) => {
                            const tone = stepToneColor(step.status, t);
                            const expanded = controller.expandedSteps.has(step.id);
                            const isPending = String(step.status || "").toLowerCase() === "pending";
                            return v_flex()
                              .id(`drawer-step-${item.id}-${step.id}`)
                              .relative()
                              .w_full()
                              .rounded(10)
                              .overflow_hidden()
                              .bg(t.bgSurface)
                              .border_1()
                              .border_color(t.border)
                              .cursor_pointer()
                              .hover((s) => s.bg(t.bgHover))
                              .on_click((_e, cx) => controller.toggleStep(step.id, cx))
                              .child(
                                div()
                                  .absolute()
                                  .top(7)
                                  .bottom(7)
                                  .left(2)
                                  .w(3)
                                  .rounded_full()
                                  .bg(tone),
                              )
                              .child(
                                v_flex()
                                  .w_full()
                                  .pl(12)
                                  .pr(10)
                                  .py(8)
                                  .gap(4)
                                  .child(
                                    h_flex()
                                      .w_full()
                                      .items_center()
                                      .justify_between()
                                      .gap(6)
                                      .child(
                                        h_flex()
                                          .items_center()
                                          .gap(6)
                                          .child(
                                            div()
                                              .size(6)
                                              .rounded_full()
                                              .bg(tone)
                                              .flex_none()
                                              .when(step.status === "running", (dot) =>
                                                dot.loop("opacity", { from: 0.35, to: 1, period: 1100 }),
                                              ),
                                          )
                                          .child(
                                            div()
                                              .font_family(fonts.mono)
                                              .text_size(11.5)
                                              .font_weight(500)
                                              .text_color(t.ink)
                                              .child(step.name),
                                          ),
                                      )
                                      .child(
                                        h_flex()
                                          .items_center()
                                          .gap(6)
                                          .when(Boolean(step.elapsed), (r) =>
                                            r.child(
                                              div()
                                                .font_family(fonts.mono)
                                                .text_size(10.5)
                                                .text_color(t.inkFaint)
                                                .child(step.elapsed),
                                            ),
                                          )
                                          .child(
                                            div()
                                              .px(5)
                                              .py(1)
                                              .rounded(5)
                                              .bg(isPending ? t.chipBg : alpha(tone, "22"))
                                              .when(isPending, (badge) =>
                                                badge.border_1().border_color(t.borderStrong),
                                              )
                                              .font_family(fonts.mono)
                                              .text_size(10)
                                              .text_color(t.inkSecondary)
                                              .child(step.status),
                                          ),
                                      ),
                                  )
                                  .when(expanded && Boolean(step.detail), (r) =>
                                    r.child(
                                      div()
                                        .font_family(fonts.ui)
                                        .text_size(11.5)
                                        .line_height(1.42)
                                        .text_color(t.inkMuted)
                                        .pt(2)
                                        .child(step.detail),
                                    ),
                                  ),
                              );
                          }),
                        ),
                    ),
                  )
                  // Markdown Description / Acceptance / Notes
                  .when(Boolean(mdBody), (el) =>
                    el.child(
                      v_flex()
                        .w_full()
                        .gap(4)
                        .child(sectionTitle("Description & Spec", t, fonts))
                        .child(
                          div()
                            .w_full()
                            .p(10)
                            .rounded(10)
                            .bg(t.bgSurface)
                            .border_1()
                            .border_color(t.borderSubtle)
                            .text_size(12.5)
                            .text_color(t.inkSecondary)
                            .child(
                              TextView.markdown(`drawer-md-${item.id}`, mdBody)
                                .text_color(t.inkSecondary)
                                .raw_html(false)
                                .selectable(true),
                            ),
                        ),
                    ),
                  )
                  // Live terminal preview
                  .when(terminalLines.length > 0, (el) =>
                    el.child(
                      v_flex()
                        .w_full()
                        .gap(4)
                        .child(
                          sectionTitle(
                            "Live Terminal Preview",
                            t,
                            fonts,
                            item.hcAddress || "snapshot",
                          ),
                        )
                        .child(
                          v_flex()
                            .w_full()
                            .p(10)
                            .gap(3)
                            .rounded(10)
                            .bg(t.terminalBg)
                            .border_1()
                            .border_color(t.terminalBorder)
                            .children(
                              terminalLines.map((line) =>
                                div()
                                  .font_family(fonts.mono)
                                  .text_size(11)
                                  .line_height(1.4)
                                  .text_color(
                                    String(line).startsWith("$") || String(line).includes("PASS")
                                      ? "#8CD6B0"
                                      : String(line).includes("FAIL")
                                        ? "#FF8E7A"
                                        : t.terminalInk,
                                  )
                                  .child(line),
                              ),
                            ),
                        ),
                    ),
                  )
                  // Event timeline
                  .when(events.length > 0, (el) =>
                    el.child(
                      v_flex()
                        .w_full()
                        .gap(6)
                        .pb(12)
                        .child(sectionTitle("Event Timeline", t, fonts, `${events.length}`))
                        .children(
                          events.map((ev) =>
                            h_flex()
                              .w_full()
                              .gap(8)
                              .items_start()
                              .child(
                                div()
                                  .font_family(fonts.mono)
                                  .text_size(10.5)
                                  .text_color(t.inkFaint)
                                  .flex_none()
                                  .pt(1)
                                  .child(ev.time || "--:--"),
                              )
                              .child(
                                v_flex()
                                  .flex_1()
                                  .min_w(0)
                                  .gap(2)
                                  .child(
                                    div()
                                      .font_family(fonts.mono)
                                      .text_size(11)
                                      .text_color(t.ink)
                                      .child(`${ev.from || "?"} → ${ev.to || "?"}`),
                                  )
                                  .when(Boolean(ev.detail), (r) =>
                                    r.child(
                                      div()
                                        .font_family(fonts.ui)
                                        .text_size(11.5)
                                        .text_color(t.inkMuted)
                                        .child(ev.detail),
                                    ),
                                  ),
                              ),
                          ),
                        ),
                    ),
                  ),
              )
              .child(Scrollbar.vertical("proto-drawer-scroll").absolute().inset_0()),
          )
          .when(Boolean(topRailPath), (el) =>
            el.child(
              window
                .paint_path(topRailPath, t.m3Orange)
                .absolute()
                .top(0)
                .left(0)
                .w(drawerInnerW)
                .h(2),
            ),
          ),
          );
      })()
    : null;

  return div()
    .absolute()
    .top(8)
    .bottom(8)
    .right(0)
    .w(0)
    .child(
      div()
        .id("proto-detail-drawer-wrap")
        .absolute()
        .top(0)
        .bottom(0)
        .w(DRAWER_WIDTH)
        .left(open ? -(DRAWER_WIDTH + 8) : 24)
        .opacity(open ? 1 : 0)
        .spring("left", { response: 260, damping: 0.86, epsilon: 0.5 })
        .transition("opacity", { duration: 180, easing: "ease-out" })
        .when(open, (el) => el.on_mouse_down("left", (_e, cx) => cx.stop_propagation()))
        .when(Boolean(innerContent), (el) => el.child(innerContent)),
    );
}
