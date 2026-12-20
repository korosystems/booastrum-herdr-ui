import { div, svg, PathBuilder, Background } from "gpui-kit";
import { h_flex, v_flex, Button, Scrollbar } from "gpui-base";
import {
  DENSITY_TOKENS,
  priorityPalette,
  actionBadgeMeta,
  stepToneColor,
  laneAccentColor,
  alpha,
} from "./tokens.js";
import { groupItemsByLane, formatCardDisplayId } from "./data_model.js";
import { buildTopRailPath } from "./rounded_paths.js";

const ICONS = "mods/booastrum-tonenote-proto/assets/icons";

function chip(label, fg, bg, border = null, monoFont = null) {
  return div()
    .px(6)
    .py(2)
    .rounded(6)
    .bg(bg)
    .when(Boolean(border), (el) => el.border_1().border_color(border))
    .when(Boolean(monoFont), (el) => el.font_family(monoFont))
    .text_size(10.5)
    .font_weight(500)
    .text_color(fg)
    .whitespace_nowrap()
    .child(label);
}

function renderStepBar(steps, t, monoFont) {
  const list = Array.isArray(steps) ? steps : [];
  if (list.length === 0) return null;
  const doneCount = list.filter((s) => s.status === "done" || s.status === "passed").length;
  const hasRunning = list.some((s) => s.status === "running");
  const ratio = Math.max(0, Math.min(1, doneCount / list.length));

  return h_flex()
    .w_full()
    .items_center()
    .gap(6)
    .pt(2)
    .when(hasRunning, (el) =>
      el.child(
        div()
          .size(6)
          .rounded_full()
          .bg(t.info)
          .flex_none()
          .loop("opacity", { from: 0.35, to: 1, period: 1200 }),
      ),
    )
    .child(
      h_flex()
        .flex_1()
        .h(4)
        .rounded_full()
        .overflow_hidden()
        .bg(t.bgRecessed)
        .children(
          list.map((s, idx) =>
            div()
              .flex_1()
              .h_full()
              .rounded(2)
              .when(idx < list.length - 1, (el) => el.mr(1))
              .bg(stepToneColor(s.status, t)),
          ),
        ),
    )
    .child(
      div()
        .font_family(monoFont)
        .text_size(10.5)
        .text_color(t.inkMuted)
        .child(`${doneCount}/${list.length}`),
    )
    .when(ratio === 1, (el) =>
      el.child(svg(`${ICONS}/check.svg`).size(11).text_color(t.successInk).flex_none()),
    );
}

function renderCard(item, { d, selected, onSelectCard, onCopyCard, onOpenEpic, t, fonts }) {
  const pMeta = priorityPalette(item.priority, t);
  const aMeta = actionBadgeMeta(item.actionReason, t);
  const blockedCount = Array.isArray(item.blockedBy) ? item.blockedBy.length : 0;
  const cleanupCount = Number(item.pendingCleanupCount || 0);
  const hasChips =
    Boolean(item.epicId) ||
    Boolean(item.ephemeral) ||
    Boolean(item.deferred) ||
    blockedCount > 0 ||
    cleanupCount > 0;
  const envStep = [
    item.env,
    Array.isArray(item.steps)
      ? item.steps.find((s) => s.status === "running" || s.status === "waiting_approval" || s.status === "failed")?.name
      : null,
  ]
    .filter(Boolean)
    .join(" · ");

  const maxIdChars =
    d.key === "compact"
      ? 11
      : d.key === "spacious"
        ? 16
        : d.showIssueType && item.issueType
          ? 11
          : 15;
  const displayId = formatCardDisplayId(item.rawId, item.taskId, maxIdChars);
  const insetY = Math.max(7, d.cardRadius - 4);

  return v_flex()
    .id(`proto-card-${item.id}`)
    .relative()
    .w_full()
    .rounded(d.cardRadius)
    .overflow_hidden()
    .bg(selected ? t.bgElevated : t.bgSurface)
    .border_1()
    .border_color(selected ? t.accentBorder : t.border)
    .cursor_pointer()
    .shadow_xs()
    .hover((s) => s.bg(t.bgElevated).border_color(selected ? t.m3Orange : t.borderStrong).shadow_sm())
    .on_click((_e, cx) => onSelectCard?.(item, cx))
    .when(selected, (el) =>
      el.child(
        div()
          .absolute()
          .top(insetY)
          .bottom(insetY)
          .left(2)
          .w(3)
          .rounded_full()
          .bg(t.m3Orange),
      ),
    )
    .child(
      v_flex()
        .w_full()
        .px(d.cardPadX)
        .py(d.cardPadY)
        .pl(selected ? d.cardPadX + 3 : d.cardPadX)
        .gap(d.cardGap)
        .child(
          h_flex()
            .w_full()
            .items_center()
            .justify_between()
            .gap(6)
            .child(
              h_flex()
                .min_w(0)
                .items_center()
                .gap(5)
                .child(
                  div()
                    .font_family(fonts.mono)
                    .text_size(11.5)
                    .font_weight(500)
                    .text_color(t.inkMuted)
                    .whitespace_nowrap()
                    .child(displayId),
                )
                .child(
                  Button.new(`proto-copy-${item.id}`)
                    .w(18)
                    .h(18)
                    .flex()
                    .items_center()
                    .justify_center()
                    .rounded(5)
                    .cursor_pointer()
                    .tooltip(`Copy ${item.rawId}`)
                    .hover((s) => s.bg(t.bgHover))
                    .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
                    .on_click((_e, cx) => {
                      cx.stop_propagation();
                      onCopyCard?.(item, cx);
                    })
                    .child(svg(`${ICONS}/copy.svg`).size(11).text_color(t.inkFaint)),
                )
                .when(d.showIssueType && Boolean(item.issueType), (el) =>
                  el.child(chip(item.issueType, t.inkMuted, t.bgSubtle, null)),
                ),
            )
            .when(Boolean(item.projectName), (el) =>
              el.child(
                h_flex()
                  .flex_none()
                  .items_center()
                  .gap(5)
                  .px(6)
                  .py(2)
                  .rounded(6)
                  .bg(t.bgSubtle)
                  .child(
                    div()
                      .size(6)
                      .rounded_full()
                      .bg(item.projectColor || t.m3Orange)
                      .flex_none(),
                  )
                  .child(
                    div()
                      .font_family(fonts.ui)
                      .text_size(11)
                      .font_weight(500)
                      .text_color(t.inkSecondary)
                      .max_w(86)
                      .truncate()
                      .child(item.projectName),
                  ),
              ),
            ),
        )
        .child(
          h_flex()
            .w_full()
            .items_start()
            .gap(6)
            .when(Boolean(pMeta), (el) =>
              el.child(
                div()
                  .flex_none()
                  .pt(1)
                  .child(chip(pMeta.label, pMeta.fg, pMeta.bg, pMeta.border, fonts.mono)),
              ),
            )
            .child(
              div()
                .flex_1()
                .min_w(0)
                .font_family(fonts.ui)
                .text_size(d.cardTitleSize)
                .line_height(d.cardTitleLineHeight)
                .font_weight(600)
                .text_color(t.ink)
                .child(item.title),
            ),
        )
        .when(d.showSummary && Boolean(item.summary), (el) =>
          el.child(
            div()
              .font_family(fonts.ui)
              .text_size(12.5)
              .line_height(1.42)
              .text_color(t.inkMuted)
              .child(item.summary),
          ),
        )
        .when(hasChips, (el) =>
          el.child(
            h_flex()
              .flex_wrap()
              .gap(4)
              .when(Boolean(item.epicId), (row) =>
                row.child(
                  div()
                    .id(`proto-epic-${item.id}`)
                    .px(6)
                    .py(2)
                    .rounded_full()
                    .bg(t.accentSoft)
                    .border_1()
                    .border_color(t.accentBorder)
                    .cursor_pointer()
                    .hover((s) => s.opacity(0.84))
                    .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
                    .on_click((_e, cx) => {
                      cx.stop_propagation();
                      onOpenEpic?.(item.epicId, cx);
                    })
                    .child(
                      div()
                        .font_family(fonts.mono)
                        .text_size(10)
                        .font_weight(500)
                        .text_color(t.accentInk)
                        .child(`epic:${item.epicId}`),
                    ),
                ),
              )
              .when(Boolean(item.ephemeral), (row) =>
                row.child(chip("ephemeral", t.warningInk, t.warningSoft, t.warningBorder)),
              )
              .when(Boolean(item.deferred), (row) =>
                row.child(chip("deferred", t.warningInk, t.warningSoft, t.warningBorder)),
              )
              .when(blockedCount > 0, (row) =>
                row.child(chip(`blocked (${blockedCount})`, t.dangerInk, t.dangerSoft, t.dangerBorder)),
              )
              .when(cleanupCount > 0, (row) =>
                row.child(chip(`cleanup (${cleanupCount})`, t.warningInk, t.warningSoft, t.warningBorder)),
              ),
          ),
        )
        .when(Array.isArray(item.steps) && item.steps.length > 0, (el) =>
          el.child(renderStepBar(item.steps, t, fonts.mono)),
        )
        .child(
          h_flex()
            .w_full()
            .items_center()
            .justify_between()
            .gap(6)
            .pt(1)
            .child(
              h_flex()
                .min_w(0)
                .items_center()
                .gap(5)
                .when(Boolean(item.hcAddress), (row) =>
                  row.child(svg(`${ICONS}/terminal.svg`).size(11).text_color(t.inkFaint).flex_none()),
                )
                .child(
                  div()
                    .font_family(fonts.mono)
                    .text_size(11)
                    .text_color(t.inkMuted)
                    .truncate()
                    .child(envStep || item.bdStatus || "open"),
                ),
            )
            .when(Boolean(aMeta), (el) =>
              el.child(chip(aMeta.label, aMeta.fg, aMeta.bg, aMeta.border)),
            ),
        ),
    );
}

export function renderBoardView({
  lanes,
  items,
  envs = [],
  densityKey = "default",
  selectedId = null,
  onSelectCard,
  onCopyCard,
  onOpenEpic,
  t,
  fonts,
  boardScrollHandle,
  colScrollHandles,
}) {
  const d = DENSITY_TOKENS[densityKey] || DENSITY_TOKENS.default;
  const grouped = groupItemsByLane(items, lanes);
  const totalRunning = envs.reduce((acc, e) => acc + Number(e.runningWorkSteps || 0), 0);
  const totalMax = envs.reduce((acc, e) => acc + Number(e.maxRunning || 0), 0);

  return div()
    .relative()
    .size_full()
    .child(
      h_flex()
        .id("proto-board-lanes")
        .size_full()
        .overflow_x_scroll()
        .track_scroll(boardScrollHandle)
        .p(12)
        .gap(10)
        .items_start()
        .children(
          lanes.map((lane) => {
            const laneItems = grouped[lane.key] || [];
            const accent = laneAccentColor(lane.key, t);
            const isAction = lane.key === "action";
            const isRunning = lane.key === "running";
            const scrollHandle = colScrollHandles.get(lane.key);
            const innerWidth = d.laneWidth - 2;
            const hazardPath = isAction ? buildTopRailPath(PathBuilder, innerWidth, 13, 3) : null;
            const runningPath = isRunning ? buildTopRailPath(PathBuilder, innerWidth, 13, 2) : null;

            return div()
              .id(`proto-lane-${lane.key}`)
              .flex_none()
              .w(d.laneWidth)
              .h_full()
              .rounded(14)
              .bg(t.border)
              .p(1)
              .child(
                v_flex()
                  .relative()
                  .size_full()
                  .rounded(13)
                  .overflow_hidden()
                  .bg(t.bgSubtle)
                  .when(isAction && Boolean(hazardPath), (el) =>
                    el.child(
                      div()
                        .relative()
                        .h(3)
                        .w(innerWidth)
                        .flex_none()
                        .child(
                          window
                            .paint_path(hazardPath, Background.solid(t.hazardB))
                            .absolute()
                            .top(0)
                            .left(0)
                            .w(innerWidth)
                            .h(3),
                        )
                        .child(
                          window
                            .paint_path(hazardPath, Background.pattern_slash(t.hazardA, 5, 10))
                            .absolute()
                            .top(0)
                            .left(0)
                            .w(innerWidth)
                            .h(3),
                        ),
                    ),
                  )
                  .when(isRunning && Boolean(runningPath), (el) =>
                    el.child(
                      div()
                        .relative()
                        .h(2)
                        .w(innerWidth)
                        .flex_none()
                        .child(
                          window
                            .paint_path(runningPath, Background.solid(t.info).opacity(0.85))
                            .absolute()
                            .top(0)
                            .left(0)
                            .w(innerWidth)
                            .h(2),
                        ),
                    ),
                  )
                  .child(
                    h_flex()
                      .flex_none()
                      .w_full()
                      .px(d.lanePad)
                      .py(d.lanePad)
                      .items_center()
                      .justify_between()
                      .gap(6)
                      .child(
                        h_flex()
                          .items_center()
                          .gap(7)
                          .child(div().size(7).rounded_full().bg(accent).flex_none())
                          .child(
                            div()
                              .font_family(fonts.ui)
                              .text_size(12.5)
                              .font_weight(600)
                              .text_color(t.ink)
                              .child(lane.label),
                          )
                          .child(
                            div()
                              .px(6)
                              .py(1)
                              .rounded_full()
                              .bg(alpha(accent, "1F"))
                              .font_family(fonts.mono)
                              .text_size(10.5)
                              .font_weight(600)
                              .text_color(t.inkSecondary)
                              .child(String(laneItems.length)),
                          ),
                      )
                      .when(isRunning && totalMax > 0, (el) =>
                        el.child(
                          div()
                            .font_family(fonts.mono)
                            .text_size(10.5)
                            .text_color(totalRunning >= totalMax ? t.warningInk : t.inkFaint)
                            .child(`slots ${totalRunning}/${totalMax}`),
                        ),
                      ),
                  )
                  .child(
                    div()
                      .relative()
                      .flex_1()
                      .min_h(0)
                      .w_full()
                      .child(
                        v_flex()
                          .id(`proto-lane-body-${lane.key}`)
                          .size_full()
                          .overflow_y_scroll()
                          .when(Boolean(scrollHandle), (el) => el.track_scroll(scrollHandle))
                          .px(d.lanePad)
                          .pb(d.lanePad)
                          .gap(d.laneGap)
                          .when(laneItems.length === 0, (el) =>
                            el.child(
                              div()
                                .w_full()
                                .py(26)
                                .flex()
                                .items_center()
                                .justify_center()
                                .rounded(10)
                                .border_1()
                                .border_color(t.borderSubtle)
                                .font_family(fonts.ui)
                                .text_size(12)
                                .text_color(t.inkFaint)
                                .child(lane.emptyText),
                            ),
                          )
                          .children(
                            laneItems.map((item) =>
                              renderCard(item, {
                                d,
                                selected: item.id === selectedId,
                                onSelectCard,
                                onCopyCard,
                                onOpenEpic,
                                t,
                                fonts,
                              }),
                            ),
                          ),
                      )
                      .child(
                        Scrollbar.vertical(`proto-lane-body-${lane.key}`)
                          .absolute()
                          .inset_0(),
                      ),
                  ),
              );
          }),
        ),
    )
    .child(Scrollbar.horizontal("proto-board-lanes").absolute().inset_0());
}
