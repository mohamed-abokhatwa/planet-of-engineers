// Axis ranges and ticks for src/components/Chart.tsx. Pure, so tests can check every tool's charts.
import type { ChartDef } from './chart';

/** "Nice" tick values (1, 2, 2.5, 5 × 10ⁿ) covering [lo, hi]. */
export function niceTicks(lo: number, hi: number, count = 5): number[] {
  if (!Number.isFinite(lo) || !Number.isFinite(hi)) return [];
  if (hi - lo < 1e-12) {
    const pad = Math.abs(lo) * 0.1 || 1;
    lo -= pad;
    hi += pad;
  }
  const raw = (hi - lo) / Math.max(1, count);
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = ([1, 2, 2.5, 5, 10].find((m) => m * mag >= raw) ?? 10) * mag;
  const start = Math.floor(lo / step + 1e-9) * step;
  const out: number[] = [];
  for (let v = start; v <= hi + step * 1e-6 && out.length < 50; v += step) out.push(Math.abs(v) < step * 1e-9 ? 0 : Number(v.toPrecision(12)));
  if (out[out.length - 1] < hi - step * 1e-6) out.push(Number((out[out.length - 1] + step).toPrecision(12)));
  return out;
}

/** Decade ticks for a log axis. */
export function logTicks(lo: number, hi: number): number[] {
  const out: number[] = [];
  for (let e = Math.floor(Math.log10(lo)); e <= Math.ceil(Math.log10(hi)); e++) out.push(10 ** e);
  return out;
}

export interface Scale {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  xTicks: number[];
  yTicks: number[];
}

/** Data range of a chart, with ticks; x0/x1/y0/y1 are the ends of the tick range. */
export function chartScale(def: ChartDef): Scale | null {
  const xs: number[] = [];
  const ys: number[] = [];
  const bars = def.series.some((s) => s.kind === 'bar');
  for (const s of def.series)
    for (const [x, y] of s.points) {
      if (Number.isFinite(x) && (!def.x.log || x > 0)) xs.push(x);
      if (Number.isFinite(y)) ys.push(y);
    }
  for (const m of def.markers ?? []) {
    if (Number.isFinite(m.x) && (!def.x.log || m.x > 0)) xs.push(m.x);
    if (Number.isFinite(m.y)) ys.push(m.y);
  }
  for (const h of def.hlines ?? []) if (Number.isFinite(h.y)) ys.push(h.y);
  for (const v of def.vlines ?? []) if (Number.isFinite(v.x) && (!def.x.log || v.x > 0)) xs.push(v.x);
  if (!xs.length || !ys.length) return null;
  if (bars || def.series.some((s) => s.fill)) ys.push(0);
  let [xlo, xhi] = [Math.min(...xs), Math.max(...xs)];
  let [ylo, yhi] = [Math.min(...ys), Math.max(...ys)];
  if (bars) {
    xlo = -0.5;
    xhi = (def.categories?.length ?? xs.length) - 0.5;
  }
  if (def.equal) {
    // same units per pixel is handled by the component; here make both spans equal and centred
    const span = Math.max(xhi - xlo, yhi - ylo) || 1;
    const cx = (xlo + xhi) / 2;
    const cy = (ylo + yhi) / 2;
    [xlo, xhi, ylo, yhi] = [cx - span / 2, cx + span / 2, cy - span / 2, cy + span / 2];
  }
  const yTicks = niceTicks(ylo, yhi, 4);
  if (def.x.log) {
    const xTicks = logTicks(xlo, xhi);
    return { x0: xTicks[0], x1: xTicks[xTicks.length - 1], y0: yTicks[0], y1: yTicks[yTicks.length - 1], xTicks, yTicks };
  }
  if (bars) return { x0: xlo, x1: xhi, y0: yTicks[0], y1: yTicks[yTicks.length - 1], xTicks: [], yTicks };
  const xTicks = niceTicks(xlo, xhi, 5);
  return { x0: xTicks[0], x1: xTicks[xTicks.length - 1], y0: yTicks[0], y1: yTicks[yTicks.length - 1], xTicks, yTicks };
}

/** y of a line series at x (linear interpolation; null outside its range). */
export function valueAt(points: [number, number][], x: number): number | null {
  if (!points.length) return null;
  for (let i = 1; i < points.length; i++) {
    const [xa, ya] = points[i - 1];
    const [xb, yb] = points[i];
    if ((x >= xa && x <= xb) || (x <= xa && x >= xb)) return xb === xa ? yb : ya + ((yb - ya) * (x - xa)) / (xb - xa);
  }
  return null;
}

/** Short tick label: 1.2k, 3.5M, 0.002… */
export function tickLabel(v: number): string {
  const a = Math.abs(v);
  if (a === 0) return '0';
  if (a >= 1e6) return `${Number((v / 1e6).toPrecision(3))}M`;
  if (a >= 1e4) return `${Number((v / 1e3).toPrecision(3))}k`;
  if (a < 1e-3) return v.toExponential(0);
  return String(Number(v.toPrecision(4)));
}
