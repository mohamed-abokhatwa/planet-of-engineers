// Interactive chart for tool results: touch and slide to read values.
import { useMemo, useState } from 'react';
import { PanResponder, View, type GestureResponderEvent } from 'react-native';
import Svg, { Circle, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import type { ChartColor, ChartDef } from '../tools/chart';
import { chartScale, tickLabel, valueAt } from '../tools/chartScale';
import { fmtNum } from '../lib/format';
import { fonts, space, useColors } from '../theme';
import { useApp } from '../lib/store';
import { Card, Row, Txt, haptic } from './ui';

const PAD = { l: 46, r: 12, t: 14, b: 30 };

export function Chart({ def }: { def: ChartDef }) {
  const colors = useColors();
  const { tr } = useApp();
  const [w, setW] = useState(0);
  const [cursor, setCursor] = useState<number | null>(null); // data x
  const sc = useMemo(() => chartScale(def), [def]);
  const bars = def.series.some((s) => s.kind === 'bar');

  const pw = Math.max(1, w - PAD.l - PAD.r);
  let ph = 190;
  if (sc && def.equal) ph = Math.min(320, Math.max(150, (pw * (sc.y1 - sc.y0)) / (sc.x1 - sc.x0 || 1)));
  const H = ph + PAD.t + PAD.b;

  const col = (c?: ChartColor) =>
    ({ accent: colors.accent, cyan: colors.cyan, good: colors.good, warn: colors.warn, bad: colors.bad, muted: colors.textMuted })[c ?? 'accent'];

  const lx = (x: number) => (def.x.log ? Math.log10(Math.max(x, 1e-300)) : x);
  const X = (x: number) => (sc ? PAD.l + ((lx(x) - lx(sc.x0)) / (lx(sc.x1) - lx(sc.x0) || 1)) * pw : 0);
  const Y = (y: number) => {
    if (!sc) return 0;
    const f = (y - sc.y0) / (sc.y1 - sc.y0 || 1);
    return def.yDown ? PAD.t + f * ph : PAD.t + ph - f * ph;
  };
  const invX = (px: number) => {
    if (!sc) return 0;
    const u = lx(sc.x0) + ((px - PAD.l) / pw) * (lx(sc.x1) - lx(sc.x0));
    return def.x.log ? 10 ** u : u;
  };

  // Touch: slide a cursor along x. Horizontal moves capture the gesture; vertical ones let the screen scroll.
  const setFrom = (e: GestureResponderEvent) => {
    if (!sc) return;
    const px = Math.min(PAD.l + pw, Math.max(PAD.l, e.nativeEvent.locationX));
    const x = invX(px);
    if (bars) {
      const i = Math.round(x);
      setCursor((prev) => {
        if (prev !== i) haptic.select();
        return i;
      });
    } else setCursor(x);
  };
  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > Math.abs(g.dy) && Math.abs(g.dx) > 4,
        onPanResponderGrant: setFrom,
        onPanResponderMove: setFrom,
        onPanResponderTerminationRequest: () => false,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [sc, w, def],
  );

  if (!sc) return null;

  const path = (pts: [number, number][]) => pts.filter(([x]) => !def.x.log || x > 0).map(([x, y], i) => `${i ? 'L' : 'M'}${X(x).toFixed(1)},${Y(y).toFixed(1)}`).join('');
  const base = Y(Math.min(Math.max(0, sc.y0), sc.y1));

  // Marker labels: try four spots around each point and keep the first that does not overlap an earlier label.
  const boxes: [number, number, number, number][] = [];
  const labelled = (def.markers ?? [])
    .filter((m) => Number.isFinite(m.x) && Number.isFinite(m.y))
    .map((m) => {
      const px = X(m.x);
      const py = Y(m.y);
      const tw = tr(m.label).length * 6.3 + 2;
      const spots: [number, number, 'start' | 'end'][] = [
        [px + 7, py - 7, 'start'], [px - 7, py - 7, 'end'], [px + 7, py + 15, 'start'], [px - 7, py + 15, 'end'],
      ];
      const box = ([x, y, a]: [number, number, 'start' | 'end']): [number, number, number, number] => (a === 'start' ? [x, y - 10, x + tw, y + 2] : [x - tw, y - 10, x, y + 2]);
      const inside = (b: [number, number, number, number]) => b[0] >= PAD.l && b[2] <= PAD.l + pw + 8 && b[1] >= 0 && b[3] <= PAD.t + ph + 4;
      const free = (b: [number, number, number, number]) => boxes.every((o) => b[2] < o[0] || b[0] > o[2] || b[3] < o[1] || b[1] > o[3]);
      const pick = spots.find((sp) => inside(box(sp)) && free(box(sp))) ?? spots.find((sp) => inside(box(sp))) ?? spots[0];
      boxes.push(box(pick));
      return { m, lx: pick[0], ly: pick[1], anchor: pick[2] };
    });

  const readout: { name: string; color: string; text: string }[] = [];
  if (cursor !== null) {
    if (bars) {
      const s = def.series[0];
      const p = s.points.find(([x]) => x === cursor);
      if (p) readout.push({ name: tr(def.categories?.[cursor] ?? s.name), color: col(s.color), text: `${fmtNum(p[1], 2)}${def.y.unit ? ` ${def.y.unit}` : ''}` });
    } else {
      for (const s of def.series) {
        const y = valueAt(s.points, cursor);
        if (y !== null) readout.push({ name: tr(s.name), color: col(s.color), text: `${fmtNum(y, 3)}${def.y.unit ? ` ${def.y.unit}` : ''}` });
      }
    }
  }

  return (
    <Card style={{ marginTop: space.md }}>
      <Txt v="heading" style={{ fontSize: 14.5, marginBottom: 2 }}>
        {tr(def.title)}
      </Txt>
      <Txt v="small" style={{ fontSize: 11.5, minHeight: 16, color: cursor === null ? colors.textFaint : colors.text, writingDirection: 'ltr' }} numberOfLines={2}>
        {cursor === null
          ? tr({ en: 'Touch and slide across the graph to read values', ar: 'المس الرسم واسحب أفقيًا لقراءة القيم' })
          : bars
            ? readout.map((r) => `${r.name}: ${r.text}`).join('   ')
            : `${tr(def.x.label) || 'x'} = ${fmtNum(cursor, 3)}${def.x.unit ? ` ${def.x.unit}` : ''}   ${readout.map((r) => `${r.name}: ${r.text}`).join('   ')}`}
      </Txt>
      <View
        style={{ height: H, direction: 'ltr', userSelect: 'none' } as object}
        onLayout={(e) => setW(e.nativeEvent.layout.width)}
        onTouchStart={setFrom}
        {...pan.panHandlers}
        accessible
        accessibilityLabel={`${tr(def.title)}. ${tr(def.x.label)}, ${tr(def.y.label)}`}
      >
        {w > 0 ? (
          <Svg width={w} height={H}>
            {/* grid + y ticks */}
            {sc.yTicks.map((v) => (
              <G key={`y${v}`}>
                <Line x1={PAD.l} x2={PAD.l + pw} y1={Y(v)} y2={Y(v)} stroke={colors.line} strokeWidth={v === 0 ? 1.4 : 1} />
                <SvgText x={PAD.l - 6} y={Y(v) + 3.5} fontSize={10} fill={colors.textMuted} textAnchor="end" fontFamily={fonts.mono}>
                  {tickLabel(v)}
                </SvgText>
              </G>
            ))}
            {sc.xTicks.map((v) => (
              <G key={`x${v}`}>
                <Line x1={X(v)} x2={X(v)} y1={PAD.t} y2={PAD.t + ph} stroke={colors.line} strokeWidth={v === 0 ? 1.4 : 1} />
                <SvgText x={X(v)} y={PAD.t + ph + 14} fontSize={10} fill={colors.textMuted} textAnchor="middle" fontFamily={fonts.mono}>
                  {def.x.log ? `10${superscript(Math.round(Math.log10(v)))}` : tickLabel(v)}
                </SvgText>
              </G>
            ))}
            {bars &&
              (def.categories ?? []).map((c, i) => (
                <SvgText key={`c${i}`} x={X(i)} y={PAD.t + ph + 14} fontSize={10.5} fill={colors.textMuted} textAnchor="middle" fontFamily={fonts.mono}>
                  {tr(c)}
                </SvgText>
              ))}
            {/* reference lines */}
            {(def.hlines ?? []).map((h, i) => (
              <G key={`h${i}`}>
                <Line x1={PAD.l} x2={PAD.l + pw} y1={Y(h.y)} y2={Y(h.y)} stroke={col(h.color)} strokeWidth={1.2} strokeDasharray="5 4" />
                {tr(h.label) ? (
                  <SvgText x={PAD.l + 3} y={Y(h.y) - 4} fontSize={9.5} fill={col(h.color)} textAnchor="start">
                    {tr(h.label)}
                  </SvgText>
                ) : null}
              </G>
            ))}
            {(def.vlines ?? []).map((v, i) => (
              <G key={`v${i}`}>
                <Line x1={X(v.x)} x2={X(v.x)} y1={PAD.t} y2={PAD.t + ph} stroke={col(v.color)} strokeWidth={1.1} strokeDasharray="4 4" />
                {tr(v.label) ? (
                  <SvgText x={X(v.x) + (X(v.x) + 6 * tr(v.label).length > PAD.l + pw ? -3 : 3)} y={PAD.t + 10 + i * 11} fontSize={9.5} fill={col(v.color)} textAnchor={X(v.x) + 6 * tr(v.label).length > PAD.l + pw ? 'end' : 'start'}>
                    {tr(v.label)}
                  </SvgText>
                ) : null}
              </G>
            ))}
            {/* series */}
            {def.series.map((s, i) => {
              const c = col(s.color);
              if (s.kind === 'bar') {
                const bw = Math.min(46, (pw / Math.max(1, s.points.length)) * 0.6);
                return (
                  <G key={`s${i}`}>
                    {s.points.map(([x, y]) => (
                      <Rect key={x} x={X(x) - bw / 2} y={Math.min(Y(y), base)} width={bw} height={Math.max(1, Math.abs(Y(y) - base))} rx={4} fill={c} opacity={cursor === x ? 1 : 0.75} />
                    ))}
                  </G>
                );
              }
              const d = path(s.points);
              if (!d) return null;
              const first = s.points[0];
              const last = s.points[s.points.length - 1];
              return (
                <G key={`s${i}`}>
                  {s.fill ? <Path d={`${d}L${X(last[0]).toFixed(1)},${base}L${X(first[0]).toFixed(1)},${base}Z`} fill={c} opacity={0.13} /> : null}
                  <Path d={d} stroke={c} strokeWidth={2.2} fill="none" strokeDasharray={s.dashed ? '6 5' : undefined} strokeLinejoin="round" strokeLinecap="round" />
                </G>
              );
            })}
            {/* markers */}
            {labelled.map(({ m, lx: tx, ly: ty, anchor }, i) => (
              <G key={`m${i}`}>
                <Circle cx={X(m.x)} cy={Y(m.y)} r={5} fill={col(m.color)} stroke={colors.surface} strokeWidth={2} />
                <SvgText x={tx} y={ty} fontSize={10} fill={col(m.color)} textAnchor={anchor} fontFamily={fonts.monoSemi}>
                  {tr(m.label)}
                </SvgText>
              </G>
            ))}
            {/* cursor */}
            {cursor !== null && !bars ? (
              <G>
                <Line x1={X(cursor)} x2={X(cursor)} y1={PAD.t} y2={PAD.t + ph} stroke={colors.text} strokeWidth={1} opacity={0.5} />
                {def.series.map((s, i) => {
                  const y = valueAt(s.points, cursor);
                  return y === null ? null : <Circle key={`c${i}`} cx={X(cursor)} cy={Y(y)} r={4} fill={col(s.color)} />;
                })}
              </G>
            ) : null}
          </Svg>
        ) : null}
      </View>
      <Txt v="small" center style={{ fontSize: 11, color: colors.textMuted, marginTop: 2 }}>
        {tr(def.x.label) ? `${tr(def.x.label)}${def.x.unit ? ` (${def.x.unit})` : ''}  ·  ` : ''}
        {tr({ en: 'vertical', ar: 'الرأسي' })}: {tr(def.y.label)}
        {def.y.unit ? ` (${def.y.unit})` : ''}
      </Txt>
      {def.series.length > 1 ? (
        <Row gap={12} style={{ flexWrap: 'wrap', marginTop: 6, justifyContent: 'center' }}>
          {def.series.map((s, i) => (
            <Row key={i} gap={5}>
              <View style={{ width: 14, height: 3, borderRadius: 2, backgroundColor: col(s.color), opacity: s.dashed ? 0.6 : 1 }} />
              <Txt v="small" style={{ fontSize: 11 }}>
                {tr(s.name)}
              </Txt>
            </Row>
          ))}
        </Row>
      ) : null}
    </Card>
  );
}

const SUP: Record<string, string> = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
const superscript = (n: number) => String(n).split('').map((c) => SUP[c] ?? c).join('');
