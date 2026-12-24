// Pure layout calculation for the Liquid Glass sliding pill tabs.
// Zero host imports so Node tests can verify pill geometry directly.

export function computeGlassPillMetrics(
  items,
  activeValue,
  measuredWidths = null,
  { padding = 3, gap = 3, defaultWidth = 84 } = {},
) {
  const list = Array.isArray(items) ? items : [];
  if (list.length === 0) return { left: padding, width: defaultWidth };

  const getWidth = (item) => {
    const val = item?.value;
    let measured = null;
    if (measuredWidths instanceof Map) {
      measured = measuredWidths.get(val);
    } else if (measuredWidths && typeof measuredWidths === "object") {
      measured = measuredWidths[val];
    }
    if (typeof measured === "number" && Number.isFinite(measured) && measured > 0) {
      return measured;
    }
    return typeof item?.estimatedWidth === "number" && item.estimatedWidth > 0
      ? item.estimatedWidth
      : defaultWidth;
  };

  let cursor = padding;
  for (let i = 0; i < list.length; i += 1) {
    const item = list[i];
    const w = getWidth(item);
    if (item?.value === activeValue) {
      return { left: cursor, width: w };
    }
    cursor += w + gap;
  }
  return { left: padding, width: getWidth(list[0]) };
}
