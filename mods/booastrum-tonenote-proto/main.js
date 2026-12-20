import { View, div, svg } from "gpui-kit";
import {
  h_flex,
  v_flex,
  Button,
  Input,
  InputState,
  ScrollHandle,
  Scrollbar,
} from "gpui-base";
import { checking, fonts as herdrFonts, nextCommand, notify, theme as herdrTheme } from "herdr";
import {
  PALETTES,
  DENSITY_TOKENS,
  THEME_PREF_KEY,
  DENSITY_PREF_KEY,
  resolveEffectiveTheme,
  resolveFontStack,
  alpha,
} from "./tokens.js";
import { BrandController, renderBrandLockup } from "./brand.js";
import { GlassTabsController, renderGlassTabs } from "./glass_tabs.js";
import {
  BOOASTRUM_LANES,
  BEADS_LANES,
  PROJECT_META,
  SHOWCASE_ENVS,
  SHOWCASE_EPICS,
  SHOWCASE_MIRRORS,
  SHOWCASE_ITEMS,
  filterBoardItems,
  loadLiveSnapshotReadOnly,
} from "./data.js";
import { renderBoardView } from "./cards.js";
import { DetailDrawerController, renderDetailDrawer } from "./drawer.js";

const ICONS = "mods/booastrum-tonenote-proto/assets/icons";

const VIEW_TABS = [
  { value: "beads", label: "Beads", shortcut: "1", estimatedWidth: 84 },
  { value: "queue", label: "Booastrum", shortcut: "2", estimatedWidth: 112 },
  { value: "deps", label: "Epics & Deps", shortcut: "3", estimatedWidth: 124 },
  { value: "mirror", label: "Mirror & Events", shortcut: "4", estimatedWidth: 138 },
];

const DENSITY_TABS = [
  { value: "compact", label: "Compact", estimatedWidth: 74 },
  { value: "default", label: "Default", estimatedWidth: 72 },
  { value: "spacious", label: "Spacious", estimatedWidth: 78 },
];

const THEME_CYCLE = ["auto", "light", "dark"];
const DENSITY_CYCLE = ["compact", "default", "spacious"];

function safeGetStorage(key, fallback) {
  try {
    const val = window.localStorage?.getItem?.(key);
    return val === null || val === undefined || val === "" ? fallback : val;
  } catch {
    return fallback;
  }
}

function safeSetStorage(key, value) {
  try {
    window.localStorage?.setItem?.(key, String(value));
  } catch {
    // Ignore storage write errors (e.g. during check mode).
  }
}

export default class BooastrumToneNoteProto extends View {
  init(_props, cx) {
    this.handle = cx.focus_handle();
    this.closed = false;

    const savedTheme = safeGetStorage(THEME_PREF_KEY, "auto");
    this.themePref = THEME_CYCLE.includes(savedTheme) ? savedTheme : "auto";
    const savedDensity = safeGetStorage(DENSITY_PREF_KEY, "default");
    this.density = DENSITY_TOKENS[savedDensity] ? savedDensity : "default";

    this.tab = "queue";
    this.dataMode = "demo"; // "demo" | "live"
    this.liveLoading = false;
    this.liveError = null;
    this.liveProjectName = "";
    this.liveItems = [];
    this.liveEnvs = SHOWCASE_ENVS;

    this.query = "";
    this.searchFocused = false;
    this.projectFilter = "all";
    this.envFilter = "all";
    this.priorityFilter = "all";
    this.selectedId = "rsc-714";

    this.searchInput = InputState.new({ placeholder: "Search project, ID, title" });
    this.searchInput.on("change", (_e, inputCx) => {
      this.query = this.searchInput.value();
      inputCx.notify();
    });
    this.searchInput.on("focus", (_e, inputCx) => {
      this.searchFocused = true;
      inputCx.notify();
    });
    this.searchInput.on("blur", (_e, inputCx) => {
      this.searchFocused = false;
      inputCx.notify();
    });

    this.brand = new BrandController();
    this.tabsCtrl = new GlassTabsController();
    this.drawerCtrl = new DetailDrawerController();
    this.boardScroll = ScrollHandle.new();
    this.colScrolls = new Map([
      ["backlog", ScrollHandle.new()],
      ["ready", ScrollHandle.new()],
      ["queue", ScrollHandle.new()],
      ["in_progress", ScrollHandle.new()],
      ["blocked", ScrollHandle.new()],
      ["running", ScrollHandle.new()],
      ["action", ScrollHandle.new()],
      ["review", ScrollHandle.new()],
      ["closed", ScrollHandle.new()],
    ]);

    try {
      this.fonts = resolveFontStack(herdrFonts());
    } catch {
      this.fonts = resolveFontStack([]);
    }

    if (checking()) return;

    // Play the M3 stamp entrance once after mounting inside a live Herdr window.
    this.brand.startReplay(cx, { force: true, syncWordmark: false });

    cx.spawn(async (cmdCx) => {
      while (!this.closed) {
        const cmd = await nextCommand();
        if (this.closed) break;
        if (cmd === "focus") {
          this.handle.focus();
        } else if (cmd === "refresh") {
          this.handleRefresh(cmdCx);
        } else if (cmd === "search") {
          this.searchInput.focus();
        } else if (cmd === "theme_light") {
          this.themePref = "light";
          safeSetStorage(THEME_PREF_KEY, "light");
        } else if (cmd === "theme_dark") {
          this.themePref = "dark";
          safeSetStorage(THEME_PREF_KEY, "dark");
        } else if (cmd === "theme_auto") {
          this.themePref = "auto";
          safeSetStorage(THEME_PREF_KEY, "auto");
        } else if (cmd === "theme_cycle") {
          this.cycleTheme(cmdCx);
        } else if (cmd === "density_compact") {
          this.setDensity("compact", cmdCx);
        } else if (cmd === "density_default") {
          this.setDensity("default", cmdCx);
        } else if (cmd === "density_spacious") {
          this.setDensity("spacious", cmdCx);
        } else if (cmd === "drawer_close") {
          this.selectedId = null;
        } else if (cmd === "drawer_open") {
          const items = this.allSourceItems();
          this.selectedId = items.find((i) => i.id === "rsc-714")?.id || items[0]?.id || null;
        } else if (cmd === "scroll_action") {
          this.boardScroll.scroll_to_item(3);
        } else if (cmd === "scroll_start") {
          this.boardScroll.scroll_to_item(0);
        }
        cmdCx.notify();
      }
    });
  }

  close() {
    this.closed = true;
    this.brand?.dispose?.();
    try {
      this.searchInput?.release?.();
    } catch {
      // Ignore already released handles.
    }
  }

  currentPalette() {
    let appearance = "";
    let hostBg = "";
    try {
      appearance = window.appearance?.() || "";
    } catch {
      appearance = "";
    }
    try {
      hostBg = herdrTheme()?.background || "";
    } catch {
      hostBg = "";
    }
    const effective = resolveEffectiveTheme(this.themePref, appearance, hostBg);
    return PALETTES[effective] || PALETTES.light;
  }

  allSourceItems() {
    return this.dataMode === "live" ? this.liveItems : SHOWCASE_ITEMS;
  }

  currentEnvs() {
    return this.dataMode === "live" ? this.liveEnvs : SHOWCASE_ENVS;
  }

  setTab(next, cx) {
    if (!VIEW_TABS.some((item) => item.value === next)) return;
    if (this.tab === next) return;
    this.tab = next;
    cx?.notify?.();
  }

  setDensity(next, cx) {
    if (!DENSITY_TOKENS[next]) return;
    this.density = next;
    safeSetStorage(DENSITY_PREF_KEY, next);
    cx?.notify?.();
  }

  cycleTheme(cx) {
    const idx = THEME_CYCLE.indexOf(this.themePref);
    this.themePref = THEME_CYCLE[(idx + 1) % THEME_CYCLE.length];
    safeSetStorage(THEME_PREF_KEY, this.themePref);
    cx?.notify?.();
  }

  switchDataMode(mode, cx) {
    if (mode === "demo") {
      this.dataMode = "demo";
      this.liveError = null;
      this.projectFilter = "all";
      this.envFilter = "all";
      if (!SHOWCASE_ITEMS.some((i) => i.id === this.selectedId)) {
        this.selectedId = "rsc-714";
      }
      cx?.notify?.();
      return;
    }
    this.dataMode = "live";
    this.projectFilter = "all";
    this.envFilter = "all";
    this.fetchLive(cx);
  }

  fetchLive(cx) {
    if (this.liveLoading || checking()) return;
    this.liveLoading = true;
    this.liveError = null;
    cx?.notify?.();
    cx.spawn(async (asyncCx) => {
      const result = await loadLiveSnapshotReadOnly();
      if (this.closed) return;
      this.liveLoading = false;
      if (result.ok) {
        this.liveItems = result.items;
        this.liveEnvs = result.envs;
        this.liveProjectName = result.projectName || "live";
        this.liveError = null;
        this.selectedId = result.items[0]?.id || null;
      } else {
        this.liveError = result.error || "Unable to read live snapshot";
      }
      asyncCx.notify();
    });
  }

  handleRefresh(cx) {
    this.brand.startReplay(cx, { force: true, syncWordmark: false });
    if (this.dataMode === "live") {
      this.fetchLive(cx);
    } else {
      notify({
        title: "ToneNote Prototype",
        body: "Demo snapshot refreshed & M3 stamp replayed",
        level: "info",
        timeout: 1600,
      });
    }
  }

  handleCopy(text, title, cx) {
    const val = String(text ?? "");
    if (!val) return;
    cx.write_to_clipboard(val);
    notify({
      title: title || "Copied",
      body: val.length > 80 ? `${val.slice(0, 77)}…` : val,
      level: "success",
      timeout: 1400,
    });
  }

  handleProtoAction(label, item, _cx) {
    notify({
      title: `Prototype · ${label}`,
      body: `${item.rawId} (read-only demo, no database write)`,
      level: "info",
      timeout: 1800,
    });
  }

  handleOpenEpic(epicId, cx) {
    this.tab = "deps";
    this.query = epicId || "";
    try {
      this.searchInput.set_value(this.query);
    } catch {
      // Ignore if input unavailable.
    }
    cx?.notify?.();
  }

  moveSelection(delta, visibleItems, cx) {
    if (visibleItems.length === 0) return;
    const curIdx = visibleItems.findIndex((i) => i.id === this.selectedId);
    const nextIdx =
      curIdx < 0
        ? delta > 0
          ? 0
          : visibleItems.length - 1
        : (curIdx + delta + visibleItems.length) % visibleItems.length;
    this.selectedId = visibleItems[nextIdx].id;
    cx?.notify?.();
  }

  handleKeyDown(event, visibleItems, cx) {
    if (this.searchFocused) {
      if (event.key === "escape") {
        this.searchInput.blur();
        this.handle.focus();
        cx.stop_propagation();
        cx.notify();
      }
      return;
    }
    const key = event.keystroke || event.key;
    if (key === "1") {
      this.setTab("beads", cx);
      cx.stop_propagation();
    } else if (key === "2") {
      this.setTab("queue", cx);
      cx.stop_propagation();
    } else if (key === "3") {
      this.setTab("deps", cx);
      cx.stop_propagation();
    } else if (key === "4") {
      this.setTab("mirror", cx);
      cx.stop_propagation();
    } else if (key === "/") {
      this.searchInput.focus();
      cx.stop_propagation();
    } else if (key === "j" || key === "down") {
      this.moveSelection(1, visibleItems, cx);
      cx.stop_propagation();
    } else if (key === "k" || key === "up") {
      this.moveSelection(-1, visibleItems, cx);
      cx.stop_propagation();
    } else if (key === "escape") {
      if (this.selectedId) {
        this.selectedId = null;
        cx.notify();
      } else if (this.query) {
        this.query = "";
        this.searchInput.set_value("");
        cx.notify();
      }
      cx.stop_propagation();
    } else if (key === "d") {
      const idx = DENSITY_CYCLE.indexOf(this.density);
      this.setDensity(DENSITY_CYCLE[(idx + 1) % DENSITY_CYCLE.length], cx);
      cx.stop_propagation();
    } else if (key === "m") {
      this.cycleTheme(cx);
      cx.stop_propagation();
    } else if (key === "r") {
      this.handleRefresh(cx);
      cx.stop_propagation();
    }
  }

  renderTopBar(t, visibleCount, totalCount) {
    const themeLabel =
      this.themePref === "auto" ? "Auto" : this.themePref === "light" ? "Sand" : "Dark";
    const themeIcon = t.mode === "dark" ? `${ICONS}/moon.svg` : `${ICONS}/sun.svg`;
    const statusDotColor =
      this.dataMode === "live"
        ? this.liveError
          ? t.danger
          : t.success
        : t.m3Orange;
    const statusLabel =
      this.dataMode === "live"
        ? this.liveLoading
          ? "Loading live…"
          : this.liveError
            ? "Live error"
            : `Live · ${this.liveProjectName || "Read-only"}`
        : "Prototype · Demo";

    return h_flex()
      .flex_none()
      .w_full()
      .min_h(54)
      .px(14)
      .py(8)
      .gap(10)
      .flex_wrap()
      .items_center()
      .justify_between()
      .bg(t.glassBarBg)
      .border_b(1)
      .border_color(t.border)
      // Left: Brand lockup + status badge + card count
      .child(
        h_flex()
          .items_center()
          .gap(10)
          .flex_none()
          .child(renderBrandLockup(this.brand, t, { size: 36, uiFont: this.fonts.ui }))
          .child(
            h_flex()
              .px(8)
              .h(22)
              .gap(5)
              .items_center()
              .rounded_full()
              .bg(t.bgSurface)
              .border_1()
              .border_color(t.border)
              .child(div().size(6).rounded_full().bg(statusDotColor).flex_none())
              .child(
                div()
                  .font_family(this.fonts.ui)
                  .text_size(11)
                  .font_weight(500)
                  .text_color(t.inkSecondary)
                  .whitespace_nowrap()
                  .child(statusLabel),
              ),
          )
          .child(
            div()
              .font_family(this.fonts.mono)
              .text_size(11.5)
              .text_color(t.inkMuted)
              .whitespace_nowrap()
              .child(`${visibleCount}/${totalCount} cards`),
          ),
      )
      // Center: Liquid Glass View Tabs
      .child(
        renderGlassTabs({
          id: "proto-view-tabs",
          items: VIEW_TABS,
          value: this.tab,
          onChange: (next, cx) => this.setTab(next, cx),
          controller: this.tabsCtrl,
          t,
          size: "md",
          showShortcuts: true,
          uiFont: this.fonts.ui,
          monoFont: this.fonts.mono,
        }),
      )
      // Right: Search + Refresh (orange icon only!) + Demo/Live + Theme
      .child(
        h_flex()
          .items_center()
          .gap(7)
          .flex_none()
          .child(
            h_flex()
              .w(188)
              .h(30)
              .px(8)
              .gap(6)
              .items_center()
              .rounded(9)
              .bg(this.searchFocused ? t.bgInput : t.bgSurface)
              .border_1()
              .border_color(this.searchFocused ? t.m3Orange : t.borderInput)
              .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
              .child(svg(`${ICONS}/search.svg`).size(13).flex_none().text_color(t.inkFaint))
              .child(
                div()
                  .flex_1()
                  .min_w(0)
                  .child(
                    Input.new(this.searchInput)
                      .h(24)
                      .text_size(12)
                      .text_color(t.ink),
                  ),
              )
              .when(Boolean(this.query), (el) =>
                el.child(
                  div()
                    .id("proto-clear-search")
                    .p(2)
                    .cursor_pointer()
                    .hover((s) => s.opacity(0.75))
                    .on_click((_e, cx) => {
                      this.query = "";
                      this.searchInput.set_value("");
                      cx.notify();
                    })
                    .child(svg(`${ICONS}/close.svg`).size(11).text_color(t.inkMuted)),
                ),
              ),
          )
          .child(
            Button.new("proto-btn-refresh")
              .h(30)
              .px(10)
              .rounded(9)
              .flex()
              .items_center()
              .gap(6)
              .bg(t.mode === "dark" ? t.primary : t.bgSurface)
              .border_1()
              .border_color(t.mode === "dark" ? t.borderStrong : t.borderStrong)
              .cursor_pointer()
              .hover((s) => s.bg(t.mode === "dark" ? t.primaryHover : t.bgHover))
              .on_click((_e, cx) => this.handleRefresh(cx))
              .child(
                svg(`${ICONS}/refresh.svg`)
                  .size(13)
                  .flex_none()
                  .text_color(t.m3Orange)
                  .when(this.liveLoading, (el) => el.spin(900)),
              )
              .child(
                div()
                  .font_family(this.fonts.ui)
                  .text_size(12)
                  .font_weight(500)
                  .text_color(t.mode === "dark" ? t.inkOnPrimary : t.ink)
                  .child("Refresh"),
              ),
          )
          .child(
            Button.new("proto-btn-mode")
              .h(30)
              .px(9)
              .rounded(9)
              .flex()
              .items_center()
              .gap(5)
              .bg(this.dataMode === "live" ? t.accentSoft : t.bgSubtle)
              .border_1()
              .border_color(this.dataMode === "live" ? t.accentBorder : t.border)
              .cursor_pointer()
              .hover((s) => s.opacity(0.86))
              .tooltip("Toggle Demo showcase vs read-only Live snapshot")
              .on_click((_e, cx) =>
                this.switchDataMode(this.dataMode === "demo" ? "live" : "demo", cx),
              )
              .child(
                div()
                  .font_family(this.fonts.mono)
                  .text_size(11)
                  .font_weight(600)
                  .text_color(this.dataMode === "live" ? t.accentInk : t.inkSecondary)
                  .child(this.dataMode === "live" ? "Live" : "Demo"),
              ),
          )
          .child(
            Button.new("proto-btn-theme")
              .h(30)
              .px(9)
              .rounded(9)
              .flex()
              .items_center()
              .gap(5)
              .bg(t.bgSubtle)
              .border_1()
              .border_color(t.border)
              .cursor_pointer()
              .hover((s) => s.bg(t.bgHover))
              .tooltip("Cycle theme: Auto / Sand / Dark (shortcut: m)")
              .on_click((_e, cx) => this.cycleTheme(cx))
              .child(svg(themeIcon).size(13).flex_none().text_color(t.inkSecondary))
              .child(
                div()
                  .font_family(this.fonts.ui)
                  .text_size(11.5)
                  .font_weight(500)
                  .text_color(t.inkSecondary)
                  .child(themeLabel),
              ),
          ),
      );
  }

  renderSubToolbar(t, sourceItems, envs) {
    const projects = Array.from(
      new Map(
        sourceItems.map((item) => [
          item.projectId,
          {
            id: item.projectId,
            name: item.projectName || item.projectId,
            color: item.projectColor || PROJECT_META[item.projectId]?.color || t.m3Orange,
          },
        ]),
      ).values(),
    );

    const pillBtn = (id, label, active, dotColor, onClick) =>
      h_flex()
        .id(id)
        .h(24)
        .px(8)
        .gap(5)
        .items_center()
        .rounded_full()
        .bg(active ? t.bgElevated : t.bgSurface)
        .border_1()
        .border_color(active ? t.accentBorder : t.border)
        .cursor_pointer()
        .hover((s) => s.bg(t.bgHover))
        .on_click(onClick)
        .when(Boolean(dotColor), (el) =>
          el.child(div().size(6).rounded_full().bg(dotColor).flex_none()),
        )
        .child(
          div()
            .font_family(this.fonts.ui)
            .text_size(11.5)
            .font_weight(active ? 600 : 500)
            .text_color(active ? t.ink : t.inkMuted)
            .whitespace_nowrap()
            .child(label),
        );

    return h_flex()
      .flex_none()
      .w_full()
      .px(14)
      .py(7)
      .gap(10)
      .flex_wrap()
      .items_center()
      .justify_between()
      .bg(t.bgRecessed)
      .border_b(1)
      .border_color(t.border)
      .child(
        h_flex()
          .items_center()
          .flex_wrap()
          .gap(6)
          .child(
            pillBtn("pf-all", "All Projects", this.projectFilter === "all", null, (_e, cx) => {
              this.projectFilter = "all";
              cx.notify();
            }),
          )
          .children(
            projects.map((p) =>
              pillBtn(`pf-${p.id}`, p.name, this.projectFilter === p.id, p.color, (_e, cx) => {
                this.projectFilter = this.projectFilter === p.id ? "all" : p.id;
                cx.notify();
              }),
            ),
          )
          .child(div().w(1).h(14).bg(t.borderStrong).mx(2))
          .child(
            pillBtn("ef-all", "All Envs", this.envFilter === "all", null, (_e, cx) => {
              this.envFilter = "all";
              cx.notify();
            }),
          )
          .children(
            envs.map((env) =>
              pillBtn(
                `ef-${env.name}`,
                env.runningWorkSteps > 0 ? `${env.name} (${env.runningWorkSteps})` : env.name,
                this.envFilter === env.name,
                null,
                (_e, cx) => {
                  this.envFilter = this.envFilter === env.name ? "all" : env.name;
                  cx.notify();
                },
              ),
            ),
          )
          .when(
            this.projectFilter !== "all" ||
              this.envFilter !== "all" ||
              Boolean(this.query.trim()),
            (el) =>
              el.child(
                div()
                  .id("proto-reset-filters")
                  .px(7)
                  .py(3)
                  .rounded(6)
                  .cursor_pointer()
                  .font_family(this.fonts.ui)
                  .text_size(11)
                  .text_color(t.accentInk)
                  .hover((s) => s.bg(t.accentSoft))
                  .on_click((_e, cx) => {
                    this.projectFilter = "all";
                    this.envFilter = "all";
                    this.priorityFilter = "all";
                    this.query = "";
                    this.searchInput.set_value("");
                    cx.notify();
                  })
                  .child("Reset"),
              ),
          ),
      )
      .child(
        h_flex()
          .items_center()
          .gap(8)
          .flex_none()
          .child(
            div()
              .font_family(this.fonts.ui)
              .text_size(11)
              .text_color(t.inkFaint)
              .child("Density"),
          )
          .child(
            renderGlassTabs({
              id: "proto-density-tabs",
              items: DENSITY_TABS,
              value: this.density,
              onChange: (next, cx) => this.setDensity(next, cx),
              controller: this.tabsCtrl,
              t,
              size: "sm",
              showActiveDot: true,
              uiFont: this.fonts.ui,
              monoFont: this.fonts.mono,
            }),
          ),
      );
  }

  renderDepsPreview(t) {
    const q = String(this.query || "").trim().toLowerCase();
    const epics = SHOWCASE_EPICS.filter(
      (ep) =>
        !q ||
        ep.id.toLowerCase().includes(q) ||
        ep.title.toLowerCase().includes(q) ||
        ep.projectId.toLowerCase().includes(q),
    );
    return div()
      .relative()
      .size_full()
      .child(
        v_flex()
          .id("proto-deps-scroll")
          .size_full()
          .overflow_y_scroll()
          .p(16)
          .gap(12)
          .child(
            div()
              .font_family(this.fonts.ui)
              .text_size(14)
              .font_weight(600)
              .text_color(t.ink)
              .child("Epics & Dependency Waves (Prototype Preview)"),
          )
          .children(
            epics.map((ep) => {
              const pct = ep.total > 0 ? Math.round((ep.done / ep.total) * 100) : 0;
              return v_flex()
                .id(`proto-epic-card-${ep.id}`)
                .w_full()
                .p(14)
                .gap(8)
                .rounded(14)
                .bg(t.bgSurface)
                .border_1()
                .border_color(t.border)
                .shadow_xs()
                .child(
                  h_flex()
                    .w_full()
                    .items_center()
                    .justify_between()
                    .child(
                      h_flex()
                        .items_center()
                        .gap(8)
                        .child(
                          div()
                            .font_family(this.fonts.mono)
                            .text_size(12)
                            .font_weight(600)
                            .text_color(t.accentInk)
                            .child(ep.id),
                        )
                        .child(
                          div()
                            .font_family(this.fonts.ui)
                            .text_size(14)
                            .font_weight(600)
                            .text_color(t.ink)
                            .child(ep.title),
                        ),
                    )
                    .child(
                      div()
                        .font_family(this.fonts.mono)
                        .text_size(11.5)
                        .text_color(t.inkMuted)
                        .child(`${ep.done}/${ep.total} (${pct}%)`),
                    ),
                )
                .child(
                  div()
                    .font_family(this.fonts.ui)
                    .text_size(12.5)
                    .text_color(t.inkMuted)
                    .child(ep.summary),
                )
                .child(
                  div()
                    .w_full()
                    .h(5)
                    .rounded_full()
                    .overflow_hidden()
                    .bg(t.bgRecessed)
                    .child(div().h_full().w(`${pct}%`).rounded_full().bg(t.m3Orange)),
                );
            }),
          ),
      )
      .child(Scrollbar.vertical("proto-deps-scroll").absolute().inset_0());
  }

  renderMirrorPreview(t) {
    return div()
      .relative()
      .size_full()
      .child(
        v_flex()
          .id("proto-mirror-scroll")
          .size_full()
          .overflow_y_scroll()
          .p(16)
          .gap(12)
          .child(
            div()
              .font_family(this.fonts.ui)
              .text_size(14)
              .font_weight(600)
              .text_color(t.ink)
              .child("Mirror Integrations & Events (Prototype Preview)"),
          )
          .children(
            SHOWCASE_MIRRORS.map((m) => {
              const badgeColor =
                m.status === "synced" ? t.success : m.status === "review" ? t.done : t.warning;
              return h_flex()
                .w_full()
                .p(12)
                .gap(12)
                .items_center()
                .justify_between()
                .rounded(12)
                .bg(t.bgSurface)
                .border_1()
                .border_color(t.border)
                .child(
                  v_flex()
                    .flex_1()
                    .min_w(0)
                    .gap(3)
                    .child(
                      h_flex()
                        .items_center()
                        .gap(8)
                        .child(
                          div()
                            .font_family(this.fonts.mono)
                            .text_size(12)
                            .font_weight(600)
                            .text_color(t.ink)
                            .child(`${m.groupId} → ${m.targetBranch}`),
                        )
                        .child(
                          div()
                            .px(6)
                            .py(1)
                            .rounded_full()
                            .bg(alpha(badgeColor, "20"))
                            .font_family(this.fonts.mono)
                            .text_size(10)
                            .text_color(t.inkSecondary)
                            .child(m.status),
                        ),
                    )
                    .child(
                      div()
                        .font_family(this.fonts.ui)
                        .text_size(12)
                        .text_color(t.inkMuted)
                        .child(m.detail),
                    ),
                )
                .child(
                  v_flex()
                    .items_end()
                    .gap(2)
                    .child(
                      div()
                        .font_family(this.fonts.mono)
                        .text_size(11.5)
                        .text_color(t.accentInk)
                        .child(m.commitSha),
                    )
                    .child(
                      div()
                        .font_family(this.fonts.mono)
                        .text_size(10.5)
                        .text_color(t.inkFaint)
                        .child(m.updatedAt),
                    ),
                );
            }),
          ),
      )
      .child(Scrollbar.vertical("proto-mirror-scroll").absolute().inset_0());
  }

  render() {
    const t = this.currentPalette();
    const sourceItems = this.allSourceItems();
    const envs = this.currentEnvs();
    const visibleItems = filterBoardItems(sourceItems, {
      mode: this.tab === "beads" ? "beads" : "queue",
      query: this.query,
      projectFilter: this.projectFilter,
      envFilter: this.envFilter,
      priorityFilter: this.priorityFilter,
    });
    const selectedItem =
      this.selectedId ? sourceItems.find((i) => i.id === this.selectedId) || null : null;
    const lanes = this.tab === "beads" ? BEADS_LANES : BOOASTRUM_LANES;

    return v_flex()
      .id("booastrum-tonenote-proto-root")
      .size_full()
      .bg(t.bg)
      .text_color(t.ink)
      .font_family(this.fonts.ui)
      .track_focus(this.handle)
      .on_key_down((event, cx) => this.handleKeyDown(event, visibleItems, cx))
      .child(this.renderTopBar(t, visibleItems.length, sourceItems.length))
      .child(this.renderSubToolbar(t, sourceItems, envs))
      .when(this.dataMode === "live" && Boolean(this.liveError), (el) =>
        el.child(
          h_flex()
            .flex_none()
            .w_full()
            .px(14)
            .py(7)
            .gap(10)
            .items_center()
            .justify_between()
            .bg(t.dangerSoft)
            .border_b(1)
            .border_color(t.dangerBorder)
            .child(
              div()
                .font_family(this.fonts.ui)
                .text_size(12)
                .text_color(t.dangerInk)
                .child(`Live snapshot unavailable: ${this.liveError}`),
            )
            .child(
              Button.new("proto-fallback-demo")
                .h(22)
                .px(8)
                .rounded(6)
                .bg(t.bgSurface)
                .border_1()
                .border_color(t.border)
                .cursor_pointer()
                .on_click((_e, cx) => this.switchDataMode("demo", cx))
                .child(
                  div()
                    .font_family(this.fonts.ui)
                    .text_size(11)
                    .text_color(t.ink)
                    .child("Back to Demo"),
                ),
            ),
        ),
      )
      .child(
        div()
          .relative()
          .flex_1()
          .min_h(0)
          .w_full()
          .overflow_hidden()
          .when(this.tab === "queue" || this.tab === "beads", (el) =>
            el.child(
              renderBoardView({
                lanes,
                items: visibleItems,
                envs,
                densityKey: this.density,
                selectedId: this.selectedId,
                onSelectCard: (item, cx) => {
                  this.selectedId = this.selectedId === item.id ? null : item.id;
                  cx.notify();
                },
                onCopyCard: (item, cx) =>
                  this.handleCopy(`${item.rawId}: ${item.title}`, "Copied card", cx),
                onOpenEpic: (epicId, cx) => this.handleOpenEpic(epicId, cx),
                t,
                fonts: this.fonts,
                boardScrollHandle: this.boardScroll,
                colScrollHandles: this.colScrolls,
              }),
            ),
          )
          .when(this.tab === "deps", (el) => el.child(this.renderDepsPreview(t)))
          .when(this.tab === "mirror", (el) => el.child(this.renderMirrorPreview(t)))
          .child(
            renderDetailDrawer({
              item: selectedItem,
              controller: this.drawerCtrl,
              t,
              fonts: this.fonts,
              onClose: (cx) => {
                this.selectedId = null;
                cx.notify();
              },
              onCopy: (text, title, cx) => this.handleCopy(text, title, cx),
              onOpenEpic: (epicId, cx) => this.handleOpenEpic(epicId, cx),
              onProtoAction: (label, item, cx) => this.handleProtoAction(label, item, cx),
            }),
          ),
      );
  }
}
