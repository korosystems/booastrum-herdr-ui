// ToneNote C design tokens, legacy Herdr theme bridge, and pure helpers for
// the formal booastrum-queue mod. Zero host imports so Node tests can import
// and verify every token and helper directly.
// All colors use #rgb / #rrggbb / #rrggbbaa (GPUI rejects rgba(...)).

export const PALETTES = {
  light: {
    mode: "light",
    bg: "#E9E4DB",
    bgRecessed: "#DDD6C9",
    bgSubtle: "#E0D9CD",
    bgStage: "#D6CEC0",
    bgSurface: "#FAF7F0",
    bgElevated: "#FFFEF8",
    bgInput: "#FFFEF9",
    bgHover: "#EFEAE0",
    bgSelected: "#F23B0014",
    selectionBg: "#F23B0029",

    ink: "#272727",
    inkSecondary: "#3E3B36",
    inkMuted: "#57524A",
    inkFaint: "#635D54",
    brandInk: "#111111",

    m3Orange: "#F23B00",
    m3OrangeHover: "#D93500",
    accentInk: "#B82D00",
    accentSoft: "#F23B001A",
    accentBorder: "#F23B0057",

    primary: "#272727",
    primaryHover: "#383530",
    inkOnPrimary: "#FAF7F0",
    inkOnAccent: "#FFFEF5",

    border: "#CFC6B7",
    borderSubtle: "#DBD3C6",
    borderStrong: "#B5AA98",
    borderInput: "#897E6D",
    borderHover: "#5E574D",

    glassBarBg: "#E9E4DBF0",
    glassBarBorder: "#2727271F",

    tabsTrack: "#D3CBBD",
    tabsTrackBorder: "#BFB5A4",
    tabsPill: "#FFFEF5",
    tabsPillBorder: "#2727271F",
    tabsSheenTop: "#FFFFFFD8",
    tabsSheenBottom: "#FFFFFF18",
    tabsText: "#4A463E",
    tabsTextActive: "#272727",

    hazardA: "#C92A12",
    hazardB: "#D3CBBD",

    success: "#2A6F4E",
    successSoft: "#2A6F4E1A",
    successBorder: "#2A6F4E4D",
    successInk: "#1F573C",

    warning: "#B86200",
    warningSoft: "#B862001C",
    warningBorder: "#B8620057",
    warningInk: "#8C4700",

    danger: "#C92A12",
    dangerSoft: "#C92A121A",
    dangerBorder: "#C92A1252",
    dangerInk: "#9E1F0C",

    info: "#4A5563",
    infoSoft: "#4A55631A",
    infoBorder: "#4A55634D",
    infoInk: "#3B4450",

    done: "#5B30BA",
    doneSoft: "#5B30BA1A",
    doneBorder: "#5B30BA52",
    doneInk: "#5B30BA",

    chipBg: "#DDD6C9",
    chipInk: "#3E3B36",
    kbdBg: "#E0D9CD",
    kbdBorder: "#B5AA98",
    terminalBg: "#1A1916",
    terminalBorder: "#34302A",
    terminalInk: "#EAE4D9",
    terminalMuted: "#9A9284",
  },
  dark: {
    mode: "dark",
    bg: "#161513",
    bgRecessed: "#12110F",
    bgSubtle: "#1E1C19",
    bgStage: "#25221E",
    bgSurface: "#24221E",
    bgElevated: "#2E2B26",
    bgInput: "#131210",
    bgHover: "#302C27",
    bgSelected: "#F23B001F",
    selectionBg: "#F23B003D",

    ink: "#F5F0E6",
    inkSecondary: "#DBD4C6",
    inkMuted: "#AEA698",
    inkFaint: "#958D80",
    brandInk: "#F5F0E6",

    m3Orange: "#F23B00",
    m3OrangeHover: "#FF521A",
    accentInk: "#FF8761",
    accentSoft: "#F23B0029",
    accentBorder: "#F23B006B",

    primary: "#F5F0E6",
    primaryHover: "#E5DED0",
    inkOnPrimary: "#161513",
    inkOnAccent: "#FFFEF5",

    border: "#34302A",
    borderSubtle: "#2A2722",
    borderStrong: "#4A443C",
    borderInput: "#615A4F",
    borderHover: "#7E7568",

    glassBarBg: "#161513EB",
    glassBarBorder: "#F5F0E617",

    tabsTrack: "#11100E",
    tabsTrackBorder: "#3E3931",
    tabsPill: "#3F3A33",
    tabsPillBorder: "#F5F0E64D",
    tabsSheenTop: "#F5F0E633",
    tabsSheenBottom: "#00000018",
    tabsText: "#B5AEA1",
    tabsTextActive: "#FAF7F0",

    hazardA: "#F23B00",
    hazardB: "#25221E",

    success: "#55B886",
    successSoft: "#55B88626",
    successBorder: "#55B8865C",
    successInk: "#8CD6B0",

    warning: "#F09A3E",
    warningSoft: "#F09A3E26",
    warningBorder: "#F09A3E5C",
    warningInk: "#F7BE7C",

    danger: "#F2573D",
    dangerSoft: "#F2573D26",
    dangerBorder: "#F2573D61",
    dangerInk: "#FF8E7A",

    info: "#9CA6B2",
    infoSoft: "#9CA6B224",
    infoBorder: "#9CA6B257",
    infoInk: "#C5CDD6",

    done: "#A78BFA",
    doneSoft: "#A78BFA26",
    doneBorder: "#A78BFA5C",
    doneInk: "#C4B5FD",

    chipBg: "#2E2B26",
    chipInk: "#DBD4C6",
    kbdBg: "#1E1C19",
    kbdBorder: "#4A443C",
    terminalBg: "#11100E",
    terminalBorder: "#2A2722",
    terminalInk: "#EAE4D9",
    terminalMuted: "#8F877A",
  },
};

export const DENSITY_TOKENS = {
  compact: {
    key: "compact",
    label: "Compact",
    laneWidth: 272,
    lanePad: 8,
    laneGap: 6,
    cardPadY: 7,
    cardPadX: 10,
    cardGap: 4,
    cardTitleSize: 13,
    cardTitleLineHeight: 1.31,
    cardRadius: 10,
    showSummary: false,
    showIssueType: false,
  },
  default: {
    key: "default",
    label: "Default",
    laneWidth: 304,
    lanePad: 10,
    laneGap: 8,
    cardPadY: 11,
    cardPadX: 12,
    cardGap: 6,
    cardTitleSize: 14,
    cardTitleLineHeight: 1.36,
    cardRadius: 14,
    showSummary: false,
    showIssueType: true,
  },
  spacious: {
    key: "spacious",
    label: "Spacious",
    laneWidth: 336,
    lanePad: 12,
    laneGap: 10,
    cardPadY: 14,
    cardPadX: 14,
    cardGap: 8,
    cardTitleSize: 15,
    cardTitleLineHeight: 1.4,
    cardRadius: 14,
    showSummary: true,
    showIssueType: true,
  },
};

export const THEME_PREF_KEY = "booastrum.tonenote.theme.v1";
export const DENSITY_PREF_KEY = "booastrum.tonenote.density.v1";

/**
 * Merges a ToneNote palette with every legacy Herdr `theme()` key so existing
 * board/inspector/deps/dialog helpers render with unified ToneNote colors.
 */
export function createToneNoteTheme(modeOrPalette = "light") {
  const p =
    typeof modeOrPalette === "string"
      ? PALETTES[modeOrPalette === "dark" ? "dark" : "light"]
      : modeOrPalette && typeof modeOrPalette === "object" && modeOrPalette.bg
        ? modeOrPalette
        : PALETTES.light;
  return {
    ...p,
    background: p.bg,
    canvas: p.bgRecessed,
    surface: p.bgSurface,
    chrome: p.bg,
    raised: p.bgElevated,
    popover: p.bgElevated,
    selected: p.bgSelected,
    hover: p.bgHover,
    border: p.border,
    input: p.borderInput,
    foreground: p.ink,
    muted: p.inkMuted,
    dim: p.inkFaint,
    accent: p.m3Orange,
    accent_foreground: p.inkOnAccent,
    solid: p.primary,
    solid_foreground: p.inkOnPrimary,
    working: p.info,
    blocked: p.warning,
    done: p.done,
    idle: p.inkFaint,
    ansi1: p.danger,
    ansi2: p.success,
    ansi3: p.warning,
    ansi5: p.done,
  };
}

function parseHexRgb(hex) {
  const raw = String(hex || "").trim().replace(/^#/, "");
  if (raw.length === 3) {
    const r = parseInt(raw[0] + raw[0], 16);
    const g = parseInt(raw[1] + raw[1], 16);
    const b = parseInt(raw[2] + raw[2], 16);
    return Number.isNaN(r + g + b) ? null : { r, g, b };
  }
  if (raw.length === 6 || raw.length === 8) {
    const r = parseInt(raw.slice(0, 2), 16);
    const g = parseInt(raw.slice(2, 4), 16);
    const b = parseInt(raw.slice(4, 6), 16);
    return Number.isNaN(r + g + b) ? null : { r, g, b };
  }
  return null;
}

function toHexByte(value) {
  const n = Math.max(0, Math.min(255, Math.round(value)));
  return n.toString(16).padStart(2, "0").toUpperCase();
}

export function mixHexColor(hexA, hexB, ratio) {
  const a = parseHexRgb(hexA);
  const b = parseHexRgb(hexB);
  if (!a || !b) return hexA;
  const t = Math.max(0, Math.min(1, Number(ratio) || 0));
  const r = a.r + (b.r - a.r) * t;
  const g = a.g + (b.g - a.g) * t;
  const bl = a.b + (b.b - a.b) * t;
  return `#${toHexByte(r)}${toHexByte(g)}${toHexByte(bl)}`;
}

export function alpha(hex, aa) {
  const raw = String(hex || "").trim();
  const suffix = String(aa || "FF").replace(/^#/, "").slice(0, 2).padStart(2, "0").toUpperCase();
  if (/^#[0-9a-fA-F]{6}$/.test(raw)) return `${raw.toUpperCase()}${suffix}`;
  if (/^#[0-9a-fA-F]{8}$/.test(raw)) return `${raw.slice(0, 7).toUpperCase()}${suffix}`;
  const rgb = parseHexRgb(raw);
  if (!rgb) return raw;
  return `#${toHexByte(rgb.r)}${toHexByte(rgb.g)}${toHexByte(rgb.b)}${suffix}`;
}

export function resolveEffectiveTheme(pref = "auto", hostAppearance = "", hostBgHex = "") {
  const p = String(pref || "auto").trim().toLowerCase();
  if (p === "light" || p === "dark") return p;
  const app = String(hostAppearance || "").trim().toLowerCase();
  if (app === "light" || app === "dark") return app;
  const rgb = parseHexRgb(hostBgHex);
  if (rgb) {
    const lum = (0.2126 * rgb.r + 0.7152 * rgb.g + 0.0722 * rgb.b) / 255;
    return lum >= 0.55 ? "light" : "dark";
  }
  return "light";
}

export function resolveToneNotePalette(themePref = "auto", hostAppearance = "", hostBgHex = "") {
  return createToneNoteTheme(resolveEffectiveTheme(themePref, hostAppearance, hostBgHex));
}

export function resolveFontStack(availableFonts = []) {
  const set = new Set((Array.isArray(availableFonts) ? availableFonts : []).map((f) => String(f || "").trim()));
  const pick = (candidates) => candidates.find((name) => set.has(name)) || null;
  const ui = pick([
    "Instrument Sans",
    "Inter",
    "MiSans",
    "HarmonyOS Sans SC",
    "PingFang SC",
    ".AppleSystemUIFont",
  ]);
  const mono = pick([
    "IBM Plex Mono",
    "SF Mono",
    "JetBrains Mono",
    "Menlo",
    "Monaco",
  ]);
  return {
    ui: ui || "PingFang SC",
    mono: mono || "Menlo",
  };
}

export function priorityPalette(priority, t) {
  switch (priority) {
    case 0:
      return { label: "P0", fg: t.dangerInk || t.ansi1, bg: t.dangerSoft || alpha(t.ansi1, "1A"), border: t.dangerBorder || alpha(t.ansi1, "52") };
    case 1:
      return { label: "P1", fg: t.warningInk || t.ansi3, bg: t.warningSoft || alpha(t.ansi3, "1C"), border: t.warningBorder || alpha(t.ansi3, "57") };
    case 2:
      return { label: "P2", fg: t.accentInk || t.accent, bg: t.accentSoft || alpha(t.accent, "1A"), border: t.accentBorder || alpha(t.accent, "57") };
    case 3:
      return { label: "P3", fg: t.inkMuted || t.muted, bg: t.chipBg || t.raised, border: t.border };
    case 4:
      return { label: "P4", fg: t.inkFaint || t.dim, bg: t.bgRecessed || t.background, border: t.borderSubtle || t.border };
    default:
      return null;
  }
}

export function stepToneColor(status, t) {
  switch (String(status || "").toLowerCase()) {
    case "done":
    case "passed":
    case "closed":
    case "approved":
      return t.success || t.ansi2;
    case "running":
    case "in_progress":
    case "working":
    case "active":
      return t.info || t.working || t.accent;
    case "failed":
    case "error":
    case "rejected":
      return t.danger || t.ansi1;
    case "needs_human":
    case "waiting_approval":
    case "blocked":
    case "action":
      return t.warning || t.blocked || t.ansi3;
    case "review":
      return t.done || t.ansi5;
    default:
      return t.inkFaint || t.dim || t.border;
  }
}

export function formatCardDisplayId(rawId, taskId = null, maxChars = 12) {
  const base = String(rawId || "");
  const full =
    taskId !== null && taskId !== undefined && taskId !== ""
      ? `${base} · #${taskId}`
      : base;
  const limit = Number.isFinite(Number(maxChars)) ? Number(maxChars) : 12;
  if (full.length <= limit) return full;
  return `…${full.slice(full.length - Math.max(4, limit - 1))}`;
}

function resolveStorage() {
  try {
    if (globalThis.localStorage && typeof globalThis.localStorage.getItem === "function") {
      return globalThis.localStorage;
    }
  } catch {
    // Ignore storage access errors.
  }
  try {
    if (globalThis.window?.localStorage && typeof globalThis.window.localStorage.getItem === "function") {
      return globalThis.window.localStorage;
    }
  } catch {
    // Ignore storage access errors.
  }
  return null;
}

export function readSavedThemePref(fallback = "auto") {
  try {
    const val = resolveStorage()?.getItem?.(THEME_PREF_KEY);
    if (val === "auto" || val === "light" || val === "dark") return val;
  } catch {
    // Ignore storage read errors.
  }
  return fallback;
}

export function saveThemePref(pref) {
  try {
    const next = pref === "light" || pref === "dark" ? pref : "auto";
    resolveStorage()?.setItem?.(THEME_PREF_KEY, next);
  } catch {
    // Ignore storage write errors.
  }
}

export function readSavedDensityPref(fallback = "default") {
  try {
    const val = resolveStorage()?.getItem?.(DENSITY_PREF_KEY);
    if (val && DENSITY_TOKENS[val]) return val;
  } catch {
    // Ignore storage read errors.
  }
  return fallback;
}

export function saveDensityPref(pref) {
  try {
    const next = DENSITY_TOKENS[pref] ? pref : "default";
    resolveStorage()?.setItem?.(DENSITY_PREF_KEY, next);
  } catch {
    // Ignore storage write errors.
  }
}
