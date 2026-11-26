// Interactive charts that tools can return next to their results. Drawn by src/components/Chart.tsx.
type T = { en: string; ar: string };

export type ChartColor = 'accent' | 'cyan' | 'good' | 'warn' | 'bad' | 'muted';

export interface ChartSeries {
  name: T;
  /** [x, y] points in order of x (for 'line'); for 'bar', x is the bar index. */
  points: [number, number][];
  color?: ChartColor;
  dashed?: boolean;
  /** Fill the area between the line and y = 0. */
  fill?: boolean;
  kind?: 'line' | 'bar';
}

export interface ChartMarker {
  x: number;
  y: number;
  label: T;
  color?: ChartColor;
}

export interface ChartDef {
  title: T;
  x: { label: T; unit?: string; log?: boolean };
  y: { label: T; unit?: string };
  series: ChartSeries[];
  markers?: ChartMarker[];
  /** Horizontal reference lines (limits, allowable values…). */
  hlines?: { y: number; label: T; color?: ChartColor }[];
  vlines?: { x: number; label: T; color?: ChartColor }[];
  /** Same scale on both axes (circles stay round). */
  equal?: boolean;
  /** Bar charts: one label per bar. */
  categories?: T[];
  /** Flip the y axis so positive values go down (e.g. depth). */
  yDown?: boolean;
}

/** n + 1 evenly spaced samples of f on [a, b]. */
export function sample(f: (x: number) => number, a: number, b: number, n = 60): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const x = a + ((b - a) * i) / n;
    const y = f(x);
    if (Number.isFinite(y)) out.push([x, y]);
  }
  return out;
}

/** Log-spaced samples (for Reynolds number axes and the like). */
export function sampleLog(f: (x: number) => number, a: number, b: number, n = 60): [number, number][] {
  const la = Math.log10(a);
  const lb = Math.log10(b);
  return sample((u) => f(10 ** u), la, lb, n).map(([u, y]) => [10 ** u, y]);
}
