/**
 * Scalloped (badge / rosette) outline as an SVG path, centred in a `size`×`size` box.
 * Pure function so it can be unit tested without React Native.
 */
export function scallopPath(size: number, inset = 0, bumps = 12, depth = 0.06): string {
  const c = size / 2;
  const outer = c - inset;
  const amp = outer * depth;
  const base = outer - amp;
  const steps = bumps * 8;
  let d = '';
  for (let i = 0; i <= steps; i += 1) {
    const t = (i / steps) * Math.PI * 2;
    const r = base + amp * Math.cos(bumps * t);
    const x = (c + r * Math.sin(t)).toFixed(2);
    const y = (c - r * Math.cos(t)).toFixed(2);
    d += i === 0 ? `M${x} ${y}` : `L${x} ${y}`;
  }
  return `${d}Z`;
}
