// Pure spring physics and orbit sampling math matching BooastrumM3AnimatedIcon.tsx.
// Zero host imports so Node tests can verify every curve directly.

export const CENTER_SPRING_CONFIG = { stiffness: 420, damping: 17 };
export const TOTAL_DURATION_SEC = 1.35;

export const RINGS = {
  cx: 128.0,
  cy: 128.0,
  rOuter: 103.63,
  rInner: 94.65,
  swOuter: 3.4,
  swInner: 5.8,
};

export const STAR_REST = { cx: 178.39, cy: 75.5 };

// 65 pre-sampled orbit coordinates verbatim from BooastrumM3AnimatedIcon.tsx
export const ORBIT_POINTS = [
  [24.1, 161.2],
  [22.0, 165.0],
  [20.3, 168.6],
  [19.1, 172.0],
  [18.4, 175.3],
  [18.1, 178.5],
  [18.3, 181.4],
  [18.9, 184.1],
  [20.0, 186.6],
  [21.6, 188.8],
  [23.6, 190.9],
  [26.0, 192.6],
  [28.9, 194.2],
  [32.1, 195.4],
  [35.8, 196.4],
  [39.9, 197.2],
  [44.3, 197.6],
  [49.1, 197.8],
  [54.2, 197.7],
  [59.7, 197.3],
  [65.4, 196.7],
  [71.4, 195.7],
  [77.6, 194.6],
  [84.0, 193.1],
  [90.6, 191.4],
  [97.4, 189.4],
  [104.3, 187.2],
  [111.3, 184.8],
  [118.4, 182.2],
  [125.5, 179.3],
  [132.6, 176.2],
  [139.7, 173.0],
  [146.7, 169.6],
  [153.7, 166.0],
  [160.6, 162.3],
  [167.3, 158.5],
  [173.9, 154.5],
  [180.2, 150.4],
  [186.4, 146.3],
  [192.3, 142.1],
  [197.9, 137.9],
  [203.3, 133.6],
  [208.3, 129.4],
  [213.0, 125.1],
  [217.3, 120.9],
  [221.3, 116.7],
  [224.8, 112.6],
  [228.0, 108.6],
  [230.7, 104.7],
  [233.1, 100.8],
  [234.9, 97.2],
  [236.3, 93.6],
  [237.3, 90.2],
  [237.5, 87.0],
  [235.0, 83.6],
  [230.2, 80.5],
  [223.6, 77.9],
  [215.8, 76.0],
  [207.6, 74.8],
  [199.6, 74.2],
  [192.3, 74.1],
  [186.3, 74.4],
  [181.9, 74.9],
  [179.2, 75.3],
  [178.4, 75.5]
];

export const NORTH_STAR_D = "M 0.0 -13.3 c 0.2 0.1 0.4 0.1 0.7 0.2 c 0.3 0.9 0.6 1.9 0.8 2.8 c 0.2 0.8 0.5 1.5 0.8 2.3 c 0.1 0.4 0.2 0.7 0.3 1.1 c 0.2 0.8 0.5 1.4 1.0 2.1 c 0.3 0.4 0.5 0.8 0.7 1.3 c 0.0 0.0 0.0 0.0 0.3 0.1 c 0.4 0.2 0.7 0.4 1.0 0.7 c 0.7 0.5 1.3 0.7 2.1 1.0 c 0.6 0.2 1.2 0.4 1.8 0.7 c 0.2 0.1 0.4 0.2 0.6 0.2 c 0.6 0.3 1.0 0.6 1.6 0.9 c -0.4 0.8 -0.8 1.0 -1.7 1.3 c -0.6 0.2 -1.1 0.3 -1.7 0.4 c -0.8 0.2 -1.3 0.5 -2.0 0.9 c -0.2 0.1 -0.4 0.2 -0.7 0.3 c -1.5 0.7 -2.7 2.1 -3.3 3.7 c -0.0 0.1 -0.1 0.2 -0.1 0.3 c -0.1 0.4 -0.3 0.7 -0.4 1.1 c -0.4 1.1 -0.6 2.2 -0.9 3.4 c -0.0 0.2 -0.1 0.3 -0.1 0.5 c -0.0 0.1 -0.1 0.3 -0.1 0.4 c -0.1 0.4 -0.3 0.7 -0.6 1.1 c -0.1 -0.1 -0.1 -0.1 -0.7 -0.3 c -0.1 -0.4 -0.2 -0.7 -0.3 -1.1 c -0.0 -0.1 -0.1 -0.2 -0.1 -0.3 c -0.2 -0.7 -0.3 -1.3 -0.5 -2.0 c -0.6 -2.4 -1.7 -4.8 -3.7 -6.4 c -0.6 -0.4 -1.3 -0.6 -2.0 -0.9 c -0.2 -0.1 -0.4 -0.2 -0.6 -0.2 c -0.8 -0.3 -1.6 -0.5 -2.5 -0.6 c -0.2 -0.0 -0.3 -0.1 -0.5 -0.1 c -0.4 -0.1 -0.7 -0.1 -1.1 -0.2 c -0.2 -0.3 -0.3 -0.5 -0.5 -0.8 c 0.7 -0.6 1.5 -1.0 2.4 -1.3 c 0.1 -0.1 0.3 -0.1 0.4 -0.2 c 0.8 -0.3 1.6 -0.6 2.4 -0.9 c 0.5 -0.2 0.9 -0.4 1.3 -0.6 c 0.1 -0.1 0.2 -0.1 0.3 -0.2 c 1.6 -0.9 2.6 -2.2 3.2 -4.0 c 0.0 -0.1 0.1 -0.3 0.1 -0.4 c 0.1 -0.3 0.2 -0.6 0.2 -0.8 c 0.1 -0.3 0.2 -0.5 0.2 -0.8 c 0.2 -0.7 0.4 -1.3 0.5 -2.0 c 0.0 -0.1 0.1 -0.3 0.1 -0.4 c 0.1 -0.3 0.1 -0.5 0.2 -0.8 c 0.2 -1.1 0.2 -1.1 0.7 -1.5 Z";

const ORBIT_CUM_LEN = (() => {
  const acc = [0];
  let total = 0;
  for (let i = 1; i < ORBIT_POINTS.length; i += 1) {
    const dx = ORBIT_POINTS[i][0] - ORBIT_POINTS[i - 1][0];
    const dy = ORBIT_POINTS[i][1] - ORBIT_POINTS[i - 1][1];
    total += Math.hypot(dx, dy);
    acc.push(total);
  }
  return acc;
})();

export const ORBIT_TOTAL_LEN = ORBIT_CUM_LEN[ORBIT_CUM_LEN.length - 1] || 1;

export function solveSpring(t, stiffness, damping, mass = 1) {
  if (t <= 0) return 0;
  const w0 = Math.sqrt(stiffness / mass);
  const zeta = damping / (2 * Math.sqrt(stiffness * mass));
  if (zeta < 1) {
    const wd = w0 * Math.sqrt(1 - zeta * zeta);
    return (
      1 -
      Math.exp(-zeta * w0 * t) *
        (Math.cos(wd * t) + (zeta / Math.sqrt(1 - zeta * zeta)) * Math.sin(wd * t))
    );
  }
  return 1 - Math.exp(-w0 * t) * (1 + w0 * t);
}

export function clamp01(value) {
  if (value <= 0) return 0;
  if (value >= 1) return 1;
  return value;
}

export function sampleOrbitPoint(u) {
  const clamped = clamp01(Number(u) || 0);
  if (clamped <= 0) return { x: ORBIT_POINTS[0][0], y: ORBIT_POINTS[0][1] };
  if (clamped >= 1) {
    const last = ORBIT_POINTS[ORBIT_POINTS.length - 1];
    return { x: last[0], y: last[1] };
  }
  const target = clamped * ORBIT_TOTAL_LEN;
  let lo = 0;
  let hi = ORBIT_CUM_LEN.length - 1;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (ORBIT_CUM_LEN[mid] <= target) lo = mid;
    else hi = mid;
  }
  const segStart = ORBIT_CUM_LEN[lo];
  const segLen = Math.max(1e-6, ORBIT_CUM_LEN[hi] - segStart);
  const localT = (target - segStart) / segLen;
  const a = ORBIT_POINTS[lo];
  const b = ORBIT_POINTS[hi];
  return {
    x: a[0] + (b[0] - a[0]) * localT,
    y: a[1] + (b[1] - a[1]) * localT,
  };
}

export function sampleOrbitSlice(u, maxPoints = 48) {
  const progress = clamp01(Number(u) || 0);
  if (progress <= 0) return [];
  const count = Math.max(2, Math.round(maxPoints * progress));
  const out = [];
  for (let i = 0; i <= count; i += 1) {
    out.push(sampleOrbitPoint((i / count) * progress));
  }
  return out;
}

export function computeBrandFrame(t) {
  const time = Math.max(0, Number(t) || 0);
  const easeOut = (u) => 1 - Math.pow(1 - clamp01(u), 3);

  // 1. Center Bangboo (0.00s)
  const cP = solveSpring(time, CENTER_SPRING_CONFIG.stiffness, CENTER_SPRING_CONFIG.damping);
  const centerProgress = clamp01(cP);
  const centerY = (1 - cP) * 34;
  const centerOpacity = clamp01(time / 0.08);

  // 2. Left & Right Bangboos (0.11s / 0.15s)
  const lP = solveSpring(time - 0.11, 380, 16);
  const leftDx = (1 - lP) * 18;
  const leftDy = (1 - lP) * 28;
  const leftOpacity = clamp01((time - 0.11) / 0.08);

  const rP = solveSpring(time - 0.15, 380, 16);
  const rightDx = (1 - rP) * -18;
  const rightDy = (1 - rP) * 28;
  const rightOpacity = clamp01((time - 0.15) / 0.08);

  // 3. Skyline rise (0.16s)
  const sP = solveSpring(time - 0.16, 280, 20);
  const skyDy = (1 - sP) * 42;
  const skyOpacity = clamp01((time - 0.16) / 0.1);

  // 4. Outer double rings (0.26s - 1.03s)
  const ringOuterProgress = easeOut((time - 0.26) / 0.72);
  const ringInnerProgress = easeOut((time - 0.31) / 0.72);

  // 5. Star orbit + trail (0.28s - 0.96s)
  const uRaw = clamp01((time - 0.28) / 0.68);
  const orbitProgress =
    uRaw < 0.5 ? 4 * uRaw * uRaw * uRaw : 1 - Math.pow(-2 * uRaw + 2, 3) / 2;
  const starPt = sampleOrbitPoint(orbitProgress);
  const landP = time > 0.88 ? solveSpring(time - 0.88, 460, 15) : 1;
  const starScale =
    time < 0.28
      ? 0
      : time < 0.4
        ? 0.35 + 0.83 * ((time - 0.28) / 0.12)
        : time > 0.88
          ? 0.92 + 0.08 * landP + Math.sin(clamp01((time - 0.88) / 0.22) * Math.PI) * 0.26
          : 1.05;
  const starRotDeg = orbitProgress * 360;
  const starOpacity = time < 0.28 ? 0 : 1;

  // 6. Sparkles (0.94s)
  const spP = solveSpring(time - 0.94, 460, 15);
  const sparklesOpacity = time < 0.94 ? 0 : clamp01(spP);

  return {
    time,
    centerProgress,
    centerY,
    centerOpacity,
    leftDx,
    leftDy,
    leftOpacity,
    rightDx,
    rightDy,
    rightOpacity,
    skyDy,
    skyOpacity,
    ringOuterProgress,
    ringInnerProgress,
    orbitProgress,
    starX: starPt.x,
    starY: starPt.y,
    starScale,
    starRotDeg,
    starOpacity,
    sparklesOpacity,
  };
}
