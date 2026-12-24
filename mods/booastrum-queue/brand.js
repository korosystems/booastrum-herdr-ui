import * as gpuiKit from "gpui-kit";
import { h_flex } from "gpui-base";
import { checking } from "herdr";
import { mixHexColor } from "./tonenote_tokens.js";
import {
  TOTAL_DURATION_SEC,
  RINGS,
  computeBrandFrame,
  sampleOrbitSlice,
} from "./brand_math.js";

const { div, svg } = gpuiKit;
const ASSETS = "mods/booastrum-queue/assets";
const TICK_MS = 33;

function buildRingPath(PathBuilder, cx, cy, r, progress, strokeWidth, scale) {
  if (!PathBuilder) return null;
  const p = Math.max(0, Math.min(1, progress));
  if (p <= 0.01) return null;
  const segments = Math.max(4, Math.ceil(40 * p));
  const builder = PathBuilder.stroke(Math.max(0.75, strokeWidth * scale));
  for (let i = 0; i <= segments; i += 1) {
    const angle = -Math.PI / 2 + (i / segments) * p * Math.PI * 2;
    const x = (cx + Math.cos(angle) * r) * scale;
    const y = (cy + Math.sin(angle) * r) * scale;
    if (i === 0) builder.move_to(x, y);
    else builder.line_to(x, y);
  }
  return builder.build();
}

function buildOrbitTrailPath(PathBuilder, progress, scale) {
  if (!PathBuilder) return null;
  const pts = sampleOrbitSlice(progress, 40);
  if (pts.length < 2) return null;
  const builder = PathBuilder.stroke(Math.max(1.0, 5.2 * scale));
  for (let i = 0; i < pts.length; i += 1) {
    const x = pts[i].x * scale;
    const y = pts[i].y * scale;
    if (i === 0) builder.move_to(x, y);
    else builder.line_to(x, y);
  }
  return builder.build();
}

function buildStarPolygonPath(PathBuilder, cx, cy, scaleFactor, rotDeg, viewScale) {
  if (!PathBuilder || scaleFactor <= 0.02) return null;
  const outer = 14.5 * scaleFactor;
  const inner = 4.2 * scaleFactor;
  const baseRad = (rotDeg * Math.PI) / 180;
  const pts = [];
  for (let i = 0; i < 8; i += 1) {
    const r = i % 2 === 0 ? outer : inner;
    const a = baseRad - Math.PI / 2 + (i * Math.PI) / 4;
    pts.push([(cx + Math.cos(a) * r) * viewScale, (cy + Math.sin(a) * r) * viewScale]);
  }
  return PathBuilder.fill().add_polygon(pts, true).build();
}

export class BrandController {
  constructor() {
    this.playing = false;
    this.startedAt = 0;
    this.elapsedSec = TOTAL_DURATION_SEC;
    this.hovered = false;
    this.colorSyncActive = false;
    this.maxCenterProgress = 0;
    this.wordmarkMix = 0;
    this.timer = null;
    this.disposed = false;
  }

  stopTimer() {
    if (this.timer) {
      try {
        this.timer.cancel();
      } catch {
        // Ignore already-settled timers.
      }
      this.timer = null;
    }
  }

  startReplay(cx, { force = false, syncWordmark = false } = {}) {
    if (this.disposed || checking() || !cx?.timer) return;
    if (this.playing && !force) return;
    this.stopTimer();
    this.playing = true;
    this.startedAt = Date.now();
    this.elapsedSec = 0;
    this.maxCenterProgress = 0;
    this.colorSyncActive = Boolean(syncWordmark);
    if (this.colorSyncActive) {
      this.wordmarkMix = 0;
    }
    cx.notify?.();

    this.timer = cx.timer.every(TICK_MS, (tickCx) => {
      if (this.disposed) {
        this.stopTimer();
        return;
      }
      const elapsed = (Date.now() - this.startedAt) / 1000;
      if (elapsed >= TOTAL_DURATION_SEC) {
        this.elapsedSec = TOTAL_DURATION_SEC;
        this.playing = false;
        this.colorSyncActive = false;
        this.wordmarkMix = this.hovered ? 1 : 0;
        this.stopTimer();
        tickCx.notify?.();
        return;
      }
      this.elapsedSec = elapsed;
      const frame = computeBrandFrame(elapsed);
      if (frame.centerProgress > this.maxCenterProgress) {
        this.maxCenterProgress = frame.centerProgress;
      }
      if (this.hovered && this.colorSyncActive) {
        this.wordmarkMix = this.maxCenterProgress;
      }
      tickCx.notify?.();
    });
  }

  handleHover(hovered, cx) {
    this.hovered = Boolean(hovered);
    if (this.hovered) {
      this.startReplay(cx, { force: true, syncWordmark: true });
    } else {
      this.colorSyncActive = false;
      this.wordmarkMix = 0;
      cx?.notify?.();
    }
  }

  dispose() {
    this.disposed = true;
    this.playing = false;
    this.colorSyncActive = false;
    this.stopTimer();
  }
}

export function renderBrandLockup(controller, t, { size = 36, uiFont = "PingFang SC", wordmarkSize = 15.5 } = {}) {
  const scale = size / 256;
  const PathBuilder = gpuiKit.PathBuilder;
  const wordmarkColor = mixHexColor(t.ink || t.foreground, t.m3Orange || t.accent, controller?.wordmarkMix || 0);
  const brandInk = t.brandInk || t.ink || t.foreground;
  const orange = t.m3Orange || t.accent;
  const hostWin = globalThis.window;
  const canPaint = typeof hostWin?.paint_path === "function";

  let iconNode;
  if (!controller?.playing || !PathBuilder || !canPaint) {
    // Dual-layer sync svg() prevents async image() blank flash after entrance animation.
    iconNode = div()
      .relative()
      .w(size)
      .h(size)
      .flex_none()
      .child(
        svg(`${ASSETS}/m3-stamp-ink.svg`)
          .absolute()
          .top(0)
          .left(0)
          .size(size)
          .text_color(brandInk),
      )
      .child(
        svg(`${ASSETS}/m3-stamp-star.svg`)
          .absolute()
          .top(0)
          .left(0)
          .size(size)
          .text_color(orange),
      );
  } else {
    const frame = computeBrandFrame(controller.elapsedSec);
    const outerRing = buildRingPath(
      PathBuilder,
      RINGS.cx,
      RINGS.cy,
      RINGS.rOuter,
      frame.ringOuterProgress,
      RINGS.swOuter,
      scale,
    );
    const innerRing = buildRingPath(
      PathBuilder,
      RINGS.cx,
      RINGS.cy,
      RINGS.rInner,
      frame.ringInnerProgress,
      RINGS.swInner,
      scale,
    );
    const orbitTrail = buildOrbitTrailPath(PathBuilder, frame.orbitProgress, scale);
    const starPath =
      frame.starOpacity > 0
        ? buildStarPolygonPath(PathBuilder, frame.starX, frame.starY, frame.starScale, frame.starRotDeg, scale)
        : null;

    iconNode = div()
      .relative()
      .w(size)
      .h(size)
      .flex_none()
      .when(Boolean(outerRing), (el) =>
        el.child(hostWin.paint_path(outerRing, brandInk).absolute().top(0).left(0).w(size).h(size)),
      )
      .when(Boolean(innerRing), (el) =>
        el.child(hostWin.paint_path(innerRing, brandInk).absolute().top(0).left(0).w(size).h(size)),
      )
      .child(
        svg(`${ASSETS}/layer-skyline.svg`)
          .absolute()
          .left(0)
          .top(frame.skyDy * scale)
          .w(size)
          .h(size)
          .text_color(brandInk)
          .opacity(frame.skyOpacity),
      )
      .child(
        svg(`${ASSETS}/layer-sparkles.svg`)
          .absolute()
          .left(0)
          .top(0)
          .w(size)
          .h(size)
          .text_color(brandInk)
          .opacity(frame.sparklesOpacity),
      )
      .child(
        svg(`${ASSETS}/layer-left.svg`)
          .absolute()
          .left(frame.leftDx * scale)
          .top(frame.leftDy * scale)
          .w(size)
          .h(size)
          .text_color(brandInk)
          .opacity(frame.leftOpacity),
      )
      .child(
        svg(`${ASSETS}/layer-right.svg`)
          .absolute()
          .left(frame.rightDx * scale)
          .top(frame.rightDy * scale)
          .w(size)
          .h(size)
          .text_color(brandInk)
          .opacity(frame.rightOpacity),
      )
      .child(
        svg(`${ASSETS}/layer-center.svg`)
          .absolute()
          .left(0)
          .top(frame.centerY * scale)
          .w(size)
          .h(size)
          .text_color(brandInk)
          .opacity(frame.centerOpacity),
      )
      .when(Boolean(orbitTrail), (el) =>
        el.child(hostWin.paint_path(orbitTrail, brandInk).absolute().top(0).left(0).w(size).h(size)),
      )
      .when(Boolean(starPath), (el) =>
        el.child(hostWin.paint_path(starPath, orange).absolute().top(0).left(0).w(size).h(size)),
      );
  }

  return h_flex()
    .id("boo-brand-lockup")
    .flex_none()
    .items_center()
    .gap(wordmarkSize < 14 ? 6 : 9)
    .cursor_pointer()
    .tooltip("Hover or click to replay M3 stamp spring animation")
    .on_hover((hovered, cx) => controller?.handleHover?.(hovered, cx))
    .on_click((_e, cx) => controller?.startReplay?.(cx, { force: true, syncWordmark: Boolean(controller?.hovered) }))
    .child(div().relative().w(size).h(size).flex_none().child(iconNode))
    .child(
      div()
        .font_family(uiFont)
        .text_size(wordmarkSize)
        .font_weight(700)
        .text_color(wordmarkColor)
        .child("BOOASTRUM"),
    );
}
