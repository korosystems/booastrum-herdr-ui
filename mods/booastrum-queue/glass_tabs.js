import * as gpuiKit from "gpui-kit";
import { h_flex } from "gpui-base";
import * as herdrApi from "herdr";

const { div } = gpuiKit;

function readZoom() {
  try {
    return Number(herdrApi.settings?.()?.zoom) || 1;
  } catch {
    return 1;
  }
}

export class GlassTabsController {
  constructor() {
    this.widths = new Map();
  }

  recordWidth(groupId, value, rawWidth, cx) {
    const zoom = readZoom();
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
  void controller;
  const isSm = size === "sm";
  const padding = 3;
  const gap = isSm ? 2 : 3;
  const itemH = isSm ? 24 : 28;
  const px = isSm ? 8 : 8;
  const textSize = isSm ? 11 : 12;
  const r = Math.floor(itemH / 2);
  const rInner = Math.max(1, r - 1);
  const isDark = t.mode === "dark";

  return h_flex()
    .id(id)
    .relative()
    .flex_none()
    .items_center()
    .p(padding)
    .gap(gap)
    .rounded_full()
    .bg(t.tabsTrack || t.canvas)
    .border_1()
    .border_color(t.tabsTrackBorder || t.border)
    .children(
      items.map((item) => {
        const active = item.value === value;
        const innerContent = h_flex()
          .relative()
          .h_full()
          .px(px)
          .gap(5)
          .items_center()
          .justify_center()
          .when(showActiveDot, (el) =>
            el.child(
              div()
                .size(6)
                .rounded_full()
                .bg(active ? (t.m3Orange || t.accent) : "#00000000")
                .flex_none(),
            ),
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
                .bg(active ? t.bgSubtle || t.surface : t.kbdBg || t.raised)
                .border_1()
                .border_color(active ? t.borderStrong || t.border : t.kbdBorder || t.border)
                .font_family(monoFont)
                .text_size(10)
                .text_color(active ? t.ink || t.foreground : t.inkMuted || t.muted)
                .child(String(item.shortcut)),
            ),
          )
          .child(
            div()
              .font_family(uiFont)
              .text_size(textSize)
              .font_weight(active ? 600 : 500)
              .whitespace_nowrap()
              .text_color(active ? t.tabsTextActive || t.foreground : t.tabsText || t.muted)
              .child(item.label),
          )
          .when(item.badge !== null && item.badge !== undefined && item.badge !== "", (el) =>
            el.child(
              div()
                .font_family(monoFont)
                .text_size(10.5)
                .text_color(active ? t.accentInk || t.accent : t.inkFaint || t.dim)
                .child(String(item.badge)),
            ),
          );

        return div()
          .id(item.id || `${id}-item-${item.value}`)
          .relative()
          .h(itemH)
          .rounded_full()
          .border_1()
          .border_color(active ? (t.tabsPillBorder || t.border) : "#00000000")
          .when(active, (el) => {
            let styled = el.bg(t.tabsPill || t.raised);
            if (!isDark && typeof styled.shadow_sm === "function") styled = styled.shadow_sm();
            if (isDark && typeof styled.shadow_md === "function") styled = styled.shadow_md();
            return styled
              .child(
                div()
                  .absolute()
                  .top(1)
                  .left(1)
                  .right(1)
                  .h(rInner)
                  .rounded_t(rInner)
                  .bg(isDark ? "#F5F0E628" : "#FFFFFFB8"),
              )
              .child(
                div()
                  .absolute()
                  .top(1)
                  .left(r)
                  .right(r)
                  .h(1)
                  .rounded_full()
                  .bg(isDark ? "#F5F0E633" : "#FFFFFFEB"),
              );
          })
          .when(!active, (el) =>
            el.hover((s) => s.text_color(t.tabsTextActive || t.foreground)),
          )
          .cursor_pointer()
          .on_mouse_down("left", (_e, cx) => cx?.stop_propagation?.())
          .on_click((_e, cx) => onChange?.(item.value, cx))
          .child(innerContent);
      }),
    );
}
