// Pure geometry helper for top-rounded rail/bar polygons so fixed-width GPUI
// headers never bleed square corners outside rounded borders. Zero host imports.

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

/**
 * Computes a closed clockwise polygon for the intersection of the top strip
 * `y in [0, thickness]` with a top-rounded rectangle of width `width` and
 * corner radius `radius`.
 *
 * When `0 < thickness < radius`, both corners follow the exact circular arc
 * without relying on `arc_to` sweep-flag semantics.
 */
export function computeTopRailPoints(width, radius, thickness, segments = 12) {
  const w = Number(width);
  const h = Number(thickness);
  if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) {
    return [];
  }

  const r = Math.max(0, Math.min(Number(radius) || 0, w / 2));
  const segs = Math.max(2, Math.floor(Number(segments) || 12));

  if (r <= 0) {
    return [
      [0, 0],
      [w, 0],
      [w, h],
      [0, h],
      [0, 0],
    ];
  }

  const phiMax = h < r ? Math.acos(clamp((r - h) / r, -1, 1)) : Math.PI / 2;
  const pts = [[r, 0]];

  // Top-right corner arc centered at (w - r, r), sweeping from top downward.
  const rightCx = w - r;
  for (let i = 0; i <= segs; i += 1) {
    if (i === 0 && Math.abs(rightCx - r) < 1e-9) continue;
    const phi = (i / segs) * phiMax;
    const x = clamp(rightCx + r * Math.sin(phi), 0, w);
    const y = clamp(r - r * Math.cos(phi), 0, h);
    pts.push([x, y]);
  }

  // Straight side segments when the rail extends below the corner arcs.
  if (h > r) {
    pts.push([w, h]);
    pts.push([0, h]);
  }

  // Top-left corner arc centered at (r, r), sweeping from bottom upward back to (r, 0).
  for (let i = segs; i >= 0; i -= 1) {
    const phi = (i / segs) * phiMax;
    const x = clamp(r - r * Math.sin(phi), 0, w);
    const y = clamp(r - r * Math.cos(phi), 0, h);
    pts.push([x, y]);
  }

  return pts;
}

const TOP_RAIL_CACHE = new WeakMap();

export function buildTopRailPath(PathBuilder, width, radius, thickness, segments = 12) {
  if (!PathBuilder) return null;
  const cacheKey = `${width}:${radius}:${thickness}:${segments}`;
  let builderCache = TOP_RAIL_CACHE.get(PathBuilder);
  if (!builderCache) {
    builderCache = new Map();
    TOP_RAIL_CACHE.set(PathBuilder, builderCache);
  }
  if (builderCache.has(cacheKey)) {
    return builderCache.get(cacheKey);
  }

  const pts = computeTopRailPoints(width, radius, thickness, segments);
  if (pts.length < 3) return null;

  const builder = PathBuilder.fill();
  const [startX, startY] = pts[0];
  builder.move_to(startX, startY);

  const lastIdx = pts.length - 1;
  const [lastX, lastY] = pts[lastIdx];
  const closesOnFirst =
    Math.abs(lastX - startX) < 1e-9 && Math.abs(lastY - startY) < 1e-9;
  const end = closesOnFirst ? lastIdx : pts.length;

  for (let i = 1; i < end; i += 1) {
    builder.line_to(pts[i][0], pts[i][1]);
  }

  const built = builder.close().build();
  builderCache.set(cacheKey, built);
  return built;
}
