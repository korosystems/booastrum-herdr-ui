import { div } from "gpui-kit";
import { h_flex } from "gpui-base";
import { settings } from "herdr";
import { computeGlassPillMetrics } from "./glass_metrics.js";

export class GlassTabsController {
  constructor() {
    this.widths = new Map();
  }

  recordWidth(groupId, value, rawWidth, cx) {
    const zoom = Number(settings()?.zoom) || 1;
    const width = Number(rawWidth) / zoom;
    if (!Number.isFinite(width) || width <= 0) return;
    const key = `${groupId}:${value}`;
    const prev = this.widths.get(key);
    if (prev !== undefined && Math.abs(prev - width) <= 0.5) return;
    this.widths.set(key, width);
    cx?.notify?.();
  }

  measuredFor(groupId, items) {
    const map = new Map();
    for (const item of items) {
      const w = this.widths.get(`${groupId}:${item.value}`);
      if (typeof w === "number" && w > 0) {
        map.set(item.value, w);
      }
    }
    return map;
  }
}

export function renderGlassTabs({
  id,
  items,
  value,
  onChange,
  controller,
  t,
  size = "md",
  showActiveDot = false,
  showShortcuts = false,
  uiFont = "PingFang SC",
  monoFont = "Menlo",
}) {
  const isSm = size === "sm";
  const padding = 3;
  const gap = 3;
  const itemH = isSm ? 24 : 28;
  const px = isSm ? 10 : 12;
  const textSize = isSm ? 11.5 : 12.5;
  const measured = controller.measuredFor(id, items);
  const metrics = computeGlassPillMetrics(items, value, measured, {
    padding,
    gap,
    defaultWidth: isSm ? 70 : 96,
  });

  const r = Math.floor(itemH / 2);
  const rInner = Math.max(1, r - 1);

  const lensEl = div()
    .id(`${id}-lens`)
    .absolute()
    .top(padding)
    .left(metrics.left)
    .w(metrics.width)
    .h(itemH)
    .rounded_full()
    .bg(t.tabsPill)
    .border_1()
    .border_color(t.tabsPillBorder)
    .when(t.mode === "light", (el) => el.shadow_sm())
    .when(t.mode === "dark", (el) => el.shadow_md())
    .spring("left", { response: 250, damping: 0.78, epsilon: 0.25 })
    .spring("width", { response: 250, damping: 0.78, epsilon: 0.25 })
    .child(
      div()
        .absolute()
        .top(1)
        .left(1)
        .right(1)
        .h(rInner)
        .rounded_t(rInner)
        .bg(t.mode === "dark" ? "#F5F0E618" : "#FFFFFFA8"),
    )
    .when(metrics.width > itemH + 6, (el) =>
      el.child(
        div()
          .absolute()
          .top(1)
          .left(r)
          .right(r)
          .h(1)
          .rounded_full()
          .bg(t.mode === "dark" ? "#F5F0E633" : "#FFFFFFEB"),
      ),
    );

  return h_flex()
    .id(id)
    .relative()
    .flex_none()
    .items_center()
    .p(padding)
    .gap(gap)
    .rounded_full()
    .bg(t.tabsTrack)
    .border_1()
    .border_color(t.tabsTrackBorder)
    .child(lensEl)
    .children(
      items.map((item) => {
        const active = item.value === value;
        return h_flex()
          .id(`${id}-item-${item.value}`)
          .relative()
          .h(itemH)
          .px(px)
          .gap(6)
          .items_center()
          .justify_center()
          .rounded_full()
          .cursor_pointer()
          .on_size_change((sz, cx) => controller.recordWidth(id, item.value, sz.width, cx))
          .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
          .on_click((_e, cx) => onChange?.(item.value, cx))
          .when(!active, (el) =>
            el.hover((s) => s.text_color(t.tabsTextActive)),
          )
          .when(showActiveDot && active, (el) =>
            el.child(div().size(6).rounded_full().bg(t.m3Orange).flex_none()),
          )
          .when(showShortcuts && Boolean(item.shortcut), (el) =>
            el.child(
              div()
                .px(4)
                .h(16)
                .flex()
                .items_center()
                .justify_center()
                .rounded(4)
                .bg(active ? t.bgSubtle : t.kbdBg)
                .border_1()
                .border_color(active ? t.borderStrong : t.kbdBorder)
                .font_family(monoFont)
                .text_size(10)
                .text_color(active ? t.ink : t.inkMuted)
                .child(String(item.shortcut)),
            ),
          )
          .child(
            div()
              .font_family(uiFont)
              .text_size(textSize)
              .font_weight(active ? 600 : 500)
              .whitespace_nowrap()
              .text_color(active ? t.tabsTextActive : t.tabsText)
              .child(item.label),
          )
          .when(item.badge !== null && item.badge !== undefined && item.badge !== "", (el) =>
            el.child(
              div()
                .font_family(monoFont)
                .text_size(10.5)
                .text_color(active ? t.accentInk : t.inkFaint)
                .child(String(item.badge)),
            ),
          );
      }),
    );
}
