import test from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

import {
  PALETTES,
  DENSITY_TOKENS,
  mixHexColor,
  alpha,
  resolveEffectiveTheme,
  resolveFontStack,
  stepToneColor,
} from "../mods/booastrum-tonenote-proto/tokens.js";
import {
  TOTAL_DURATION_SEC,
  ORBIT_POINTS,
  solveSpring,
  sampleOrbitPoint,
  computeBrandFrame,
} from "../mods/booastrum-tonenote-proto/brand_math.js";
import { computeGlassPillMetrics } from "../mods/booastrum-tonenote-proto/glass_metrics.js";
import { computeTopRailPoints } from "../mods/booastrum-tonenote-proto/rounded_paths.js";
import {
  BOOASTRUM_LANES,
  SHOWCASE_ITEMS,
  formatCardDisplayId,
  filterBoardItems,
  groupItemsByLane,
} from "../mods/booastrum-tonenote-proto/data_model.js";

const UI_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const MOD_DIR = resolve(UI_ROOT, "mods/booastrum-tonenote-proto");

test("tokens: light & dark palettes match ToneNote C scheme and use GPUI-safe hex only", () => {
  assert.equal(PALETTES.light.bg, "#E9E4DB");
  assert.equal(PALETTES.light.bgSurface, "#FAF7F0");
  assert.equal(PALETTES.light.m3Orange, "#F23B00");
  assert.equal(PALETTES.dark.bg, "#161513");
  assert.equal(PALETTES.dark.bgSurface, "#24221E");
  assert.equal(PALETTES.dark.m3Orange, "#F23B00");

  const hexRe = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;
  for (const [mode, palette] of Object.entries(PALETTES)) {
    for (const [key, val] of Object.entries(palette)) {
      if (key === "mode") continue;
      assert.doesNotMatch(String(val), /rgba?\(/i, `${mode}.${key} must not use rgb/rgba`);
      assert.match(String(val), hexRe, `${mode}.${key} (${val}) must be valid #hex`);
    }
  }

  for (const densityKey of ["compact", "default", "spacious"]) {
    const d = DENSITY_TOKENS[densityKey];
    assert.ok(d, `missing density ${densityKey}`);
    assert.ok(d.laneWidth > 200 && d.cardTitleSize >= 12 && d.cardRadius >= 8);
  }
});

test("tokens: mixHexColor, alpha, resolveEffectiveTheme, resolveFontStack", () => {
  assert.equal(mixHexColor("#000000", "#FFFFFF", 0), "#000000");
  assert.equal(mixHexColor("#000000", "#FFFFFF", 1), "#FFFFFF");
  assert.equal(mixHexColor("#000000", "#FFFFFF", 0.5), "#808080");
  assert.equal(alpha("#F23B00", "1a"), "#F23B001A");

  assert.equal(resolveEffectiveTheme("light", "dark", "#000000"), "light");
  assert.equal(resolveEffectiveTheme("dark", "light", "#FFFFFF"), "dark");
  assert.equal(resolveEffectiveTheme("auto", "dark", "#FFFFFF"), "dark");
  assert.equal(resolveEffectiveTheme("auto", "", "#E9E4DB"), "light");
  assert.equal(resolveEffectiveTheme("auto", "", "#161513"), "dark");

  const fonts = resolveFontStack(["Menlo", "PingFang SC", "Inter"]);
  assert.equal(fonts.ui, "Inter");
  assert.equal(fonts.mono, "Menlo");
});

test("brand_math: spring overshoots then settles, orbit covers full arc", () => {
  assert.equal(solveSpring(0, 420, 17), 0);
  const peak = Math.max(
    ...[0.05, 0.1, 0.14, 0.18, 0.22, 0.26].map((t) => solveSpring(t, 420, 17)),
  );
  assert.ok(peak > 1.05, `expected underdamped overshoot > 1.05, got ${peak}`);
  const settled = solveSpring(TOTAL_DURATION_SEC, 420, 17);
  assert.ok(Math.abs(settled - 1) < 0.01, `expected spring to settle near 1, got ${settled}`);

  assert.equal(ORBIT_POINTS.length, 65);
  const start = sampleOrbitPoint(0);
  const end = sampleOrbitPoint(1);
  assert.deepEqual(start, { x: ORBIT_POINTS[0][0], y: ORBIT_POINTS[0][1] });
  assert.deepEqual(end, {
    x: ORBIT_POINTS[ORBIT_POINTS.length - 1][0],
    y: ORBIT_POINTS[ORBIT_POINTS.length - 1][1],
  });

  const f0 = computeBrandFrame(0);
  assert.equal(f0.ringOuterProgress, 0);
  assert.equal(f0.starOpacity, 0);

  const fMid = computeBrandFrame(0.5);
  assert.ok(fMid.centerOpacity > 0.9);
  assert.ok(fMid.ringOuterProgress > 0 && fMid.ringOuterProgress < 1);
  assert.equal(fMid.starOpacity, 1);

  const fEnd = computeBrandFrame(TOTAL_DURATION_SEC);
  assert.equal(fEnd.ringOuterProgress, 1);
  assert.equal(fEnd.ringInnerProgress, 1);
  assert.equal(fEnd.orbitProgress, 1);
  assert.ok(fEnd.sparklesOpacity > 0.95);
});

test("glass_metrics: computes pill left & width with measured and fallback widths", () => {
  const items = [
    { value: "beads", estimatedWidth: 80 },
    { value: "queue", estimatedWidth: 100 },
    { value: "deps", estimatedWidth: 120 },
  ];
  assert.deepEqual(computeGlassPillMetrics(items, "beads"), { left: 3, width: 80 });
  assert.deepEqual(computeGlassPillMetrics(items, "queue"), { left: 86, width: 100 });

  const measured = new Map([
    ["beads", 70],
    ["queue", 95],
  ]);
  assert.deepEqual(computeGlassPillMetrics(items, "deps", measured, { padding: 4, gap: 2 }), {
    left: 4 + 70 + 2 + 95 + 2,
    width: 120,
  });
});

test("data_model: showcase covers all 6 Booastrum lanes and filters accurately", () => {
  const grouped = groupItemsByLane(SHOWCASE_ITEMS, BOOASTRUM_LANES);
  for (const lane of BOOASTRUM_LANES) {
    assert.ok(
      grouped[lane.key].length >= 1,
      `expected at least 1 showcase card in lane "${lane.key}"`,
    );
  }

  const byProj = filterBoardItems(SHOWCASE_ITEMS, { projectFilter: "minervault" });
  assert.ok(byProj.length >= 2 && byProj.every((i) => i.projectId === "minervault"));

  const byEnv = filterBoardItems(SHOWCASE_ITEMS, { envFilter: "chenziyi" });
  assert.ok(byEnv.length >= 2 && byEnv.every((i) => i.env === "chenziyi"));

  const byQuery = filterBoardItems(SHOWCASE_ITEMS, { query: "rsc-714" });
  assert.equal(byQuery.length, 1);
  assert.equal(byQuery[0].id, "rsc-714");

  const beadsMode = filterBoardItems(SHOWCASE_ITEMS, { mode: "beads" });
  assert.ok(beadsMode.some((i) => i._displayColumn === "backlog"));
  assert.ok(beadsMode.some((i) => i._displayColumn === "blocked"));
});

test("assets & config: mod.json, layout, and SVGs are valid and isolated from booastrum-queue", async () => {
  const modJson = JSON.parse(await readFile(resolve(MOD_DIR, "mod.json"), "utf8"));
  assert.equal(modJson.place, "none");
  assert.equal(modJson.focusable, true);
  assert.ok(Array.isArray(modJson.palette) && modJson.palette.length >= 2);

  const layoutJson = JSON.parse(
    await readFile(resolve(UI_ROOT, "layouts/booastrum-tonenote-proto.json"), "utf8"),
  );
  const layoutText = JSON.stringify(layoutJson);
  assert.ok(layoutText.includes('"booastrum-tonenote-proto"'));
  assert.ok(!layoutText.includes('"booastrum-queue"'));

  const assetsDir = resolve(MOD_DIR, "assets");
  const topSvgs = (await readdir(assetsDir)).filter((f) => f.endsWith(".svg"));
  for (const name of [
    "m3-stamp-light.svg",
    "m3-stamp-dark.svg",
    "layer-center.svg",
    "layer-left.svg",
    "layer-right.svg",
    "layer-skyline.svg",
    "layer-sparkles.svg",
  ]) {
    assert.ok(topSvgs.includes(name), `missing SVG asset: ${name}`);
    const svgText = await readFile(resolve(assetsDir, name), "utf8");
    assert.match(svgText, /<svg[^>]*viewBox="0 0 256 256"/);
    assert.match(svgText, /<\/svg>\s*$/);
  }

  const icons = await readdir(resolve(assetsDir, "icons"));
  for (const icon of ["search.svg", "refresh.svg", "close.svg", "sun.svg", "moon.svg", "copy.svg"]) {
    assert.ok(icons.includes(icon), `missing icon: ${icon}`);
  }
});

test("data_model: formatCardDisplayId preserves tail & taskId with leading ellipsis", () => {
  assert.equal(formatCardDisplayId("rsc-711", null, 12), "rsc-711");
  assert.equal(formatCardDisplayId("rsc-711", "", 12), "rsc-711");
  assert.equal(formatCardDisplayId("rsc-714", 0, 14), "rsc-714 · #0");
  assert.equal(formatCardDisplayId("rsc-714", 91, 14), "rsc-714 · #91");

  const truncated = formatCardDisplayId("rsc-714", 91, 11);
  assert.ok(truncated.startsWith("…"), `expected leading ellipsis, got ${truncated}`);
  assert.equal(truncated.length, 11);
  assert.ok(truncated.endsWith("· #91"), `expected tail with taskId, got ${truncated}`);

  const longId = formatCardDisplayId("minervault-intake-421", 88, 11);
  assert.ok(longId.startsWith("…"));
  assert.equal(longId.length, 11);
  assert.ok(longId.endsWith("#88"));

  const tinyLimit = formatCardDisplayId("abcdefghij", null, 3);
  assert.equal(tinyLimit, "…ghij");
});

test("rounded_paths: computeTopRailPoints stays within rounded bounds and closes cleanly", () => {
  assert.deepEqual(computeTopRailPoints(0, 10, 2), []);
  assert.deepEqual(computeTopRailPoints(100, 10, 0), []);

  const cases = [
    [302, 13, 2],
    [302, 13, 3],
    [418, 13, 2],
    [200, 10, 14],
  ];

  for (const [width, radius, thickness] of cases) {
    const pts = computeTopRailPoints(width, radius, thickness, 12);
    assert.ok(pts.length >= 4, `expected polygon points for (${width}, ${radius}, ${thickness})`);
    assert.equal(pts[0][0], pts[pts.length - 1][0]);
    assert.equal(pts[0][1], pts[pts.length - 1][1]);

    const r = Math.min(radius, width / 2);
    let minX = Infinity;
    let maxX = -Infinity;
    for (const [x, y] of pts) {
      assert.ok(x >= -1e-9 && x <= width + 1e-9, `x=${x} out of [0, ${width}]`);
      assert.ok(y >= -1e-9 && y <= thickness + 1e-9, `y=${y} out of [0, ${thickness}]`);
      if (x < r && y < r) {
        const d2 = (x - r) ** 2 + (y - r) ** 2;
        assert.ok(d2 <= r ** 2 + 1e-6, `top-left point (${x}, ${y}) outside circle r=${r}`);
      }
      if (x > width - r && y < r) {
        const d2 = (x - (width - r)) ** 2 + (y - r) ** 2;
        assert.ok(d2 <= r ** 2 + 1e-6, `top-right point (${x}, ${y}) outside circle r=${r}`);
      }
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
    }

    if (thickness > 0 && thickness < r) {
      assert.ok(minX > 0, `expected left inset for (${width}, ${radius}, ${thickness}), got minX=${minX}`);
      assert.ok(maxX < width, `expected right inset for (${width}, ${radius}, ${thickness}), got maxX=${maxX}`);
    }
  }
});

test("tokens: stepToneColor uses inkFaint for pending/default contrast", () => {
  assert.equal(stepToneColor("pending", PALETTES.light), PALETTES.light.inkFaint);
  assert.equal(stepToneColor("pending", PALETTES.dark), PALETTES.dark.inkFaint);
  assert.equal(stepToneColor("unknown", PALETTES.light), PALETTES.light.inkFaint);
  assert.equal(stepToneColor("unknown", PALETTES.dark), PALETTES.dark.inkFaint);
});

test("brand assets & sync svg idle: dual-layer M3 stamp SVGs and brand.js tinting", async () => {
  const lightSvg = await readFile(resolve(MOD_DIR, "assets/m3-stamp-light.svg"), "utf8");
  const darkSvg = await readFile(resolve(MOD_DIR, "assets/m3-stamp-dark.svg"), "utf8");
  assert.match(lightSvg, /id="emblem-ink"\s+fill="#111111"/);
  assert.match(lightSvg, /id="emblem-star"\s+fill="#F23B00"/);
  assert.match(darkSvg, /id="emblem-ink"\s+fill="#F5F0E6"/);
  assert.match(darkSvg, /id="emblem-star"\s+fill="#F23B00"/);

  const inkSvg = await readFile(resolve(MOD_DIR, "assets/m3-stamp-ink.svg"), "utf8");
  const starSvg = await readFile(resolve(MOD_DIR, "assets/m3-stamp-star.svg"), "utf8");
  assert.match(inkSvg, /<svg[^>]*viewBox="0 0 256 256"/);
  assert.match(inkSvg, /id="emblem-ink"/);
  assert.doesNotMatch(inkSvg, /id="emblem-star"/);
  assert.match(starSvg, /<svg[^>]*viewBox="0 0 256 256"/);
  assert.match(starSvg, /id="emblem-star"/);
  assert.doesNotMatch(starSvg, /id="emblem-ink"/);

  const brandSrc = await readFile(resolve(MOD_DIR, "brand.js"), "utf8");
  assert.match(brandSrc, /svg\(`\$\{ASSETS\}\/m3-stamp-ink\.svg`\)[\s\S]*?\.text_color\(t\.brandInk\)/);
  assert.match(brandSrc, /svg\(`\$\{ASSETS\}\/m3-stamp-star\.svg`\)[\s\S]*?\.text_color\(t\.m3Orange\)/);
  assert.doesNotMatch(brandSrc, /opacity\(0\.001\)/);
});

test("rounded_paths: all density lane top rails stay inset within 13px inner corners", () => {
  for (const densityKey of ["compact", "default", "spacious"]) {
    const d = DENSITY_TOKENS[densityKey];
    const innerWidth = d.laneWidth - 2;
    const radius = 13;
    for (const thickness of [2, 3]) {
      const pts = computeTopRailPoints(innerWidth, radius, thickness, 12);
      assert.ok(pts.length >= 4, `expected points for ${densityKey} t=${thickness}`);
      assert.equal(pts[0][0], pts[pts.length - 1][0]);
      assert.equal(pts[0][1], pts[pts.length - 1][1]);
      let minX = Infinity;
      let maxX = -Infinity;
      for (const [x, y] of pts) {
        assert.ok(x >= -1e-9 && x <= innerWidth + 1e-9, `${densityKey} x=${x} out of range`);
        assert.ok(y >= -1e-9 && y <= thickness + 1e-9, `${densityKey} y=${y} out of range`);
        if (x < radius && y < radius) {
          assert.ok((x - radius) ** 2 + (y - radius) ** 2 <= radius ** 2 + 1e-6);
        }
        if (x > innerWidth - radius && y < radius) {
          assert.ok((x - (innerWidth - radius)) ** 2 + (y - radius) ** 2 <= radius ** 2 + 1e-6);
        }
        minX = Math.min(minX, x);
        maxX = Math.max(maxX, x);
      }
      assert.ok(minX > 0 && maxX < innerWidth, `${densityKey} t=${thickness} rail must inset from square corners`);
    }
  }
});

test("drawer: TextView elements explicitly bind theme text colors for dark/light readability", async () => {
  const drawerSrc = await readFile(resolve(MOD_DIR, "drawer.js"), "utf8");
  assert.match(drawerSrc, /TextView\.html\([\s\S]*?\.text_color\(t\.ink\)/);
  assert.match(drawerSrc, /TextView\.markdown\([\s\S]*?\.text_color\(t\.inkSecondary\)/);
});
