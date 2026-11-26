// Version 1.2 tools with interactive graphs. Same structure as defs-more.ts, plus `charts`.
import type { InputDef, ResultRow, ToolDef } from './defs';
import { sample, sampleLog, type ChartDef } from './chart';
import {
  WALL_MATERIALS,
  WAVE_SPEED,
  beamDiagrams,
  cashflow,
  colebrook,
  evm,
  footing,
  humidityRatio,
  mohr,
  operatingPoint,
  psychro,
  rcBeam,
  sunPosition,
  transmissibility,
  vibration,
  wallU,
  waterHammer,
} from './calc-graph';
import { ROUGHNESS, pipePressureDrop, voltageDrop, type Conductor, type PipeMaterial } from './calc';
import { FLUIDS, backupHours, euler, hydrostatic, quadratic, type EndCondition, type Fluid } from './calc-more';

type T = { en: string; ar: string };
const t = (en: string, ar: string): T => ({ en, ar });
type Vals = Record<string, number | string>;

const n = (v: Vals, k: string) => Number(v[k]);
const pos = (...xs: number[]) => xs.every((x) => Number.isFinite(x) && x > 0);
const fin = (...xs: number[]) => xs.every((x) => Number.isFinite(x));
const num = (key: string, label: T, def: number, unit?: string, showIf?: (v: Vals) => boolean): InputDef => ({ key, label, kind: 'number', default: def, unit, showIf });
const sel = (key: string, label: T, def: string, options: [string, T][], showIf?: (v: Vals) => boolean): InputDef => ({
  key, label, kind: 'select', default: def, options: options.map(([value, l]) => ({ value, label: l })), showIf,
});
const row = (label: T, value: ResultRow['value'], unit?: ResultRow['unit'], digits?: number, extra?: Partial<ResultRow>): ResultRow => ({ label, value, unit, digits, ...extra });
const hi = { highlight: true };
const hhmm = (h: number) => {
  const m = Math.round(h * 60);
  return `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};

const STRUCT = t('Structural', 'إنشائي');
const MECH = t('Mechanical', 'ميكانيكا');
const BUILD = t('Building & energy', 'المباني والطاقة');
const PM = t('Project & finance', 'المشاريع والتمويل');

const MATERIAL_OPTIONS: [string, T][] = [
  ['none', t('— none —', '— لا شيء —')],
  ['plaster', t('Cement plaster', 'لياسة أسمنتية')],
  ['brick', t('Brick', 'طوب')],
  ['block', t('Hollow concrete block', 'بلوك خرساني مفرغ')],
  ['concrete', t('Reinforced concrete', 'خرسانة مسلحة')],
  ['stone', t('Natural stone', 'حجر طبيعي')],
  ['gypsum', t('Gypsum board', 'ألواح جبس')],
  ['eps', t('EPS insulation', 'عزل EPS (فوم)')],
  ['xps', t('XPS insulation', 'عزل XPS')],
  ['rockwool', t('Rock wool', 'صوف صخري')],
  ['pu', t('Polyurethane foam', 'فوم بولي يوريثان')],
];

export const GRAPH_TOOLS: ToolDef[] = [
  // ───────── Structural ─────────
  {
    id: 'mohr',
    icon: 'ellipse-outline',
    group: STRUCT,
    title: t("Mohr's circle (plane stress)", 'دائرة مور (إجهاد مستوٍ)'),
    desc: t('Principal stresses, max shear and angles — drawn live', 'الإجهادات الرئيسية وأقصى قص والزوايا مع رسم حي'),
    inputs: [num('sx', t('Normal stress σx', 'الإجهاد العمودي σx'), 80, 'MPa'), num('sy', t('Normal stress σy', 'الإجهاد العمودي σy'), -20, 'MPa'), num('txy', t('Shear stress τxy', 'إجهاد القص τxy'), 30, 'MPa')],
    compute: (v) => {
      const [sx, sy, txy] = [n(v, 'sx'), n(v, 'sy'), n(v, 'txy')];
      if (!fin(sx, sy, txy)) return null;
      const r = mohr(sx, sy, txy);
      return {
        rows: [
          row(t('Principal stress σ1', 'الإجهاد الرئيسي σ1'), r.s1, 'MPa', 2, hi),
          row(t('Principal stress σ2', 'الإجهاد الرئيسي σ2'), r.s2, 'MPa', 2, hi),
          row(t('Maximum in-plane shear', 'أقصى قص في المستوى'), r.tmax, 'MPa', 2, hi),
          row(t('Centre (average stress)', 'المركز (الإجهاد المتوسط)'), r.center, 'MPa', 2),
          row(t('Principal angle θp', 'زاوية المستوى الرئيسي θp'), r.thetaP, '°', 2),
          row(t('Max-shear angle θs', 'زاوية أقصى قص θs'), r.thetaS, '°', 2),
        ],
        note: t('Tension positive. θ measured counter-clockwise from the x axis to the σ1 plane. On the circle, point X is (σx, τxy) and Y is (σy, −τxy).', 'الشد موجب. الزاوية θ عكس عقارب الساعة من المحور x إلى مستوى σ1. على الدائرة النقطة X هي (σx، τxy) و Y هي (σy، −τxy).'),
      };
    },
    charts: (v) => {
      const [sx, sy, txy] = [n(v, 'sx'), n(v, 'sy'), n(v, 'txy')];
      if (!fin(sx, sy, txy)) return null;
      const r = mohr(sx, sy, txy);
      const circle = sample((a) => a, 0, 2 * Math.PI, 90).map(([a]) => [r.center + r.radius * Math.cos(a), r.radius * Math.sin(a)] as [number, number]);
      return [{
        title: t("Mohr's circle", 'دائرة مور'),
        x: { label: t('Normal stress σ', 'الإجهاد العمودي σ'), unit: 'MPa' },
        y: { label: t('Shear stress τ', 'إجهاد القص τ'), unit: 'MPa' },
        equal: true,
        series: [
          { name: t('Circle', 'الدائرة'), points: circle, color: 'accent' },
          { name: t('Diameter X–Y', 'القطر X–Y'), points: [[sx, txy], [sy, -txy]], color: 'cyan', dashed: true },
        ],
        markers: [
          { x: sx, y: txy, label: t('X', 'X'), color: 'cyan' },
          { x: sy, y: -txy, label: t('Y', 'Y'), color: 'cyan' },
          { x: r.s1, y: 0, label: t('σ1', 'σ1'), color: 'good' },
          { x: r.s2, y: 0, label: t('σ2', 'σ2'), color: 'good' },
          { x: r.center, y: r.radius, label: t('τmax', 'τmax'), color: 'warn' },
        ],
      }];
    },
  },
  {
    id: 'rcbeam',
    icon: 'grid-outline',
    group: STRUCT,
    title: t('RC beam: steel for a moment', 'كمرة خرسانية: حديد العزم'),
    desc: t('Required As, minimum steel, bars and capacity curve (ACI)', 'مساحة الحديد المطلوبة والحد الأدنى والأسياخ ومنحنى القدرة (ACI)'),
    inputs: [
      num('Mu', t('Factored moment Mu', 'العزم المصعّد Mu'), 150, 'kN·m'),
      num('b', t('Width b', 'العرض b'), 300, 'mm'),
      num('d', t('Effective depth d', 'العمق الفعال d'), 540, 'mm'),
      num('fc', t("Concrete strength f'c", "مقاومة الخرسانة f'c"), 30, 'MPa'),
      num('fy', t('Steel yield fy', 'إجهاد خضوع الحديد fy'), 420, 'MPa'),
      sel('bar', t('Bar size', 'قطر السيخ'), '16', [['12', t('Ø12', 'Ø12')], ['16', t('Ø16', 'Ø16')], ['20', t('Ø20', 'Ø20')], ['25', t('Ø25', 'Ø25')], ['32', t('Ø32', 'Ø32')]]),
    ],
    compute: (v) => {
      const [Mu, b, d, fc, fy, bar] = [n(v, 'Mu'), n(v, 'b'), n(v, 'd'), n(v, 'fc'), n(v, 'fy'), n(v, 'bar')];
      if (!pos(Mu, b, d, fc, fy, bar)) return null;
      const r = rcBeam(b, d, fc, fy, Mu);
      if (!r.ok) {
        return {
          rows: [row(t('Section', 'المقطع'), t('Too small: increase b or d', 'صغير جدًا: زد العرض أو العمق'), undefined, undefined, { tone: 'bad', highlight: true }), row(t('Rn = Mu/(φbd²)', 'Rn = Mu/(φbd²)'), r.Rn, 'MPa', 2)],
          note: t('No singly reinforced solution: the concrete compression zone cannot carry this moment.', 'لا يوجد حل بتسليح مفرد: منطقة الضغط في الخرسانة لا تتحمل هذا العزم.'),
        };
      }
      const barArea = (Math.PI * bar * bar) / 4;
      const count = Math.max(2, Math.ceil(r.As / barArea - 1e-9));
      const ok = r.As <= r.asMax;
      return {
        rows: [
          row(t('Steel required As', 'الحديد المطلوب As'), r.asReq, 'mm²', 0),
          row(t('Minimum steel As,min', 'الحد الأدنى As,min'), r.asMin, 'mm²', 0),
          row(t('Steel to provide', 'الحديد المطلوب توفيره'), r.As, 'mm²', 0, hi),
          row(t('Bars', 'عدد الأسياخ'), `${count} Ø${bar}`, undefined, undefined, hi),
          row(t('Provided area', 'المساحة الموفرة'), count * barArea, 'mm²', 0),
          row(t('Steel ratio ρ', 'نسبة التسليح ρ'), (r.As / (b * d)) * 100, '%', 3),
          row(t('Neutral axis c/d', 'محور التعادل c/d'), r.cd, undefined, 3, { tone: ok ? 'good' : 'bad' }),
          row(t('Tension-controlled (c/d ≤ 0.375)?', 'محكوم بالشد (c/d ≤ 0.375)؟'), ok ? t('Yes', 'نعم') : t('No — use compression steel or a deeper section', 'لا — أضف حديد ضغط أو زد العمق'), undefined, undefined, { tone: ok ? 'good' : 'bad' }),
        ],
        note: t('ACI 318 rectangular stress block, φ = 0.9, β1 from f\'c. Check spacing, cover, shear, deflection and development length separately.', 'كتلة الإجهادات المستطيلة ACI 318، φ = 0.9، و β1 من f\'c. راجع التباعد والغطاء والقص والترخيم وطول التثبيت بشكل منفصل.'),
      };
    },
    charts: (v) => {
      const [Mu, b, d, fc, fy] = [n(v, 'Mu'), n(v, 'b'), n(v, 'd'), n(v, 'fc'), n(v, 'fy')];
      if (!pos(Mu, b, d, fc, fy)) return null;
      const r = rcBeam(b, d, fc, fy, Mu);
      const top = Math.max(r.asMax * 1.15, r.ok ? r.As * 1.2 : 0);
      const ch: ChartDef = {
        title: t('Moment capacity vs steel area', 'قدرة العزم مقابل مساحة الحديد'),
        x: { label: t('Steel area As', 'مساحة الحديد As'), unit: 'mm²' },
        y: { label: t('Capacity φMn', 'القدرة φMn'), unit: 'kN·m' },
        series: [{ name: t('φMn', 'φMn'), points: sample(r.capacity, 0, top, 60), color: 'accent', fill: true }],
        hlines: [{ y: Mu, label: t('Mu', 'Mu'), color: 'warn' }],
        vlines: [{ x: r.asMin, label: t('As,min', 'As,min'), color: 'muted' }, { x: r.asMax, label: t('Tension-controlled limit', 'حد التحكم بالشد'), color: 'bad' }],
        markers: r.ok ? [{ x: r.As, y: r.capacity(r.As), label: t('Your As', 'الحديد المطلوب'), color: 'good' }] : [],
      };
      return [ch];
    },
  },
  {
    id: 'footing',
    icon: 'square-outline',
    group: STRUCT,
    title: t('Isolated footing size & soil pressure', 'مقاس القاعدة المنفصلة وضغط التربة'),
    desc: t('Square footing from load and bearing capacity, with the pressure diagram', 'قاعدة مربعة من الحمل وقدرة التحمل مع مخطط الضغط'),
    inputs: [
      num('P', t('Column service load P', 'حمل العمود التشغيلي P'), 1200, 'kN'),
      num('qa', t('Allowable bearing pressure', 'جهد التربة المسموح'), 200, 'kPa'),
      num('extra', t('Footing + soil weight allowance', 'إضافة وزن القاعدة والردم'), 10, '%'),
      num('M', t('Moment (one direction)', 'العزم (اتجاه واحد)'), 80, 'kN·m'),
    ],
    compute: (v) => {
      const [P, qa, extra, M] = [n(v, 'P'), n(v, 'qa'), n(v, 'extra'), n(v, 'M')];
      if (!pos(P, qa) || !(extra >= 0) || !(M >= 0)) return null;
      const r = footing(P, qa, extra, M);
      if (!Number.isFinite(r.qmax)) {
        return {
          rows: [row(t('Footing size B × B', 'مقاس القاعدة B × B'), `${r.B.toFixed(2)} × ${r.B.toFixed(2)}`, 'm'), row(t('Eccentricity e = M/P', 'اللامركزية e = M/P'), r.e, 'm', 3), row(t('Stability', 'الاتزان'), t('Overturning: e ≥ B/2 — enlarge the footing', 'انقلاب: e ≥ B/2 — كبّر القاعدة'), undefined, undefined, { tone: 'bad', highlight: true })],
        };
      }
      const ok = r.qmax <= qa;
      return {
        rows: [
          row(t('Required area', 'المساحة المطلوبة'), r.area, 'm²', 2),
          row(t('Footing size B × B', 'مقاس القاعدة B × B'), `${r.B.toFixed(2)} × ${r.B.toFixed(2)}`, 'm', undefined, hi),
          row(t('Eccentricity e = M/P', 'اللامركزية e = M/P'), r.e, 'm', 3),
          row(t('Kern limit B/6', 'حد اللب B/6'), r.B / 6, 'm', 3, { tone: r.e <= r.B / 6 ? 'good' : 'bad' }),
          row(t('Maximum soil pressure', 'أقصى ضغط على التربة'), r.qmax, 'kPa', 1, { highlight: true, tone: ok ? 'good' : 'bad' }),
          row(t('Minimum soil pressure', 'أقل ضغط على التربة'), r.qmin, 'kPa', 1),
        ],
        note: t('Square footing sized for the vertical load, then checked with the moment. If e > B/6 part of the base lifts off: enlarge B (it is not resized automatically). Structural design (thickness, punching, steel) is separate.', 'تُصمم القاعدة المربعة للحمل الرأسي ثم تُراجع بالعزم. إذا e > B/6 يرتفع جزء من القاعدة: كبّر B (لا يتم ذلك تلقائيًا). التصميم الإنشائي (السمك والاختراق والحديد) منفصل.'),
      };
    },
    charts: (v) => {
      const [P, qa, extra, M] = [n(v, 'P'), n(v, 'qa'), n(v, 'extra'), n(v, 'M')];
      if (!pos(P, qa) || !(extra >= 0) || !(M >= 0)) return null;
      const r = footing(P, qa, extra, M);
      if (!Number.isFinite(r.qmax)) return null;
      const pts: [number, number][] = r.e <= r.B / 6
        ? [[0, r.qmin], [r.B, r.qmax]]
        : [[0, 0], [r.B - r.contact, 0], [r.B, r.qmax]];
      return [{
        title: t('Soil pressure under the footing', 'ضغط التربة أسفل القاعدة'),
        x: { label: t('Position across B', 'الموضع على العرض B'), unit: 'm' },
        y: { label: t('Soil pressure', 'ضغط التربة'), unit: 'kPa' },
        yDown: true,
        series: [{ name: t('Pressure', 'الضغط'), points: pts, color: 'accent', fill: true }],
        hlines: [{ y: qa, label: t('Allowable', 'المسموح'), color: 'bad' }],
      }];
    },
  },
  // ───────── Mechanical / HVAC ─────────
  {
    id: 'pumpcurve',
    icon: 'git-merge-outline',
    group: MECH,
    title: t('Pump & system curve: operating point', 'منحنى المضخة والشبكة: نقطة التشغيل'),
    desc: t('Where your pump meets your piping — interactive curves', 'أين تلتقي المضخة مع الشبكة — منحنيات تفاعلية'),
    inputs: [
      num('H0', t('Pump shut-off head', 'سمت القفل للمضخة'), 45, 'm'),
      num('Qr', t('Pump rated flow', 'التصرف المقنن للمضخة'), 60, 'm³/h'),
      num('Hr', t('Pump head at rated flow', 'السمت عند التصرف المقنن'), 32, 'm'),
      num('Hs', t('Static head of the system', 'السمت الاستاتيكي للشبكة'), 12, 'm'),
      num('hf', t('System friction at the rated flow', 'فاقد احتكاك الشبكة عند التصرف المقنن'), 14, 'm'),
    ],
    compute: (v) => {
      const [H0, Qr, Hr, Hs, hf] = [n(v, 'H0'), n(v, 'Qr'), n(v, 'Hr'), n(v, 'Hs'), n(v, 'hf')];
      if (!pos(H0, Qr, Hr, hf) || !(Hs >= 0) || Hr >= H0) return null;
      const r = operatingPoint(H0, Qr, Hr, Hs, hf);
      if (!r) return { rows: [row(t('Operating point', 'نقطة التشغيل'), t('None: static head ≥ shut-off head', 'لا توجد: السمت الاستاتيكي ≥ سمت القفل'), undefined, undefined, { tone: 'bad', highlight: true })] };
      return {
        rows: [
          row(t('Operating flow', 'تصرف التشغيل'), r.Q, 'm³/h', 1, hi),
          row(t('Operating head', 'سمت التشغيل'), r.H, 'm', 1, hi),
          row(t('Flow vs rated', 'التصرف بالنسبة للمقنن'), (r.Q / Qr) * 100, '%', 0, { tone: r.Q / Qr >= 0.8 && r.Q / Qr <= 1.1 ? 'good' : 'warn' }),
          row(t('Hydraulic power', 'القدرة الهيدروليكية'), r.kW, 'kW', 2),
        ],
        note: t('Pump curve modelled as H = H0 − kQ² through the rated point; system as H = Hs + kQ². Aim to run near the best-efficiency point (≈ 80–110 % of rated flow).', 'منحنى المضخة H = H0 − kQ² يمر بالنقطة المقننة، والشبكة H = Hs + kQ². حاول التشغيل قرب نقطة أفضل كفاءة (حوالي 80–110٪ من المقنن).'),
      };
    },
    charts: (v) => {
      const [H0, Qr, Hr, Hs, hf] = [n(v, 'H0'), n(v, 'Qr'), n(v, 'Hr'), n(v, 'Hs'), n(v, 'hf')];
      if (!pos(H0, Qr, Hr, hf) || !(Hs >= 0) || Hr >= H0) return null;
      const r = operatingPoint(H0, Qr, Hr, Hs, hf);
      if (!r) return null;
      const qEnd = Math.sqrt(H0 / r.kp);
      return [{
        title: t('Pump curve vs system curve', 'منحنى المضخة مقابل منحنى الشبكة'),
        x: { label: t('Flow', 'التصرف'), unit: 'm³/h' },
        y: { label: t('Head', 'السمت'), unit: 'm' },
        series: [
          { name: t('Pump', 'المضخة'), points: sample(r.pump, 0, qEnd, 50), color: 'accent' },
          { name: t('System', 'الشبكة'), points: sample(r.system, 0, qEnd, 50), color: 'cyan' },
        ],
        markers: [{ x: r.Q, y: r.H, label: t('Operating point', 'نقطة التشغيل'), color: 'good' }, { x: Qr, y: Hr, label: t('Rated', 'المقنن'), color: 'muted' }],
      }];
    },
  },
  {
    id: 'moody',
    icon: 'trending-down-outline',
    group: MECH,
    title: t('Friction factor (Moody chart)', 'معامل الاحتكاك (مخطط مودي)'),
    desc: t('Colebrook–White, with your point on the Moody curve', 'معادلة كولبروك–وايت مع نقطتك على منحنى مودي'),
    inputs: [num('Re', t('Reynolds number Re', 'رقم رينولدز Re'), 150000), num('eps', t('Absolute roughness ε', 'الخشونة المطلقة ε'), 0.045, 'mm'), num('D', t('Internal diameter', 'القطر الداخلي'), 100, 'mm')],
    compute: (v) => {
      const [Re, eps, D] = [n(v, 'Re'), n(v, 'eps'), n(v, 'D')];
      if (!pos(Re, D) || !(eps >= 0)) return null;
      const rr = eps / D;
      const f = colebrook(Re, rr);
      return {
        rows: [
          row(t('Darcy friction factor f', 'معامل احتكاك دارسي f'), f, undefined, 5, hi),
          row(t('Relative roughness ε/D', 'الخشونة النسبية ε/D'), rr, undefined, 6),
          row(t('Flow regime', 'نوع السريان'), Re < 2300 ? t('Laminar (f = 64/Re)', 'طبقي (f = 64/Re)') : Re < 4000 ? t('Transitional (uncertain)', 'انتقالي (غير مؤكد)') : t('Turbulent', 'مضطرب'), undefined, undefined, { tone: Re >= 2300 && Re < 4000 ? 'warn' : undefined }),
          row(t('Fanning factor (= f/4)', 'معامل فانينج (= f/4)'), f / 4, undefined, 5),
        ],
        note: t('Colebrook–White solved iteratively for turbulent flow; 64/Re below Re 2300. Steel ≈ 0.045 mm, PVC/HDPE ≈ 0.0015 mm, ductile iron (lined) ≈ 0.03 mm.', 'معادلة كولبروك–وايت تُحل تكراريًا للسريان المضطرب، و 64/Re تحت 2300. الحديد ≈ 0.045 مم، PVC/HDPE ≈ 0.0015 مم، الحديد الزهر المبطن ≈ 0.03 مم.'),
      };
    },
    charts: (v) => {
      const [Re, eps, D] = [n(v, 'Re'), n(v, 'eps'), n(v, 'D')];
      if (!pos(Re, D) || !(eps >= 0)) return null;
      const rr = eps / D;
      const f = colebrook(Re, rr);
      return [{
        title: t('Moody chart', 'مخطط مودي'),
        x: { label: t('Reynolds number', 'رقم رينولدز'), log: true },
        y: { label: t('Friction factor f', 'معامل الاحتكاك f') },
        series: [
          { name: t('Laminar 64/Re', 'طبقي 64/Re'), points: sampleLog((x) => 64 / x, 600, 2300, 20), color: 'cyan' },
          { name: t(`ε/D = ${Number(rr.toPrecision(3))}`, `ε/D = ${Number(rr.toPrecision(3))}`), points: sampleLog((x) => colebrook(x, rr), 4000, 1e8, 60), color: 'accent' },
          { name: t('Smooth pipe', 'ماسورة ملساء'), points: sampleLog((x) => colebrook(x, 0), 4000, 1e8, 60), color: 'muted', dashed: true },
        ],
        markers: [{ x: Re, y: f, label: t('Your pipe', 'ماسورتك'), color: 'good' }],
      }];
    },
  },
  {
    id: 'psychro',
    icon: 'cloud-outline',
    group: MECH,
    title: t('Psychrometrics (moist air)', 'السيكرومتري (الهواء الرطب)'),
    desc: t('Dew point, wet bulb, enthalpy — on a live psychrometric chart', 'نقطة الندى والبصيلة الرطبة والإنثالبي على مخطط سيكرومتري حي'),
    inputs: [num('T', t('Dry-bulb temperature', 'درجة البصيلة الجافة'), 30, '°C'), num('RH', t('Relative humidity', 'الرطوبة النسبية'), 50, '%'), num('z', t('Altitude', 'الارتفاع عن سطح البحر'), 0, 'm')],
    compute: (v) => {
      const [T, RH, z] = [n(v, 'T'), n(v, 'RH'), n(v, 'z')];
      if (!fin(T, RH, z) || RH <= 0 || RH > 100 || T < -30 || T > 60 || z < -400 || z > 6000) return null;
      const r = psychro(T, RH, z);
      return {
        rows: [
          row(t('Dew point', 'نقطة الندى'), r.dew, '°C', 1, hi),
          row(t('Wet-bulb temperature', 'درجة البصيلة الرطبة'), r.wb, '°C', 1, hi),
          row(t('Humidity ratio', 'نسبة الرطوبة'), r.W * 1000, 'g/kg', 2),
          row(t('Enthalpy', 'الإنثالبي'), r.h, 'kJ/kg', 1, hi),
          row(t('Specific volume', 'الحجم النوعي'), r.v, 'm³/kg', 3),
          row(t('Air pressure', 'الضغط الجوي'), r.p, 'kPa', 2),
        ],
        note: t('Magnus–Alduchov saturation pressure; wet bulb by Stull (2011), sea-level approximation (±0.3 °C). Per kg of dry air.', 'ضغط التشبع بمعادلة ماجنوس–ألدوخوف، والبصيلة الرطبة بمعادلة ستول (2011) تقريبًا عند سطح البحر (±0.3 °C). لكل كجم هواء جاف.'),
      };
    },
    charts: (v) => {
      const [T, RH, z] = [n(v, 'T'), n(v, 'RH'), n(v, 'z')];
      if (!fin(T, RH, z) || RH <= 0 || RH > 100 || T < -30 || T > 60 || z < -400 || z > 6000) return null;
      const r = psychro(T, RH, z);
      const t0 = Math.min(0, Math.floor(T / 5) * 5);
      const t1 = Math.max(45, Math.ceil(T / 5) * 5);
      const curve = (rh: number) => sample((x) => humidityRatio(x, rh, r.p) * 1000, t0, t1, 50);
      return [{
        title: t('Psychrometric chart', 'المخطط السيكرومتري'),
        x: { label: t('Dry-bulb temperature', 'درجة البصيلة الجافة'), unit: '°C' },
        y: { label: t('Humidity ratio', 'نسبة الرطوبة'), unit: 'g/kg' },
        series: [
          { name: t('100 % (saturation)', '100٪ (تشبع)'), points: curve(100), color: 'accent' },
          { name: t('75 %', '75٪'), points: curve(75), color: 'muted', dashed: true },
          { name: t('50 %', '50٪'), points: curve(50), color: 'muted', dashed: true },
          { name: t('25 %', '25٪'), points: curve(25), color: 'muted', dashed: true },
        ],
        markers: [{ x: T, y: r.W * 1000, label: t('Your air', 'هواؤك'), color: 'good' }, { x: r.dew, y: r.W * 1000, label: t('Dew', 'الندى'), color: 'cyan' }],
      }];
    },
  },
  {
    id: 'vibration',
    icon: 'pulse-outline',
    group: MECH,
    title: t('Vibration isolation (spring mounts)', 'عزل الاهتزاز (قواعد زنبركية)'),
    desc: t('Natural frequency, transmissibility and isolation efficiency', 'التردد الطبيعي ونسبة النقل وكفاءة العزل'),
    inputs: [
      num('m', t('Supported mass', 'الكتلة المحمولة'), 400, 'kg'),
      num('k', t('Total spring stiffness', 'جساءة الزنبركات الكلية'), 160, 'kN/m'),
      num('zeta', t('Damping ratio ζ', 'نسبة التخميد ζ'), 5, '%'),
      num('f', t('Forcing frequency (speed/60)', 'تردد الإثارة (السرعة/60)'), 24.2, 'Hz'),
    ],
    compute: (v) => {
      const [m, k, zeta, f] = [n(v, 'm'), n(v, 'k'), n(v, 'zeta'), n(v, 'f')];
      if (!pos(m, k, f) || !(zeta >= 0) || zeta >= 100) return null;
      const r = vibration(m, k, zeta / 100, f);
      const good = r.T < 0.2;
      return {
        rows: [
          row(t('Natural frequency fn', 'التردد الطبيعي fn'), r.fn, 'Hz', 2, hi),
          row(t('Frequency ratio f/fn', 'نسبة التردد f/fn'), r.r, undefined, 2, { tone: r.r > Math.SQRT2 ? 'good' : 'bad' }),
          row(t('Transmissibility T', 'نسبة النقل T'), r.T, undefined, 3, hi),
          row(t('Isolation efficiency', 'كفاءة العزل'), r.T < 1 ? r.isolation : 0, '%', 1, { highlight: true, tone: good ? 'good' : r.T < 1 ? 'warn' : 'bad' }),
          row(t('Static deflection', 'الهبوط الاستاتيكي'), r.staticMm, 'mm', 1),
        ],
        note: t('Isolation only starts above f/fn = √2. Aim for 80–95 % (f/fn ≈ 3–5). Near f/fn = 1 the mounts amplify vibration (resonance).', 'العزل يبدأ فقط فوق f/fn = √2. استهدف 80–95٪ (f/fn ≈ 3–5). قرب f/fn = 1 تضخم القواعد الاهتزاز (رنين).'),
      };
    },
    charts: (v) => {
      const [m, k, zeta, f] = [n(v, 'm'), n(v, 'k'), n(v, 'zeta'), n(v, 'f')];
      if (!pos(m, k, f) || !(zeta >= 0) || zeta >= 100) return null;
      const r = vibration(m, k, zeta / 100, f);
      const top = Math.max(4, Math.ceil(r.r + 1));
      const z = Math.max(zeta / 100, 0.02);
      return [{
        title: t('Transmissibility vs frequency ratio', 'نسبة النقل مقابل نسبة التردد'),
        x: { label: t('Frequency ratio f/fn', 'نسبة التردد f/fn') },
        y: { label: t('Transmissibility', 'نسبة النقل') },
        series: [{ name: t(`ζ = ${zeta} %`, `ζ = ${zeta}٪`), points: sample((x) => Math.min(transmissibility(x, z), 12), 0, top, 240), color: 'accent' }],
        hlines: [{ y: 1, label: t('No isolation', 'لا عزل'), color: 'bad' }],
        vlines: [{ x: Math.SQRT2, label: t('√2', '√2'), color: 'muted' }],
        markers: [{ x: r.r, y: Math.min(r.T, 12), label: t('Your mount', 'قاعدتك'), color: 'good' }],
      }];
    },
  },
  {
    id: 'hammer',
    icon: 'flash-outline',
    group: MECH,
    title: t('Water hammer (surge pressure)', 'الطرق المائي (ضغط الموجة)'),
    desc: t('Joukowsky surge and the effect of valve closing time', 'موجة جوكوفسكي وتأثير زمن غلق المحبس'),
    inputs: [
      sel('mat', t('Pipe material', 'مادة الماسورة'), 'ductile', [['steel', t('Steel (a ≈ 1200 m/s)', 'حديد (a ≈ 1200 م/ث)')], ['ductile', t('Ductile iron (≈ 1100)', 'حديد زهر مرن (≈ 1100)')], ['concrete', t('Concrete (≈ 1000)', 'خرسانة (≈ 1000)')], ['pvc', t('PVC (≈ 400)', 'PVC (≈ 400)')], ['hdpe', t('HDPE (≈ 300)', 'HDPE (≈ 300)')]]),
      num('dv', t('Velocity change Δv', 'تغير السرعة Δv'), 1.5, 'm/s'),
      num('L', t('Pipe length to the reservoir', 'طول الماسورة حتى الخزان'), 800, 'm'),
      num('tc', t('Valve closing time', 'زمن غلق المحبس'), 2, 's'),
      num('p', t('Operating pressure', 'ضغط التشغيل'), 6, 'bar'),
    ],
    compute: (v) => {
      const a = WAVE_SPEED[String(v.mat)];
      const [dv, L, tc, p] = [n(v, 'dv'), n(v, 'L'), n(v, 'tc'), n(v, 'p')];
      if (!a || !pos(dv, L, tc) || !(p >= 0)) return null;
      const r = waterHammer(a, dv, L, tc, p);
      return {
        rows: [
          row(t('Wave speed a', 'سرعة الموجة a'), a, 'm/s', 0),
          row(t('Critical time 2L/a', 'الزمن الحرج 2L/a'), r.tcr, 's', 2),
          row(t('Closure', 'الغلق'), r.rapid ? t('Rapid: full Joukowsky surge', 'سريع: موجة جوكوفسكي كاملة') : t('Slow: reduced surge', 'بطيء: موجة مخفضة'), undefined, undefined, { tone: r.rapid ? 'bad' : 'good' }),
          row(t('Surge head', 'ارتفاع الموجة'), r.headM, 'm', 1),
          row(t('Surge pressure', 'ضغط الموجة'), r.surgeBar, 'bar', 2, hi),
          row(t('Maximum pressure', 'أقصى ضغط'), r.maxBar, 'bar', 2, hi),
        ],
        note: t('Δp = ρ·a·Δv when closing faster than 2L/a; slower closure uses Michaud Δh = 2LΔv/(g·tc). A screening estimate: run a transient analysis for pumping mains.', 'Δp = ρ·a·Δv عند الغلق أسرع من 2L/a؛ والغلق الأبطأ بمعادلة ميشو Δh = 2LΔv/(g·tc). تقدير مبدئي: اعمل تحليلًا عابرًا لخطوط الضخ.'),
      };
    },
    charts: (v) => {
      const a = WAVE_SPEED[String(v.mat)];
      const [dv, L, tc, p] = [n(v, 'dv'), n(v, 'L'), n(v, 'tc'), n(v, 'p')];
      if (!a || !pos(dv, L, tc) || !(p >= 0)) return null;
      const r = waterHammer(a, dv, L, tc, p);
      const tEnd = Math.max(tc * 2, r.tcr * 6);
      return [{
        title: t('Surge pressure vs closing time', 'ضغط الموجة مقابل زمن الغلق'),
        x: { label: t('Valve closing time', 'زمن غلق المحبس'), unit: 's' },
        y: { label: t('Surge pressure', 'ضغط الموجة'), unit: 'bar' },
        series: [{ name: t('Surge', 'الموجة'), points: sample((x) => r.surgeAt(Math.max(x, 1e-6)), 0, tEnd, 80), color: 'accent', fill: true }],
        vlines: [{ x: r.tcr, label: t('2L/a', '2L/a'), color: 'bad' }],
        markers: [{ x: tc, y: r.surgeBar, label: t('Your valve', 'محبسك'), color: 'good' }],
      }];
    },
  },
  // ───────── Building & energy ─────────
  {
    id: 'wallu',
    icon: 'layers-outline',
    group: BUILD,
    title: t('Wall U-value & temperature profile', 'قيمة U للحائط ومنحنى الحرارة'),
    desc: t('Up to 4 layers: thermal resistance, heat flow and the temperature through the wall', 'حتى 4 طبقات: المقاومة الحرارية وانتقال الحرارة والحرارة داخل الحائط'),
    inputs: [
      sel('m1', t('Layer 1 (inside)', 'الطبقة 1 (الداخل)'), 'plaster', MATERIAL_OPTIONS), num('d1', t('Layer 1 thickness', 'سمك الطبقة 1'), 20, 'mm'),
      sel('m2', t('Layer 2', 'الطبقة 2'), 'block', MATERIAL_OPTIONS), num('d2', t('Layer 2 thickness', 'سمك الطبقة 2'), 200, 'mm'),
      sel('m3', t('Layer 3', 'الطبقة 3'), 'xps', MATERIAL_OPTIONS), num('d3', t('Layer 3 thickness', 'سمك الطبقة 3'), 50, 'mm'),
      sel('m4', t('Layer 4 (outside)', 'الطبقة 4 (الخارج)'), 'plaster', MATERIAL_OPTIONS), num('d4', t('Layer 4 thickness', 'سمك الطبقة 4'), 20, 'mm'),
      num('tin', t('Inside temperature', 'الحرارة الداخلية'), 24, '°C'),
      num('tout', t('Outside temperature', 'الحرارة الخارجية'), 46, '°C'),
    ],
    compute: (v) => {
      const layers = [1, 2, 3, 4].map((i) => ({ k: WALL_MATERIALS[String(v[`m${i}`])] ?? 0, dMm: v[`m${i}`] === 'none' ? 0 : n(v, `d${i}`) }));
      const [tin, tout] = [n(v, 'tin'), n(v, 'tout')];
      if (!fin(tin, tout) || layers.some((l) => !(l.dMm >= 0)) || !layers.some((l) => l.dMm > 0 && l.k > 0)) return null;
      const r = wallU(layers.filter((l) => l.k > 0), tin, tout);
      return {
        rows: [
          row(t('Total resistance R', 'المقاومة الكلية R'), r.R, 'm²·K/W', 3),
          row(t('U-value', 'قيمة U'), r.U, 'W/m²·K', 3, { highlight: true, tone: r.U <= 0.4 ? 'good' : r.U <= 0.7 ? 'warn' : 'bad' }),
          row(t('Heat flow (per m²)', 'انتقال الحرارة (لكل م²)'), Math.abs(r.q), 'W/m²', 1, hi),
          row(t('Inside surface temperature', 'حرارة السطح الداخلي'), r.surfaceIn, '°C', 1),
          row(t('Wall thickness', 'سمك الحائط'), r.thickness, 'mm', 0),
        ],
        note: t('Rsi 0.13 and Rse 0.04 m²·K/W; typical conductivities (plaster 0.72, brick 0.77, hollow block 1.1, concrete 1.75, XPS 0.032 W/m·K). Many Gulf codes ask for wall U ≤ 0.35–0.57.', 'Rsi = 0.13 و Rse = 0.04 م²·ك/واط؛ موصليات نموذجية (لياسة 0.72، طوب 0.77، بلوك مفرغ 1.1، خرسانة 1.75، XPS 0.032). كثير من أكواد الخليج تطلب U للحوائط ≤ 0.35–0.57.'),
      };
    },
    charts: (v) => {
      const layers = [1, 2, 3, 4].map((i) => ({ k: WALL_MATERIALS[String(v[`m${i}`])] ?? 0, dMm: v[`m${i}`] === 'none' ? 0 : n(v, `d${i}`) }));
      const [tin, tout] = [n(v, 'tin'), n(v, 'tout')];
      if (!fin(tin, tout) || layers.some((l) => !(l.dMm >= 0)) || !layers.some((l) => l.dMm > 0 && l.k > 0)) return null;
      const r = wallU(layers.filter((l) => l.k > 0), tin, tout);
      const pts: [number, number][] = [[0, r.temps[0]]];
      let x = 0;
      r.used.forEach((l, i) => {
        x += l.dMm;
        pts.push([x, r.temps[i + 1]]);
      });
      const vlines = r.used.slice(0, -1).map((l, i) => ({ x: r.used.slice(0, i + 1).reduce((s, q) => s + q.dMm, 0), label: t('', ''), color: 'muted' as const }));
      return [{
        title: t('Temperature through the wall (inside → outside)', 'الحرارة داخل الحائط (من الداخل للخارج)'),
        x: { label: t('Distance from inside face', 'المسافة من الوجه الداخلي'), unit: 'mm' },
        y: { label: t('Temperature', 'الحرارة'), unit: '°C' },
        series: [{ name: t('Temperature', 'الحرارة'), points: pts, color: 'accent' }],
        hlines: [{ y: tin, label: t('Inside air', 'هواء الداخل'), color: 'cyan' }, { y: tout, label: t('Outside air', 'هواء الخارج'), color: 'warn' }],
        vlines,
      }];
    },
  },
  {
    id: 'sunpath',
    icon: 'sunny-outline',
    group: BUILD,
    title: t('Sun path & solar angles', 'مسار الشمس والزوايا الشمسية'),
    desc: t('Sun height and direction for any place, day and hour', 'ارتفاع الشمس واتجاهها لأي مكان ويوم وساعة'),
    inputs: [num('lat', t('Latitude (north +)', 'خط العرض (الشمال +)'), 21.4, '°'), num('day', t('Day of year (1–365)', 'اليوم من السنة (1–365)'), 172), num('hour', t('Solar time (hour)', 'التوقيت الشمسي (ساعة)'), 15)],
    compute: (v) => {
      const [lat, day, hour] = [n(v, 'lat'), n(v, 'day'), n(v, 'hour')];
      if (!fin(lat, day, hour) || Math.abs(lat) > 90 || day < 1 || day > 366 || hour < 0 || hour > 24) return null;
      const r = sunPosition(lat, day, hour);
      const up = r.alt > 0;
      return {
        rows: [
          row(t('Sun altitude', 'ارتفاع الشمس'), r.alt, '°', 1, { highlight: true, tone: up ? undefined : 'warn' }),
          row(t('Azimuth (from north, clockwise)', 'السمت (من الشمال مع عقارب الساعة)'), up ? r.az : '—', up ? '°' : undefined, 1, hi),
          row(t('Solar declination', 'الميل الشمسي'), r.dec, '°', 2),
          row(t('Noon altitude', 'ارتفاع الظهيرة'), Math.min(90, r.noonAlt), '°', 1),
          row(t('Sunrise (solar time)', 'الشروق (توقيت شمسي)'), r.dayLength > 0 && r.dayLength < 24 ? hhmm(r.sunrise) : '—'),
          row(t('Sunset (solar time)', 'الغروب (توقيت شمسي)'), r.dayLength > 0 && r.dayLength < 24 ? hhmm(r.sunset) : '—'),
          row(t('Day length', 'طول النهار'), r.dayLength, 'h', 2),
        ],
        note: t('Cooper declination; solar time (noon = sun due south/north). Day 172 ≈ 21 June, 355 ≈ 21 December. Use it to size shading and orient panels.', 'الميل بمعادلة كوبر؛ بالتوقيت الشمسي (الظهر = الشمس في الجنوب/الشمال). اليوم 172 ≈ 21 يونيو و 355 ≈ 21 ديسمبر. استخدمه لتصميم التظليل وتوجيه الألواح.'),
      };
    },
    charts: (v) => {
      const [lat, day, hour] = [n(v, 'lat'), n(v, 'day'), n(v, 'hour')];
      if (!fin(lat, day, hour) || Math.abs(lat) > 90 || day < 1 || day > 366 || hour < 0 || hour > 24) return null;
      const r = sunPosition(lat, day, hour);
      const june = sunPosition(lat, 172, 12);
      const dec = sunPosition(lat, 355, 12);
      return [{
        title: t('Sun altitude through the day', 'ارتفاع الشمس خلال اليوم'),
        x: { label: t('Solar time', 'التوقيت الشمسي'), unit: 'h' },
        y: { label: t('Altitude', 'الارتفاع'), unit: '°' },
        series: [
          { name: t('This day', 'هذا اليوم'), points: sample((h) => Math.max(0, r.altAt(h)), 0, 24, 96), color: 'accent', fill: true },
          { name: t('21 June', '21 يونيو'), points: sample((h) => Math.max(0, june.altAt(h)), 0, 24, 96), color: 'warn', dashed: true },
          { name: t('21 December', '21 ديسمبر'), points: sample((h) => Math.max(0, dec.altAt(h)), 0, 24, 96), color: 'cyan', dashed: true },
        ],
                markers: [{ x: hour, y: Math.max(0, r.alt), label: t('Now', 'الآن'), color: 'good' }],
      }];
    },
  },
  // ───────── Project & finance ─────────
  {
    id: 'npv',
    icon: 'cash-outline',
    group: PM,
    title: t('NPV, IRR & payback', 'صافي القيمة الحالية والعائد الداخلي والاسترداد'),
    desc: t('Is the investment worth it? Cash flow with a live chart', 'هل الاستثمار مجدٍ؟ تدفق نقدي مع رسم حي'),
    inputs: [
      num('C0', t('Initial investment', 'الاستثمار المبدئي'), 100000),
      num('A', t('Net cash flow, year 1', 'صافي التدفق في السنة 1'), 22000),
      num('g', t('Yearly growth of cash flow', 'النمو السنوي للتدفق'), 2, '%'),
      num('years', t('Life', 'العمر'), 8, 'years'),
      num('i', t('Discount rate', 'معدل الخصم'), 8, '%'),
    ],
    compute: (v) => {
      const [C0, A, g, years, i] = [n(v, 'C0'), n(v, 'A'), n(v, 'g'), Math.round(n(v, 'years')), n(v, 'i')];
      if (!pos(C0, years) || !fin(A, g, i) || years > 60 || i <= -99 || g <= -99) return null;
      const r = cashflow(C0, A, years, i, g);
      return {
        rows: [
          row(t('Net present value (NPV)', 'صافي القيمة الحالية NPV'), r.npv, undefined, 0, { highlight: true, tone: r.npv >= 0 ? 'good' : 'bad' }),
          row(t('Internal rate of return (IRR)', 'معدل العائد الداخلي IRR'), r.irr === null ? '—' : r.irr, r.irr === null ? undefined : '%', 2, hi),
          row(t('Simple payback', 'الاسترداد البسيط'), r.payback === null ? t('Not within life', 'ليس خلال العمر') : r.payback, r.payback === null ? undefined : t('years', 'سنة'), 2),
          row(t('Discounted payback', 'الاسترداد المخصوم'), r.dPayback === null ? t('Not within life', 'ليس خلال العمر') : r.dPayback, r.dPayback === null ? undefined : t('years', 'سنة'), 2),
          row(t('Total cash in (undiscounted)', 'إجمالي التدفقات (غير مخصومة)'), r.total, undefined, 0),
        ],
        note: t('Cash flows at year ends, growing by g each year. NPV ≥ 0 at your discount rate means the project earns at least that rate. Taxes and residual value not included.', 'التدفقات في نهاية كل سنة وتنمو بنسبة g. NPV ≥ 0 عند معدل الخصم يعني أن المشروع يحقق هذا المعدل على الأقل. بدون ضرائب أو قيمة متبقية.'),
      };
    },
    charts: (v) => {
      const [C0, A, g, years, i] = [n(v, 'C0'), n(v, 'A'), n(v, 'g'), Math.round(n(v, 'years')), n(v, 'i')];
      if (!pos(C0, years) || !fin(A, g, i) || years > 60 || i <= -99 || g <= -99) return null;
      const r = cashflow(C0, A, years, i, g);
      return [{
        title: t('Cumulative discounted cash flow', 'التدفق النقدي المخصوم التراكمي'),
        x: { label: t('Year', 'السنة') },
        y: { label: t('Cumulative value', 'القيمة التراكمية') },
        series: [{ name: t('Cumulative', 'تراكمي'), points: r.cumulative, color: 'accent', fill: true }],
        hlines: [{ y: 0, label: t('Break-even', 'التعادل'), color: 'bad' }],
        markers: r.dPayback !== null ? [{ x: r.dPayback, y: 0, label: t('Payback', 'الاسترداد'), color: 'good' }] : [],
      }];
    },
  },
  {
    id: 'evm',
    icon: 'bar-chart-outline',
    group: PM,
    title: t('Earned value (CPI, SPI, EAC)', 'القيمة المكتسبة (CPI و SPI و EAC)'),
    desc: t('Project cost and schedule health in one look', 'صحة تكلفة وجدول المشروع في نظرة واحدة'),
    inputs: [
      num('BAC', t('Budget at completion (BAC)', 'الميزانية عند الإنجاز BAC'), 2000000),
      num('pp', t('Planned progress to date', 'التقدم المخطط حتى الآن'), 45, '%'),
      num('cp', t('Actual progress (complete)', 'التقدم الفعلي (المنجز)'), 40, '%'),
      num('AC', t('Actual cost to date (AC)', 'التكلفة الفعلية حتى الآن AC'), 950000),
    ],
    compute: (v) => {
      const [BAC, pp, cp, AC] = [n(v, 'BAC'), n(v, 'pp'), n(v, 'cp'), n(v, 'AC')];
      if (!pos(BAC, pp, cp, AC) || pp > 100 || cp > 100 || AC >= BAC * 10) return null;
      const r = evm(BAC, pp, cp, AC);
      const tone = (x: number) => (x >= 1 ? ('good' as const) : x >= 0.9 ? ('warn' as const) : ('bad' as const));
      return {
        rows: [
          row(t('Planned value (PV)', 'القيمة المخططة PV'), r.PV, undefined, 0),
          row(t('Earned value (EV)', 'القيمة المكتسبة EV'), r.EV, undefined, 0),
          row(t('Cost variance CV = EV − AC', 'انحراف التكلفة CV'), r.CV, undefined, 0, { tone: r.CV >= 0 ? 'good' : 'bad' }),
          row(t('Schedule variance SV = EV − PV', 'انحراف الجدول SV'), r.SV, undefined, 0, { tone: r.SV >= 0 ? 'good' : 'bad' }),
          row(t('CPI = EV / AC', 'مؤشر أداء التكلفة CPI'), r.CPI, undefined, 3, { highlight: true, tone: tone(r.CPI) }),
          row(t('SPI = EV / PV', 'مؤشر أداء الجدول SPI'), r.SPI, undefined, 3, { highlight: true, tone: tone(r.SPI) }),
          row(t('Estimate at completion EAC = BAC / CPI', 'التقدير عند الإنجاز EAC'), r.EAC, undefined, 0, hi),
          row(t('Estimate to complete ETC', 'التقدير للإكمال ETC'), r.ETC, undefined, 0),
          row(t('Variance at completion VAC', 'الانحراف عند الإنجاز VAC'), r.VAC, undefined, 0, { tone: r.VAC >= 0 ? 'good' : 'bad' }),
          row(t('TCPI (to finish on budget)', 'TCPI (للإنهاء ضمن الميزانية)'), r.TCPI, undefined, 3),
        ],
        note: t('PMI formulas. EAC assumes the current cost efficiency continues. CPI/SPI below 0.9 usually need a recovery plan.', 'معادلات PMI. يفترض EAC استمرار كفاءة التكلفة الحالية. CPI أو SPI أقل من 0.9 يحتاج عادة خطة تعافٍ.'),
      };
    },
    charts: (v) => {
      const [BAC, pp, cp, AC] = [n(v, 'BAC'), n(v, 'pp'), n(v, 'cp'), n(v, 'AC')];
      if (!pos(BAC, pp, cp, AC) || pp > 100 || cp > 100 || AC >= BAC * 10) return null;
      const r = evm(BAC, pp, cp, AC);
      return [{
        title: t('Where the money stands', 'موقف التكلفة'),
        x: { label: t('', '') },
        y: { label: t('Value', 'القيمة') },
        categories: [t('PV', 'PV'), t('EV', 'EV'), t('AC', 'AC'), t('BAC', 'BAC'), t('EAC', 'EAC')],
        series: [{ name: t('Value', 'القيمة'), kind: 'bar', points: [[0, r.PV], [1, r.EV], [2, r.AC], [3, BAC], [4, r.EAC]], color: 'accent' }],
      }];
    },
  },
];

/** Charts added to tools that already existed in version 1.1 (their results are unchanged). */
export const EXTRA_CHARTS: Record<string, (v: Vals) => ChartDef[] | null> = {
  beam: (v) => {
    const value = v.load === 'udl' ? n(v, 'w') : n(v, 'P');
    const [L, E, I] = [n(v, 'L'), n(v, 'E'), n(v, 'I')];
    if (!pos(value, L, E, I)) return null;
    const support = v.support as 'simple' | 'cantilever' | 'fixed';
    const d = beamDiagrams(support, v.load as 'udl' | 'point', value, L, E, I);
    const xl = { label: t('Position along the beam', 'الموضع على الكمرة'), unit: 'm' };
    // Point loads at midspan: draw the shear step exactly
    const shear: [number, number][] = v.load === 'point' && support !== 'cantilever'
      ? [[0, d.V(0)], [L / 2, d.V(0)], [L / 2, d.V(L)], [L, d.V(L)]]
      : sample(d.V, 0, L, 60);
    const sideNote = support === 'cantilever' ? t('Fixed end at x = 0', 'الطرف المثبت عند x = 0') : t('', '');
    return [
      {
        title: t('Shear force diagram', 'مخطط قوى القص'),
        x: xl, y: { label: t('Shear', 'القص'), unit: 'kN' },
        series: [{ name: t('V', 'V'), points: shear, color: 'cyan', fill: true }],
        hlines: sideNote.en ? [{ y: 0, label: sideNote, color: 'muted' }] : [],
      },
      {
        title: t('Bending moment diagram', 'مخطط عزوم الانحناء'),
        x: xl, y: { label: t('Moment (sagging +)', 'العزم (الموجب يسبب تقعرًا)'), unit: 'kN·m' },
        series: [{ name: t('M', 'M'), points: sample(d.M, 0, L, 80), color: 'accent', fill: true }],
      },
      {
        title: t('Deflected shape', 'شكل الترخيم'),
        x: xl, y: { label: t('Deflection (down)', 'الترخيم (لأسفل)'), unit: 'mm' },
        yDown: true,
        series: [{ name: t('δ', 'δ'), points: sample(d.y, 0, L, 80), color: 'good', fill: true }],
      },
    ];
  },
  buckling: (v) => {
    const [L, E, I] = [n(v, 'L'), n(v, 'E'), n(v, 'I')];
    if (!pos(L, E, I)) return null;
    const ends = v.ends as EndCondition;
    const top = Math.max(L * 2, 2);
    const from = Math.max(L / 4, 0.25);
    const Pcr = euler(E, I, L, ends).Pcr;
    return [{
      title: t('Critical load vs column length', 'الحمل الحرج مقابل طول العمود'),
      x: { label: t('Column length', 'طول العمود'), unit: 'm' },
      y: { label: t('Euler load Pcr', 'حمل أويلر Pcr'), unit: 'kN' },
      series: [{ name: t('Pcr', 'Pcr'), points: sample((x) => euler(E, I, x, ends).Pcr, from, top, 60), color: 'accent', fill: true }],
      markers: [{ x: L, y: Pcr, label: t('Your column', 'عمودك'), color: 'good' }],
    }];
  },
  vdrop: (v) => {
    const ph = (v.phases === '1' ? 1 : 3) as 1 | 3;
    const c = v.cond as Conductor;
    const [V, I, L, pf, A, max] = [n(v, 'V'), n(v, 'I'), n(v, 'L'), n(v, 'pf'), n(v, 'A'), n(v, 'max')];
    if (!pos(V, I, L, pf, A, max) || pf > 1) return null;
    const maxLen = L / (voltageDrop(I, L, A, V, pf, ph, c).percent / max);
    return [{
      title: t('Voltage drop vs cable length', 'هبوط الجهد مقابل طول الكابل'),
      x: { label: t('Cable length', 'طول الكابل'), unit: 'm' },
      y: { label: t('Voltage drop', 'هبوط الجهد'), unit: '%' },
      series: [{ name: t(`${A} mm²`, `${A} مم²`), points: sample((x) => voltageDrop(I, x, A, V, pf, ph, c).percent, 0, Math.max(L, maxLen) * 1.3, 40), color: 'accent' }],
      hlines: [{ y: max, label: t('Allowed', 'المسموح'), color: 'bad' }],
      markers: [{ x: L, y: voltageDrop(I, L, A, V, pf, ph, c).percent, label: t('Your cable', 'كابلك'), color: 'good' }, { x: maxLen, y: max, label: t('Max length', 'أقصى طول'), color: 'warn' }],
    }];
  },
  pipe: (v) => {
    const [Q, D, L] = [n(v, 'Q'), n(v, 'D'), n(v, 'L')];
    const eps = ROUGHNESS[v.mat as PipeMaterial];
    if (!pos(Q, D, L) || eps === undefined) return null;
    return [{
      title: t('Pressure drop vs flow (system curve)', 'فاقد الضغط مقابل التصرف (منحنى الشبكة)'),
      x: { label: t('Flow rate', 'معدل السريان'), unit: 'm³/h' },
      y: { label: t('Head loss', 'فاقد الرأس'), unit: 'm' },
      series: [{ name: t('Head loss', 'فاقد الرأس'), points: sample((q) => pipePressureDrop(q, D, L, eps).headLossM, Q / 20, Q * 2, 60), color: 'accent', fill: true }],
      markers: [{ x: Q, y: pipePressureDrop(Q, D, L, eps).headLossM, label: t('Your flow', 'تصرفك'), color: 'good' }],
    }];
  },
  hydrostatic: (v) => {
    const h = n(v, 'h');
    const rho = FLUIDS[v.fluid as Fluid];
    if (!pos(h) || !rho) return null;
    return [{
      title: t('Pressure with depth', 'الضغط مع العمق'),
      x: { label: t('Pressure', 'الضغط'), unit: 'kPa' },
      y: { label: t('Depth', 'العمق'), unit: 'm' },
      yDown: true,
      series: [{ name: t('Pressure', 'الضغط'), points: sample((z) => z, 0, h, 20).map(([z]) => [hydrostatic(z, rho) / 1000, z] as [number, number]), color: 'cyan' }],
      markers: [{ x: hydrostatic(h, rho) / 1000, y: h, label: t('Bottom', 'القاع'), color: 'good' }],
    }];
  },
  ups: (v) => {
    const [Ah, V, W, dod, e] = [n(v, 'Ah'), n(v, 'V'), n(v, 'W'), n(v, 'dod'), n(v, 'eff')];
    if (!pos(Ah, V, W, dod, e) || dod > 100 || e > 100) return null;
    return [{
      title: t('Backup time vs load', 'زمن التشغيل مقابل الحمل'),
      x: { label: t('Load', 'الحمل'), unit: 'W' },
      y: { label: t('Backup time', 'زمن التشغيل'), unit: 'h' },
      series: [{ name: t('Runtime', 'زمن التشغيل'), points: sample((x) => backupHours(Ah, V, x, dod / 100, e / 100), W / 4, W * 3, 60), color: 'accent', fill: true }],
      markers: [{ x: W, y: backupHours(Ah, V, W, dod / 100, e / 100), label: t('Your load', 'حملك'), color: 'good' }],
    }];
  },
  quadratic: (v) => {
    const [a, b, c] = [n(v, 'a'), n(v, 'b'), n(v, 'c')];
    if (!fin(a, b, c) || (a === 0 && b === 0)) return null;
    const r = quadratic(a, b, c);
    const xs = r.real ? [r.x1!, r.x2!] : [];
    const mid = a !== 0 ? -b / (2 * a) : xs[0] ?? 0;
    const spread = Math.max(2, ...xs.map((x) => Math.abs(x - mid) * 1.6));
    const f = (x: number) => a * x * x + b * x + c;
    return [{
      title: t('y = ax² + bx + c', 'y = ax² + bx + c'),
      x: { label: t('x', 'x') },
      y: { label: t('y', 'y') },
      series: [{ name: t('y', 'y'), points: sample(f, mid - spread, mid + spread, 80), color: 'accent' }],
      hlines: [{ y: 0, label: t('', ''), color: 'muted' }],
      markers: [
        ...xs.filter((x) => Number.isFinite(x)).map((x, i) => ({ x, y: 0, label: t(`x${i ? '₂' : '₁'}`, `x${i ? '₂' : '₁'}`), color: 'good' as const })),
        ...(a !== 0 ? [{ x: mid, y: f(mid), label: t('Vertex', 'الرأس'), color: 'cyan' as const }] : []),
      ],
    }];
  },
};

/** Tools in these groups appear after the existing ones in the toolbox. */
export const GRAPH_GROUPS = ['Building & energy', 'Project & finance'];
