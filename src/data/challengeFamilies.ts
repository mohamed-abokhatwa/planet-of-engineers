// Calculated daily-challenge questions. Each family is a formula with several sets of numbers; the right answer
// and the three wrong ones (typical mistakes) are computed here, so every key is correct by construction.
// tests/run.ts recomputes a sample of them independently.
import type { Discipline } from '../lib/types';
import type { Challenge } from './challenges';

type T = { en: string; ar: string };

/** Short, unambiguous number text: 3 significant figures, thousands separators from 10 000. */
export function nice(x: number): string {
  if (!Number.isFinite(x)) return '—';
  const a = Math.abs(x);
  let s: string;
  if (a >= 1000) s = Math.round(x).toString();
  else if (a === 0) s = '0';
  else {
    const digits = Math.max(0, 2 - Math.floor(Math.log10(a)));
    s = (Math.round(x * 10 ** digits) / 10 ** digits).toFixed(digits);
    if (s.includes('.')) s = s.replace(/0+$/, '').replace(/\.$/, '');
  }
  if (Math.abs(Number(s)) >= 10000) s = s.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return s;
}

interface Built {
  q: T;
  right: number;
  wrong: number[];
  unit: string;
  explain: T;
}
interface Family {
  discipline: Discipline;
  params: number[][];
  build: (...p: number[]) => Built;
}

const tt = (en: string, ar: string): T => ({ en, ar });
const PI = Math.PI;
const G = 9.81;

const FAMILIES: Family[] = [
  // ───────── Structural ─────────
  {
    discipline: 'structural',
    params: [[12, 6], [20, 5], [15, 8], [25, 4], [18, 7], [30, 6], [10, 9]],
    build: (w, L) => ({
      q: tt(`A simply supported beam carries a uniform load of ${w} kN/m over a ${L} m span. Maximum bending moment?`, `كمرة بسيطة الارتكاز تحمل حملًا منتظمًا ${w} kN/m على بحر ${L} m. ما أقصى عزم انحناء؟`),
      right: (w * L * L) / 8, wrong: [(w * L * L) / 4, (w * L * L) / 12, (w * L * L) / 2], unit: 'kN·m',
      explain: tt(`M = wL²/8 = ${w} × ${L}² / 8 = ${nice((w * L * L) / 8)} kN·m at midspan.`, `M = wL²/8 = ${w} × ${L}² / 8 = ${nice((w * L * L) / 8)} kN·m في منتصف البحر.`),
    }),
  },
  {
    discipline: 'structural',
    params: [[40, 6], [60, 5], [25, 8], [80, 4], [50, 7], [100, 6]],
    build: (P, L) => ({
      q: tt(`A ${P} kN point load acts at the middle of a simply supported ${L} m beam. Maximum bending moment?`, `حمل مركز ${P} kN في منتصف كمرة بسيطة الارتكاز بطول ${L} m. ما أقصى عزم انحناء؟`),
      right: (P * L) / 4, wrong: [(P * L) / 8, (P * L) / 2, P * L], unit: 'kN·m',
      explain: tt(`M = PL/4 = ${P} × ${L} / 4 = ${nice((P * L) / 4)} kN·m.`, `M = PL/4 = ${P} × ${L} / 4 = ${nice((P * L) / 4)} kN·m.`),
    }),
  },
  {
    discipline: 'structural',
    params: [[10, 3], [8, 2.5], [15, 2], [12, 4], [6, 3.5], [20, 1.5]],
    build: (w, L) => ({
      q: tt(`A cantilever ${L} m long carries a uniform load of ${w} kN/m. Moment at the fixed support?`, `كابولي طوله ${L} m يحمل حملًا منتظمًا ${w} kN/m. ما العزم عند الركيزة المثبتة؟`),
      right: (w * L * L) / 2, wrong: [(w * L * L) / 8, w * L * L, (w * L * L) / 4], unit: 'kN·m',
      explain: tt(`M = wL²/2 = ${w} × ${L}² / 2 = ${nice((w * L * L) / 2)} kN·m.`, `M = wL²/2 = ${w} × ${L}² / 2 = ${nice((w * L * L) / 2)} kN·m.`),
    }),
  },
  {
    discipline: 'structural',
    params: [[20, 6], [35, 5], [18, 8], [24, 7.5], [40, 4], [16, 9]],
    build: (w, L) => ({
      q: tt(`Support reaction of a simply supported ${L} m beam under a uniform load of ${w} kN/m?`, `ما رد فعل الركيزة لكمرة بسيطة الارتكاز طولها ${L} m تحت حمل منتظم ${w} kN/m؟`),
      right: (w * L) / 2, wrong: [w * L, (w * L) / 4, (w * L * L) / 8], unit: 'kN',
      explain: tt(`Each support takes half the total load: R = wL/2 = ${w} × ${L} / 2 = ${nice((w * L) / 2)} kN.`, `كل ركيزة تحمل نصف الحمل الكلي: R = wL/2 = ${w} × ${L} / 2 = ${nice((w * L) / 2)} kN.`),
    }),
  },
  {
    discipline: 'structural',
    params: [[200, 2000], [450, 3000], [120, 800], [900, 6000], [300, 1500], [600, 2500]],
    build: (P, A) => ({
      q: tt(`A short column carries ${P} kN on a cross-section of ${A} mm². Axial stress?`, `عمود قصير يحمل ${P} kN على مقطع مساحته ${A} mm². ما الإجهاد المحوري؟`),
      right: (P * 1000) / A, wrong: [(P * 100) / A, (P * 10000) / A, (P * 1000) / (2 * A)], unit: 'MPa',
      explain: tt(`σ = P/A = ${P} × 1000 N / ${A} mm² = ${nice((P * 1000) / A)} N/mm² = MPa.`, `σ = P/A = ${P} × 1000 N / ${A} mm² = ${nice((P * 1000) / A)} N/mm² = MPa.`),
    }),
  },
  {
    discipline: 'structural',
    params: [[200, 400], [300, 600], [250, 500], [150, 300], [400, 800], [230, 450]],
    build: (b, h) => ({
      q: tt(`Second moment of area about the strong axis of a ${b} × ${h} mm rectangular section?`, `ما عزم القصور الذاتي حول المحور القوي لمقطع مستطيل ${b} × ${h} mm؟`),
      right: (b * h ** 3) / 12 / 1e6, wrong: [(b * h ** 3) / 3 / 1e6, (b ** 3 * h) / 12 / 1e6, (b * h ** 2) / 6 / 1e6], unit: '×10⁶ mm⁴',
      explain: tt(`I = bh³/12 = ${b} × ${h}³ / 12 = ${nice((b * h ** 3) / 12 / 1e6)} × 10⁶ mm⁴.`, `I = bh³/12 = ${b} × ${h}³ / 12 = ${nice((b * h ** 3) / 12 / 1e6)} × 10⁶ mm⁴.`),
    }),
  },
  {
    discipline: 'structural',
    params: [[200, 400], [300, 600], [250, 500], [150, 450], [350, 700]],
    build: (b, h) => ({
      q: tt(`Elastic section modulus of a ${b} × ${h} mm rectangle bending about its strong axis?`, `ما معاير المقطع المرن لمستطيل ${b} × ${h} mm حول المحور القوي؟`),
      right: (b * h * h) / 6 / 1e6, wrong: [(b * h * h) / 12 / 1e6, (b * b * h) / 6 / 1e6, (b * h * h) / 4 / 1e6], unit: '×10⁶ mm³',
      explain: tt(`S = bh²/6 = ${b} × ${h}² / 6 = ${nice((b * h * h) / 6 / 1e6)} × 10⁶ mm³. (bh²/4 is the plastic modulus.)`, `S = bh²/6 = ${b} × ${h}² / 6 = ${nice((b * h * h) / 6 / 1e6)} × 10⁶ mm³. (bh²/4 هو المعاير اللدن.)`),
    }),
  },
  {
    discipline: 'structural',
    params: [[6.04, 4], [11.6, 5], [3.38, 3], [21.4, 6], [8.0, 4.5]],
    build: (I, L) => {
      const P = (PI ** 2 * 200e3 * I * 1e6) / (L * 1000) ** 2 / 1000;
      return {
        q: tt(`Pinned–pinned steel column (E = 200 GPa), L = ${L} m, minor-axis I = ${I} × 10⁶ mm⁴. Euler critical load?`, `عمود حديد مفصلي الطرفين (E = 200 GPa)، الطول ${L} m، و I حول المحور الضعيف = ${I} × 10⁶ mm⁴. ما حمل أويلر الحرج؟`),
        right: P, wrong: [P * 4, P / 4, P / PI], unit: 'kN',
        explain: tt(`Pcr = π²EI/(KL)² with K = 1: ${nice(P)} kN. Fixed–fixed (K 0.5) would give 4×; a cantilever (K 2) ¼.`, `Pcr = π²EI/(KL)² مع K = 1: ${nice(P)} kN. المثبت الطرفين (K 0.5) يعطي 4 أضعاف، والكابولي (K 2) الربع.`),
      };
    },
  },
  {
    discipline: 'structural',
    params: [[10, 6, 8], [15, 5, 12], [20, 8, 30], [12, 7, 20], [25, 4, 6]],
    build: (w, L, I) => {
      const d = (5 * w * (L * 1000) ** 4) / (384 * 200e3 * I * 1e7);
      return {
        q: tt(`Steel beam, simply supported, ${L} m span, uniform load ${w} kN/m, E = 200 GPa, I = ${I} × 10⁷ mm⁴. Midspan deflection?`, `كمرة حديد بسيطة الارتكاز بحر ${L} m، حمل منتظم ${w} kN/m، و E = 200 GPa، و I = ${I} × 10⁷ mm⁴. ما الترخيم في المنتصف؟`),
        right: d, wrong: [d / 5, d * 4.8, (d * 8) / 5], unit: 'mm',
        explain: tt(`δ = 5wL⁴/(384EI) = ${nice(d)} mm (w in N/mm, L in mm).`, `δ = 5wL⁴/(384EI) = ${nice(d)} mm (w بوحدة N/mm و L بالمليمتر).`),
      };
    },
  },
  // ───────── Civil ─────────
  {
    discipline: 'civil',
    params: [[8, 6, 0.15], [10, 5, 0.2], [12, 8, 0.18], [6, 4, 0.12], [20, 10, 0.25], [9, 7, 0.16]],
    build: (L, W, t) => ({
      q: tt(`Concrete needed for a ${L} × ${W} m slab, ${t * 1000} mm thick (no waste)?`, `كم خرسانة تلزم لبلاطة ${L} × ${W} m بسمك ${t * 1000} mm (بدون هالك)؟`),
      right: L * W * t, wrong: [L * W * t * 10, L * W * t * 1.5, (L + W) * 2 * t], unit: 'm³',
      explain: tt(`V = L × W × t = ${L} × ${W} × ${t} = ${nice(L * W * t)} m³. Remember mm → m.`, `V = L × W × t = ${L} × ${W} × ${t} = ${nice(L * W * t)} m³. لا تنسَ التحويل من mm إلى m.`),
    }),
  },
  {
    discipline: 'civil',
    params: [[8], [10], [12], [14], [16], [20], [25], [32]],
    build: (d) => ({
      q: tt(`Weight of one metre of ${d} mm steel rebar (approximately)?`, `ما وزن متر واحد من حديد التسليح قطر ${d} mm تقريبًا؟`),
      right: (d * d) / 162.2, wrong: [(d * d) / 100, d / 16.2, (d * d) / 80], unit: 'kg/m',
      explain: tt(`kg/m ≈ d²/162 = ${d}² / 162 ≈ ${nice((d * d) / 162.2)} kg/m (steel density 7850 kg/m³).`, `kg/m ≈ d²/162 = ${d}² / 162 ≈ ${nice((d * d) / 162.2)} kg/m (كثافة الحديد 7850 kg/m³).`),
    }),
  },
  {
    discipline: 'civil',
    params: [[6, 200], [5, 150], [7.2, 200], [4.5, 150], [9, 250], [3.6, 120]],
    build: (L, s) => {
      const n = Math.floor((L * 1000) / s) + 1;
      return {
        q: tt(`How many bars are placed along ${L} m at ${s} mm spacing (bars at both ends)?`, `كم سيخًا يوضع على طول ${L} m بتباعد ${s} mm (مع سيخ عند كل طرف)؟`),
        right: n, wrong: [n - 1, n + 1, n * 2], unit: '',
        explain: tt(`n = L/s + 1 = ${L * 1000}/${s} + 1 = ${n}. Forgetting the +1 is the classic mistake.`, `n = L/s + 1 = ${L * 1000}/${s} + 1 = ${n}. نسيان الـ +1 هو الخطأ الشائع.`),
      };
    },
  },
  {
    discipline: 'civil',
    params: [[1, 50], [2, 40], [0.5, 25], [3, 60], [1.5, 75], [4, 80]],
    build: (rise, run) => ({
      q: tt(`A road rises ${rise} m over a horizontal distance of ${run} m. Gradient in percent?`, `طريق يرتفع ${rise} m على مسافة أفقية ${run} m. كم الميل بالنسبة المئوية؟`),
      right: (rise / run) * 100, wrong: [(run / rise), (rise / run) * 10, (Math.atan(rise / run) * 180) / PI], unit: '%',
      explain: tt(`Grade = rise/run × 100 = ${rise}/${run} × 100 = ${nice((rise / run) * 100)} %.`, `الميل = الارتفاع/المسافة × 100 = ${rise}/${run} × 100 = ${nice((rise / run) * 100)} %.`),
    }),
  },
  {
    discipline: 'civil',
    params: [[350, 0.5], [400, 0.45], [300, 0.55], [450, 0.4], [380, 0.48]],
    build: (C, wc) => ({
      q: tt(`A mix uses ${C} kg of cement per m³ at a water–cement ratio of ${wc}. Water per m³?`, `خلطة بها ${C} kg أسمنت لكل م³ ونسبة ماء إلى أسمنت ${wc}. كم الماء لكل م³؟`),
      right: C * wc, wrong: [C / wc, C * (1 - wc), C * wc * 2], unit: 'kg',
      explain: tt(`Water = w/c × cement = ${wc} × ${C} = ${nice(C * wc)} kg (≈ litres).`, `الماء = النسبة × الأسمنت = ${wc} × ${C} = ${nice(C * wc)} kg (≈ لتر).`),
    }),
  },
  {
    discipline: 'civil',
    params: [[30, 1.2, 1.5, 8], [50, 0.8, 1.2, 10], [25, 1, 2, 6], [40, 0.6, 1, 12], [60, 1.5, 1.8, 15]],
    build: (L, W, D, truck) => {
      const v = L * W * D;
      return {
        q: tt(`A trench ${L} m long, ${W} m wide, ${D} m deep. How many ${truck} m³ truckloads (bank volume, round up)?`, `خندق طوله ${L} m وعرضه ${W} m وعمقه ${D} m. كم نقلة بسيارة سعتها ${truck} m³ (الحجم الطبيعي، تُقرب لأعلى)؟`),
        right: Math.ceil(v / truck), wrong: [Math.floor(v / truck) === Math.ceil(v / truck) ? Math.ceil(v / truck) + 1 : Math.floor(v / truck), Math.ceil((L * W) / truck), Math.ceil((v * 2) / truck)], unit: '',
        explain: tt(`V = ${L} × ${W} × ${D} = ${nice(v)} m³; ${nice(v)} / ${truck} → ${Math.ceil(v / truck)} trucks. (Swell would add more.)`, `V = ${L} × ${W} × ${D} = ${nice(v)} m³؛ ${nice(v)} / ${truck} → ${Math.ceil(v / truck)} نقلة. (الانتفاش يزيدها.)`),
      };
    },
  },
  {
    discipline: 'civil',
    params: [[5], [3], [10], [12], [7.5], [20]],
    build: (h) => ({
      q: tt(`Water pressure at the bottom of a tank ${h} m deep (gauge)?`, `ما ضغط الماء عند قاع خزان عمقه ${h} m (ضغط عياري)؟`),
      right: 1000 * G * h / 1000, wrong: [1000 * h / 1000 * 100, h / G, (1000 * G * h) / 100000], unit: 'kPa',
      explain: tt(`p = ρgh = 1000 × 9.81 × ${h} = ${nice(G * h)} kPa (≈ ${nice((G * h) / 100)} bar).`, `p = ρgh = 1000 × 9.81 × ${h} = ${nice(G * h)} kPa (≈ ${nice((G * h) / 100)} bar).`),
    }),
  },
  {
    discipline: 'civil',
    params: [[100, 1.5], [150, 1.2], [200, 1], [80, 2], [250, 0.9]],
    build: (D, v) => {
      const Q = ((PI * (D / 1000) ** 2) / 4) * v * 1000;
      return {
        q: tt(`Water flows at ${v} m/s in a ${D} mm pipe. Flow rate?`, `ماء يسري بسرعة ${v} m/s في ماسورة قطرها ${D} mm. كم التصرف؟`),
        right: Q, wrong: [Q * 4, Q / 1000, PI * (D / 1000) * v * 1000], unit: 'L/s',
        explain: tt(`Q = A·v = π × ${D / 1000}² / 4 × ${v} = ${nice(Q / 1000)} m³/s = ${nice(Q)} L/s.`, `Q = A·v = π × ${D / 1000}² / 4 × ${v} = ${nice(Q / 1000)} m³/s = ${nice(Q)} L/s.`),
      };
    },
  },
  // ───────── Mechanical ─────────
  {
    discipline: 'mechanical',
    params: [[10, 30], [20, 25], [5, 50], [15, 40], [30, 20], [8, 60]],
    build: (Q, H) => {
      const P = (1000 * G * (Q / 1000) * H) / 1000;
      return {
        q: tt(`Hydraulic (water) power to pump ${Q} L/s against a ${H} m head?`, `ما القدرة الهيدروليكية لضخ ${Q} L/s من الماء ضد سمت ${H} m؟`),
        right: P, wrong: [P * 1000, P / G, (Q * H) / 102 / 10], unit: 'kW',
        explain: tt(`P = ρgQH = 1000 × 9.81 × ${Q / 1000} × ${H} = ${nice(P)} kW (before efficiency).`, `P = ρgQH = 1000 × 9.81 × ${Q / 1000} × ${H} = ${nice(P)} kW (قبل الكفاءة).`),
      };
    },
  },
  {
    discipline: 'mechanical',
    params: [[12, 35, 0.7], [25, 20, 0.75], [6, 45, 0.65], [40, 30, 0.8], [18, 50, 0.72]],
    build: (Q, H, eta) => {
      const Ph = (1000 * G * (Q / 1000) * H) / 1000;
      return {
        q: tt(`A pump delivers ${Q} L/s of water at ${H} m head with ${eta * 100}% efficiency. Shaft power?`, `مضخة تعطي ${Q} L/s ماء عند سمت ${H} m بكفاءة ${eta * 100}%. كم قدرة العمود؟`),
        right: Ph / eta, wrong: [Ph * eta, Ph, Ph / eta / eta], unit: 'kW',
        explain: tt(`Shaft power = ρgQH/η = ${nice(Ph)} / ${eta} = ${nice(Ph / eta)} kW. Dividing by η makes it bigger, never smaller.`, `قدرة العمود = ρgQH/η = ${nice(Ph)} / ${eta} = ${nice(Ph / eta)} kW. القسمة على الكفاءة تكبّر الرقم ولا تصغّره.`),
      };
    },
  },
  {
    discipline: 'mechanical',
    params: [[100, 25], [200, 40], [50, 60], [300, 15], [150, 35]],
    build: (m, dT) => {
      const kWh = (m * 4.186 * dT) / 3600;
      return {
        q: tt(`Energy to heat ${m} L of water by ${dT} °C (no losses)?`, `ما الطاقة اللازمة لتسخين ${m} لتر ماء بمقدار ${dT} °C (بدون فواقد)؟`),
        right: kWh, wrong: [kWh * 1000, kWh / 4.186, kWh * 3.6], unit: 'kWh',
        explain: tt(`Q = m·c·ΔT = ${m} × 4.186 × ${dT} = ${nice(m * 4.186 * dT)} kJ = ${nice(kWh)} kWh (÷ 3600).`, `Q = m·c·ΔT = ${m} × 4.186 × ${dT} = ${nice(m * 4.186 * dT)} kJ = ${nice(kWh)} kWh (÷ 3600).`),
      };
    },
  },
  {
    discipline: 'mechanical',
    params: [[5], [10], [25], [60], [120], [2.5]],
    build: (tr) => ({
      q: tt(`A ${tr} TR chiller. Cooling capacity in kW?`, `تشيلر قدرته ${tr} طن تبريد. كم قدرة التبريد بالكيلوواط؟`),
      right: tr * 3.517, wrong: [tr * 12, tr / 3.517, tr * 1.2], unit: 'kW',
      explain: tt(`1 TR = 12 000 BTU/h = 3.517 kW → ${tr} × 3.517 = ${nice(tr * 3.517)} kW.`, `1 طن تبريد = 12000 BTU/h = 3.517 kW → ${tr} × 3.517 = ${nice(tr * 3.517)} kW.`),
    }),
  },
  {
    discipline: 'mechanical',
    params: [[3], [6], [10], [1.5], [4], [16]],
    build: (bar) => ({
      q: tt(`A pump gauge reads ${bar} bar. Equivalent head of water?`, `مانومتر مضخة يقرأ ${bar} bar. كم يساوي بارتفاع عمود الماء؟`),
      right: (bar * 100) / G, wrong: [bar * 100, bar * G, bar * 1.02], unit: 'm',
      explain: tt(`h = p/(ρg) = ${bar * 100} kPa / 9.81 = ${nice((bar * 100) / G)} m. Rule of thumb: 1 bar ≈ 10.2 m.`, `h = p/(ρg) = ${bar * 100} kPa / 9.81 = ${nice((bar * 100) / G)} m. قاعدة سريعة: 1 بار ≈ 10.2 م.`),
    }),
  },
  {
    discipline: 'mechanical',
    params: [[36, 100], [72, 150], [18, 80], [120, 200], [250, 250]],
    build: (Qh, D) => {
      const v = Qh / 3600 / ((PI * (D / 1000) ** 2) / 4);
      return {
        q: tt(`${Qh} m³/h of water flows in a ${D} mm (inside) pipe. Velocity?`, `${Qh} m³/h من الماء تسري في ماسورة قطرها الداخلي ${D} mm. ما السرعة؟`),
        right: v, wrong: [v * 60, v / 4, v * 3.6], unit: 'm/s',
        explain: tt(`v = Q/A = (${Qh}/3600) / (π × ${D / 1000}²/4) = ${nice(v)} m/s.`, `v = Q/A = (${Qh}/3600) / (π × ${D / 1000}²/4) = ${nice(v)} m/s.`),
      };
    },
  },
  {
    discipline: 'mechanical',
    params: [[1450, 100, 250], [2900, 120, 300], [960, 150, 200], [1450, 200, 160], [1750, 90, 270]],
    build: (N1, D1, D2) => ({
      q: tt(`A ${N1} rpm motor drives a ${D1} mm pulley belted to a ${D2} mm pulley. Driven speed?`, `محرك ${N1} لفة/دقيقة يدير بكرة ${D1} mm موصولة بسير ببكرة ${D2} mm. كم سرعة البكرة المُدارة؟`),
      right: (N1 * D1) / D2, wrong: [(N1 * D2) / D1, N1 * (D1 / D2) ** 2, N1 - (D2 - D1)], unit: 'rpm',
      explain: tt(`N₁D₁ = N₂D₂ → N₂ = ${N1} × ${D1} / ${D2} = ${nice((N1 * D1) / D2)} rpm.`, `N₁D₁ = N₂D₂ → N₂ = ${N1} × ${D1} / ${D2} = ${nice((N1 * D1) / D2)} rpm.`),
    }),
  },
  {
    discipline: 'mechanical',
    params: [[50, 40], [100, 30], [30, 60], [80, 25], [120, 45]],
    build: (L, dT) => {
      const d = 12e-6 * L * 1000 * dT;
      return {
        q: tt(`A ${L} m steel pipe heats up by ${dT} °C (α = 12 × 10⁻⁶ /°C). Free expansion?`, `ماسورة حديد طولها ${L} m ارتفعت حرارتها ${dT} °C (α = 12 × 10⁻⁶ /°C). كم التمدد الحر؟`),
        right: d, wrong: [d / 10, d * 10, d / 2], unit: 'mm',
        explain: tt(`ΔL = αLΔT = 12×10⁻⁶ × ${L * 1000} mm × ${dT} = ${nice(d)} mm.`, `ΔL = αLΔT = 12×10⁻⁶ × ${L * 1000} mm × ${dT} = ${nice(d)} mm.`),
      };
    },
  },
  {
    discipline: 'mechanical',
    params: [[200, 20, 80], [300, 25, 100], [150, 15, 60], [500, 30, 90], [250, 10, 50]],
    build: (P1, T1, T2) => {
      const P2 = (P1 * (T2 + 273.15)) / (T1 + 273.15);
      return {
        q: tt(`A sealed rigid gas cylinder at ${P1} kPa (absolute) and ${T1} °C is heated to ${T2} °C. New pressure?`, `أسطوانة غاز صلبة محكمة عند ${P1} kPa (مطلق) و ${T1} °C سُخّنت إلى ${T2} °C. ما الضغط الجديد؟`),
        right: P2, wrong: [(P1 * T2) / T1, (P1 * T1) / T2, P1], unit: 'kPa',
        explain: tt(`P₂ = P₁ × T₂/T₁ in kelvin: ${P1} × ${T2 + 273.15}/${T1 + 273.15} = ${nice(P2)} kPa. Using °C is the trap.`, `P₂ = P₁ × T₂/T₁ بالكلفن: ${P1} × ${T2 + 273.15}/${T1 + 273.15} = ${nice(P2)} kPa. استخدام الدرجة المئوية هو الفخ.`),
      };
    },
  },
  {
    discipline: 'mechanical',
    params: [[1450, 100], [2900, 50], [960, 300], [1480, 500], [720, 900]],
    build: (N, Tq) => {
      const P = (2 * PI * N * Tq) / 60 / 1000;
      return {
        q: tt(`A shaft turns at ${N} rpm with a torque of ${Tq} N·m. Power?`, `عمود يدور بسرعة ${N} لفة/دقيقة بعزم ${Tq} N·m. ما القدرة؟`),
        right: P, wrong: [P * 60, (N * Tq) / 1000, P / (2 * PI)], unit: 'kW',
        explain: tt(`P = 2πNT/60 = 2π × ${N} × ${Tq} / 60 = ${nice(P * 1000)} W = ${nice(P)} kW.`, `P = 2πNT/60 = 2π × ${N} × ${Tq} / 60 = ${nice(P * 1000)} W = ${nice(P)} kW.`),
      };
    },
  },
  // ───────── Electrical ─────────
  {
    discipline: 'electrical',
    params: [[230, 46], [12, 4], [400, 80], [110, 22], [24, 1.5], [48, 6]],
    build: (V, R) => ({
      q: tt(`A ${R} Ω resistor is connected across ${V} V. Power dissipated?`, `مقاومة ${R} Ω موصلة على جهد ${V} V. كم القدرة المستهلكة؟`),
      right: (V * V) / R, wrong: [V / R, V * R, ((V / R) * V) / 2], unit: 'W',
      explain: tt(`P = V²/R = ${V}² / ${R} = ${nice((V * V) / R)} W (I = ${nice(V / R)} A).`, `P = V²/R = ${V}² / ${R} = ${nice((V * V) / R)} W (I = ${nice(V / R)} A).`),
    }),
  },
  {
    discipline: 'electrical',
    params: [[2000, 230, 0.9], [3500, 230, 0.85], [1200, 220, 1], [5000, 240, 0.8], [800, 120, 0.95]],
    build: (P, V, pf) => ({
      q: tt(`A single-phase ${P} W load at ${V} V, power factor ${pf}. Current?`, `حمل أحادي الطور ${P} W على ${V} V ومعامل قدرة ${pf}. كم التيار؟`),
      right: P / (V * pf), wrong: [(P * pf) / V, P / V / Math.sqrt(3), P / (V * pf * pf)], unit: 'A',
      explain: tt(`I = P/(V·pf) = ${P} / (${V} × ${pf}) = ${nice(P / (V * pf))} A.`, `I = P/(V·pf) = ${P} / (${V} × ${pf}) = ${nice(P / (V * pf))} A.`),
    }),
  },
  {
    discipline: 'electrical',
    params: [[15, 400, 0.85], [55, 400, 0.88], [7.5, 380, 0.82], [110, 415, 0.9], [30, 400, 0.86]],
    build: (P, V, pf) => {
      const I = (P * 1000) / (Math.sqrt(3) * V * pf);
      return {
        q: tt(`A three-phase ${P} kW load at ${V} V, pf ${pf}. Line current?`, `حمل ثلاثي الطور ${P} kW على ${V} V ومعامل قدرة ${pf}. كم تيار الخط؟`),
        right: I, wrong: [I * Math.sqrt(3), I * 3, (P * 1000) / (V * pf)], unit: 'A',
        explain: tt(`I = P/(√3·V·pf) = ${P * 1000} / (1.732 × ${V} × ${pf}) = ${nice(I)} A.`, `I = P/(√3·V·pf) = ${P * 1000} / (1.732 × ${V} × ${pf}) = ${nice(I)} A.`),
      };
    },
  },
  {
    discipline: 'electrical',
    params: [[100, 100], [220, 330], [1000, 4000], [47, 47], [600, 300], [12, 6]],
    build: (R1, R2) => ({
      q: tt(`${R1} Ω and ${R2} Ω resistors in parallel. Equivalent resistance?`, `مقاومتان ${R1} Ω و ${R2} Ω على التوازي. ما المقاومة المكافئة؟`),
      right: (R1 * R2) / (R1 + R2), wrong: [R1 + R2, (R1 + R2) / 2, Math.abs(R1 - R2) || R1 * 2], unit: 'Ω',
      explain: tt(`R = R₁R₂/(R₁ + R₂) = ${R1} × ${R2} / ${R1 + R2} = ${nice((R1 * R2) / (R1 + R2))} Ω (always below the smaller one).`, `R = R₁R₂/(R₁ + R₂) = ${R1} × ${R2} / ${R1 + R2} = ${nice((R1 * R2) / (R1 + R2))} Ω (دائمًا أقل من أصغرهما).`),
    }),
  },
  {
    discipline: 'electrical',
    params: [[2, 8, 30, 0.18], [1.5, 6, 30, 0.2], [3, 10, 22, 0.25], [0.75, 12, 30, 0.3], [5, 4, 30, 0.15]],
    build: (kW, h, days, price) => {
      const cost = kW * h * days * price;
      return {
        q: tt(`A ${kW} kW unit runs ${h} h a day for ${days} days at ${price} per kWh. Energy cost?`, `جهاز ${kW} kW يعمل ${h} ساعة يوميًا لمدة ${days} يومًا بسعر ${price} لكل kWh. كم التكلفة؟`),
        right: cost, wrong: [cost / days, cost * 1000, kW * h * price], unit: '',
        explain: tt(`Energy = ${kW} × ${h} × ${days} = ${nice(kW * h * days)} kWh; × ${price} = ${nice(cost)}.`, `الطاقة = ${kW} × ${h} × ${days} = ${nice(kW * h * days)} kWh؛ × ${price} = ${nice(cost)}.`),
      };
    },
  },
  {
    discipline: 'electrical',
    params: [[20, 30, 4], [16, 50, 2.5], [32, 40, 6], [25, 60, 10], [10, 80, 4]],
    build: (I, L, A) => {
      const vd = (2 * I * L * 0.0175) / A;
      return {
        q: tt(`Single-phase circuit: ${I} A, ${L} m route, ${A} mm² copper (ρ = 0.0175 Ω·mm²/m). Voltage drop?`, `دائرة أحادية الطور: ${I} A، مسار ${L} m، كابل نحاس ${A} mm² (ρ = 0.0175 Ω·mm²/m). كم هبوط الجهد؟`),
        right: vd, wrong: [vd / 2, vd * 2, vd * Math.sqrt(3) / 2], unit: 'V',
        explain: tt(`Vd = 2·I·L·ρ/A = 2 × ${I} × ${L} × 0.0175 / ${A} = ${nice(vd)} V (go and return conductors).`, `Vd = 2·I·L·ρ/A = 2 × ${I} × ${L} × 0.0175 / ${A} = ${nice(vd)} V (موصل الذهاب والعودة).`),
      };
    },
  },
  {
    discipline: 'electrical',
    params: [[1000, 400], [500, 400], [1500, 415], [2000, 400], [630, 400], [250, 380]],
    build: (S, V) => {
      const I = (S * 1000) / (Math.sqrt(3) * V);
      return {
        q: tt(`Full-load secondary current of a ${S} kVA, ${V} V three-phase transformer?`, `ما تيار الحمل الكامل الثانوي لمحول ثلاثي الطور ${S} kVA بجهد ${V} V؟`),
        right: I, wrong: [(S * 1000) / V, I / Math.sqrt(3), I * 3], unit: 'A',
        explain: tt(`I = S/(√3·V) = ${S * 1000} / (1.732 × ${V}) = ${nice(I)} A.`, `I = S/(√3·V) = ${S * 1000} / (1.732 × ${V}) = ${nice(I)} A.`),
      };
    },
  },
  {
    discipline: 'electrical',
    params: [[100, 0.7, 0.95], [250, 0.8, 0.95], [50, 0.75, 0.9], [400, 0.82, 0.96], [150, 0.65, 0.92]],
    build: (P, pf1, pf2) => {
      const Qc = P * (Math.tan(Math.acos(pf1)) - Math.tan(Math.acos(pf2)));
      return {
        q: tt(`A ${P} kW load at pf ${pf1} is to be corrected to ${pf2}. Capacitor size?`, `حمل ${P} kW بمعامل قدرة ${pf1} يُراد تحسينه إلى ${pf2}. كم قدرة المكثفات؟`),
        right: Qc, wrong: [P * (pf2 - pf1), P * Math.tan(Math.acos(pf1)), Qc * Math.sqrt(3)], unit: 'kvar',
        explain: tt(`Qc = P(tan φ₁ − tan φ₂) = ${P} × (${nice(Math.tan(Math.acos(pf1)))} − ${nice(Math.tan(Math.acos(pf2)))}) = ${nice(Qc)} kvar.`, `Qc = P(tan φ₁ − tan φ₂) = ${P} × (${nice(Math.tan(Math.acos(pf1)))} − ${nice(Math.tan(Math.acos(pf2)))}) = ${nice(Qc)} kvar.`),
      };
    },
  },
  {
    discipline: 'electrical',
    params: [[2400, 600], [1200, 400], [5000, 1000], [960, 240], [7200, 1800]],
    build: (Wh, W) => ({
      q: tt(`A ${Wh} Wh battery bank feeds a ${W} W load (ignore losses). Runtime?`, `بنك بطاريات ${Wh} Wh يغذي حملًا ${W} W (بإهمال الفواقد). كم مدة التشغيل؟`),
      right: Wh / W, wrong: [(Wh / W) * 60, W / Wh, (Wh / W) / 2], unit: 'h',
      explain: tt(`t = energy / power = ${Wh} / ${W} = ${nice(Wh / W)} h. Real systems deliver ~80–90% of this.`, `t = الطاقة / القدرة = ${Wh} / ${W} = ${nice(Wh / W)} h. الأنظمة الحقيقية تعطي 80–90٪ منها تقريبًا.`),
    }),
  },
  // ───────── Chemical / process ─────────
  {
    discipline: 'chemical',
    params: [[37, 10, 1000], [98, 20, 500], [50, 5, 2000], [70, 35, 1000], [30, 3, 250]],
    build: (C1, C2, V2) => ({
      q: tt(`How much ${C1}% stock is needed to make ${V2} mL of ${C2}% solution?`, `كم يلزم من محلول مركز ${C1}% لتحضير ${V2} mL من محلول ${C2}%؟`),
      right: (C2 * V2) / C1, wrong: [(C1 * V2) / C2, V2 - (C2 * V2) / C1, (C2 * V2) / 100], unit: 'mL',
      explain: tt(`C₁V₁ = C₂V₂ → V₁ = ${C2} × ${V2} / ${C1} = ${nice((C2 * V2) / C1)} mL, topped up to ${V2} mL.`, `C₁V₁ = C₂V₂ → V₁ = ${C2} × ${V2} / ${C1} = ${nice((C2 * V2) / C1)} mL ثم يُكمل إلى ${V2} mL.`),
    }),
  },
  {
    discipline: 'chemical',
    params: [[58.44, 117], [40, 20], [18.02, 90], [98.08, 49], [44.01, 132]],
    build: (M, m) => ({
      q: tt(`How many moles are in ${m} g of a compound with molar mass ${M} g/mol?`, `كم مولًا في ${m} g من مركب كتلته المولية ${M} g/mol؟`),
      right: m / M, wrong: [m * M, M / m, (m / M) * 1000], unit: 'mol',
      explain: tt(`n = m/M = ${m} / ${M} = ${nice(m / M)} mol.`, `n = m/M = ${m} / ${M} = ${nice(m / M)} mol.`),
    }),
  },
  {
    discipline: 'chemical',
    params: [[101.325, 25, 1], [200, 50, 2], [500, 20, 0.5], [150, 100, 1.5], [300, 0, 3]],
    build: (P, T, V) => {
      const n = (P * 1000 * (V / 1000) * 1000) / (8.314 * (T + 273.15)) / 1000;
      return {
        q: tt(`Moles of ideal gas in ${V} m³ at ${P} kPa and ${T} °C? (R = 8.314 J/mol·K)`, `كم مول غاز مثالي في ${V} m³ عند ${P} kPa و ${T} °C؟ (R = 8.314 J/mol·K)`),
        right: (P * 1000 * V) / (8.314 * (T + 273.15)), wrong: [(P * 1000 * V) / (8.314 * Math.max(T, 1)), n, (P * V) / (8.314 * (T + 273.15))], unit: 'mol',
        explain: tt(`n = PV/RT = ${P * 1000} × ${V} / (8.314 × ${T + 273.15}) = ${nice((P * 1000 * V) / (8.314 * (T + 273.15)))} mol.`, `n = PV/RT = ${P * 1000} × ${V} / (8.314 × ${T + 273.15}) = ${nice((P * 1000 * V) / (8.314 * (T + 273.15)))} mol.`),
      };
    },
  },
  {
    discipline: 'chemical',
    params: [[20, 180], [50, 450], [15, 85], [100, 400], [5, 95]],
    build: (salt, water) => ({
      q: tt(`${salt} g of salt dissolved in ${water} g of water. Mass percent of salt?`, `${salt} g ملح أذيبت في ${water} g ماء. كم النسبة الكتلية للملح؟`),
      right: (salt / (salt + water)) * 100, wrong: [(salt / water) * 100, (water / (salt + water)) * 100, salt / 10], unit: '%',
      explain: tt(`w% = solute / (solute + solvent) = ${salt} / ${salt + water} × 100 = ${nice((salt / (salt + water)) * 100)} %.`, `النسبة = المذاب / (المذاب + المذيب) = ${salt} / ${salt + water} × 100 = ${nice((salt / (salt + water)) * 100)} %.`),
    }),
  },
  // ───────── Surveying (civil) ─────────
  {
    discipline: 'civil',
    params: [[30, 50, 1.5], [45, 40, 1.6], [20, 100, 1.5], [60, 25, 1.4], [35, 80, 1.5]],
    build: (ang, d, hi) => {
      const h = d * Math.tan((ang * PI) / 180) + hi;
      return {
        q: tt(`From ${d} m away, the top of a tower is sighted at ${ang}° elevation; instrument height ${hi} m. Tower height?`, `من مسافة ${d} m رُصدت قمة برج بزاوية ارتفاع ${ang}°، وارتفاع الجهاز ${hi} m. كم ارتفاع البرج؟`),
        right: h, wrong: [d * Math.sin((ang * PI) / 180) + hi, d * Math.tan((ang * PI) / 180), h + hi], unit: 'm',
        explain: tt(`h = d·tan θ + hi = ${d} × tan ${ang}° + ${hi} = ${nice(h)} m.`, `h = d·tan θ + hi = ${d} × tan ${ang}° + ${hi} = ${nice(h)} m.`),
      };
    },
  },
  {
    discipline: 'civil',
    params: [[300, 400], [60, 80], [120, 50], [500, 1200], [90, 120]],
    build: (dx, dy) => ({
      q: tt(`Two survey points differ by ΔE = ${dx} m and ΔN = ${dy} m. Horizontal distance between them?`, `نقطتا رفع بينهما ΔE = ${dx} m و ΔN = ${dy} m. ما المسافة الأفقية بينهما؟`),
      right: Math.hypot(dx, dy), wrong: [dx + dy, Math.abs(dy - dx), (dx + dy) / 2], unit: 'm',
      explain: tt(`d = √(ΔE² + ΔN²) = √(${dx}² + ${dy}²) = ${nice(Math.hypot(dx, dy))} m.`, `d = √(ΔE² + ΔN²) = √(${dx}² + ${dy}²) = ${nice(Math.hypot(dx, dy))} m.`),
    }),
  },
  {
    discipline: 'civil',
    params: [[1000, 4.5], [500, 12], [2500, 3.2], [200, 15], [5000, 2.4]],
    build: (N, cm) => ({
      q: tt(`On a 1:${N} drawing a line measures ${cm} cm. Real length?`, `على لوحة بمقياس 1:${N} خط طوله ${cm} cm. كم الطول الحقيقي؟`),
      right: (cm * N) / 100, wrong: [cm * N, (cm * N) / 1000, cm / N], unit: 'm',
      explain: tt(`${cm} cm × ${N} = ${cm * N} cm = ${nice((cm * N) / 100)} m.`, `${cm} cm × ${N} = ${cm * N} cm = ${nice((cm * N) / 100)} m.`),
    }),
  },
  {
    discipline: 'civil',
    params: [[100, 10], [250, 6], [80, 15], [150, 20], [60, 30]],
    build: (S, ang) => ({
      q: tt(`A slope distance of ${S} m is measured at a vertical angle of ${ang}°. Horizontal distance?`, `مسافة مائلة ${S} m قيست بزاوية رأسية ${ang}°. ما المسافة الأفقية؟`),
      right: S * Math.cos((ang * PI) / 180), wrong: [S * Math.sin((ang * PI) / 180), S / Math.cos((ang * PI) / 180), S * Math.tan((ang * PI) / 180)], unit: 'm',
      explain: tt(`H = S·cos θ = ${S} × cos ${ang}° = ${nice(S * Math.cos((ang * PI) / 180))} m.`, `H = S·cos θ = ${S} × cos ${ang}° = ${nice(S * Math.cos((ang * PI) / 180))} m.`),
    }),
  },
  // ───────── Industrial / project & economics ─────────
  {
    discipline: 'industrial',
    params: [[12000, 3000], [50000, 8000], [4500, 1500], [90000, 12000], [20000, 2500]],
    build: (cost, save) => ({
      q: tt(`An upgrade costs ${cost} and saves ${save} per year. Simple payback?`, `تحسين يكلف ${cost} ويوفر ${save} سنويًا. ما فترة الاسترداد البسيطة؟`),
      right: cost / save, wrong: [save / cost, (cost / save) * 12, cost / save / 2], unit: 'years',
      explain: tt(`Payback = cost / annual saving = ${cost} / ${save} = ${nice(cost / save)} years (ignores interest).`, `الاسترداد = التكلفة / التوفير السنوي = ${cost} / ${save} = ${nice(cost / save)} سنة (بدون فائدة).`),
    }),
  },
  {
    discipline: 'industrial',
    params: [[10000, 8, 5], [5000, 10, 10], [20000, 5, 3], [1000, 12, 20], [50000, 6, 8]],
    build: (PV, i, n) => {
      const FV = PV * (1 + i / 100) ** n;
      return {
        q: tt(`${PV} invested at ${i}% per year, compounded yearly. Value after ${n} years?`, `${PV} مستثمرة بفائدة ${i}% سنويًا مركبة سنويًا. كم قيمتها بعد ${n} سنوات؟`),
        right: FV, wrong: [PV * (1 + (i / 100) * n), PV * (1 + i / 100), FV - PV], unit: '',
        explain: tt(`FV = PV(1 + i)ⁿ = ${PV} × ${1 + i / 100}^${n} = ${nice(FV)}. Simple interest would give ${nice(PV * (1 + (i / 100) * n))}.`, `FV = PV(1 + i)ⁿ = ${PV} × ${1 + i / 100}^${n} = ${nice(FV)}. الفائدة البسيطة تعطي ${nice(PV * (1 + (i / 100) * n))}.`),
      };
    },
  },
  {
    discipline: 'industrial',
    params: [[100000, 120000, 110000], [50000, 45000, 60000], [200000, 180000, 170000], [80000, 90000, 75000], [150000, 150000, 140000]],
    build: (PV, EV, AC) => ({
      q: tt(`Earned value: PV = ${PV}, EV = ${EV}, AC = ${AC}. Cost performance index (CPI)?`, `القيمة المكتسبة: PV = ${PV}، EV = ${EV}، AC = ${AC}. ما مؤشر أداء التكلفة CPI؟`),
      right: EV / AC, wrong: [EV / PV, AC / EV, PV / AC], unit: '',
      explain: tt(`CPI = EV/AC = ${EV} / ${AC} = ${nice(EV / AC)} (below 1 = over budget). SPI = EV/PV = ${nice(EV / PV)}.`, `CPI = EV/AC = ${EV} / ${AC} = ${nice(EV / AC)} (أقل من 1 = تجاوز الميزانية). و SPI = EV/PV = ${nice(EV / PV)}.`),
    }),
  },
  {
    discipline: 'industrial',
    params: [[480, 2], [420, 1.5], [450, 3], [400, 2.5], [600, 4]],
    build: (avail, cycle) => ({
      q: tt(`A line runs ${avail} minutes per shift with a cycle time of ${cycle} min per unit. Maximum units per shift?`, `خط إنتاج يعمل ${avail} دقيقة في الوردية بزمن دورة ${cycle} دقيقة للوحدة. كم أقصى إنتاج في الوردية؟`),
      right: Math.floor(avail / cycle), wrong: [Math.floor(avail * cycle), Math.floor(avail / cycle / 60) || 1, Math.floor(avail / cycle) * 2], unit: '',
      explain: tt(`Units = time / cycle = ${avail} / ${cycle} = ${Math.floor(avail / cycle)}.`, `الوحدات = الزمن / زمن الدورة = ${avail} / ${cycle} = ${Math.floor(avail / cycle)}.`),
    }),
  },
  // ───────── Architecture ─────────
  {
    discipline: 'architecture',
    params: [[0.5, 40, 25], [0.35, 60, 30], [1.2, 20, 20], [2.8, 10, 15], [0.25, 100, 28]],
    build: (U, A, dT) => ({
      q: tt(`A wall of ${A} m² has U = ${U} W/m²·K with a ${dT} K temperature difference. Heat flow?`, `حائط مساحته ${A} m² وقيمة U له ${U} W/m²·K وفرق حرارة ${dT} K. كم معدل انتقال الحرارة؟`),
      right: U * A * dT, wrong: [(A * dT) / U, U * A, U * dT], unit: 'W',
      explain: tt(`Q = U·A·ΔT = ${U} × ${A} × ${dT} = ${nice(U * A * dT)} W.`, `Q = U·A·ΔT = ${U} × ${A} × ${dT} = ${nice(U * A * dT)} W.`),
    }),
  },
  {
    discipline: 'architecture',
    params: [[3.0, 170], [3.4, 170], [2.8, 175], [3.6, 180], [3.2, 160]],
    build: (H, r) => {
      const n = Math.ceil((H * 1000) / r);
      return {
        q: tt(`Floor-to-floor height ${H} m, target riser about ${r} mm. Number of risers (round up)?`, `ارتفاع الدور ${H} m والقائمة المستهدفة حوالي ${r} mm. كم عدد القوائم (تُقرب لأعلى)؟`),
        right: n, wrong: [n - 1, n + 2, Math.round((H * 100) / r)], unit: '',
        explain: tt(`${H * 1000} / ${r} = ${nice((H * 1000) / r)} → ${n} risers of ${nice((H * 1000) / n)} mm each.`, `${H * 1000} / ${r} = ${nice((H * 1000) / r)} → ${n} قائمة كل منها ${nice((H * 1000) / n)} mm.`),
      };
    },
  },
  {
    discipline: 'architecture',
    params: [[170], [160], [175], [180], [150]],
    build: (R) => ({
      q: tt(`Using the comfort rule 2R + T = 630 mm, what tread suits a ${R} mm riser?`, `باستخدام قاعدة الراحة 2R + T = 630 mm، ما النائمة المناسبة لقائمة ${R} mm؟`),
      right: 630 - 2 * R, wrong: [630 - R, 630 / 2 - R, 2 * R], unit: 'mm',
      explain: tt(`T = 630 − 2R = 630 − ${2 * R} = ${630 - 2 * R} mm (Blondel’s rule, 600–650 mm).`, `T = 630 − 2R = 630 − ${2 * R} = ${630 - 2 * R} mm (قاعدة بلوندل 600–650 مم).`),
    }),
  },
  {
    discipline: 'architecture',
    params: [[12, 3200, 30, 0.5, 0.8], [8, 4000, 20, 0.55, 0.8], [20, 2800, 60, 0.45, 0.8], [6, 5000, 15, 0.6, 0.85], [16, 3600, 40, 0.5, 0.8]],
    build: (N, lm, A, UF, MF) => {
      const E = (N * lm * UF * MF) / A;
      return {
        q: tt(`${N} luminaires × ${lm} lm in a ${A} m² room, UF ${UF}, MF ${MF}. Average illuminance?`, `${N} كشاف × ${lm} لومن في غرفة مساحتها ${A} m²، ومعامل الاستخدام ${UF} ومعامل الصيانة ${MF}. كم شدة الإضاءة المتوسطة؟`),
        right: E, wrong: [(N * lm) / A, E / MF, (N * lm * UF) / A / 10], unit: 'lux',
        explain: tt(`E = N·Φ·UF·MF / A = ${N} × ${lm} × ${UF} × ${MF} / ${A} = ${nice(E)} lux.`, `E = N·Φ·UF·MF / A = ${N} × ${lm} × ${UF} × ${MF} / ${A} = ${nice(E)} lux.`),
      };
    },
  },
  // ───────── Software ─────────
  {
    discipline: 'software',
    params: [[100], [1000], [5000], [250], [70000], [33]],
    build: (n) => ({
      q: tt(`Minimum number of bits needed to give ${n} items each a unique binary code?`, `ما أقل عدد بتات يلزم لإعطاء ${n} عنصرًا كودًا ثنائيًا فريدًا لكل منها؟`),
      right: Math.ceil(Math.log2(n)), wrong: [Math.ceil(Math.log2(n)) - 1, Math.ceil(Math.log10(n)), Math.ceil(Math.log2(n)) + 2], unit: 'bits',
      explain: tt(`2^${Math.ceil(Math.log2(n)) - 1} = ${2 ** (Math.ceil(Math.log2(n)) - 1)} < ${n} ≤ 2^${Math.ceil(Math.log2(n))} = ${2 ** Math.ceil(Math.log2(n))}, so ${Math.ceil(Math.log2(n))} bits.`, `2^${Math.ceil(Math.log2(n)) - 1} = ${2 ** (Math.ceil(Math.log2(n)) - 1)} < ${n} ≤ 2^${Math.ceil(Math.log2(n))} = ${2 ** Math.ceil(Math.log2(n))}، إذن ${Math.ceil(Math.log2(n))} بت.`),
    }),
  },
  {
    discipline: 'software',
    params: [[500, 100], [1200, 50], [250, 20], [4000, 200], [800, 40]],
    build: (MB, Mbps) => ({
      q: tt(`How long does a ${MB} MB file take on a steady ${Mbps} Mbit/s link?`, `كم يستغرق نقل ملف ${MB} MB على اتصال ثابت ${Mbps} Mbit/s؟`),
      right: (MB * 8) / Mbps, wrong: [MB / Mbps, (MB * 8) / Mbps / 60, (MB / 8) / Mbps], unit: 's',
      explain: tt(`Bytes → bits: ${MB} × 8 = ${MB * 8} Mbit; / ${Mbps} = ${nice((MB * 8) / Mbps)} s.`, `البايت → بت: ${MB} × 8 = ${MB * 8} Mbit؛ ÷ ${Mbps} = ${nice((MB * 8) / Mbps)} s.`),
    }),
  },
  {
    discipline: 'software',
    params: [[0xff], [0x1a], [0x7f], [0x100], [0x3e8], [0x40]],
    build: (x) => ({
      q: tt(`What is hexadecimal 0x${x.toString(16).toUpperCase()} in decimal?`, `ما قيمة العدد السداسي عشر 0x${x.toString(16).toUpperCase()} بالنظام العشري؟`),
      right: x, wrong: [parseInt(x.toString(16), 10) || x + 6, x - 16 || x * 2, x + 16], unit: '',
      explain: tt(`0x${x.toString(16).toUpperCase()} = ${x} (each hex digit is a power of 16).`, `0x${x.toString(16).toUpperCase()} = ${x} (كل خانة سداسية قوة من قوى 16).`),
    }),
  },
  {
    discipline: 'software',
    params: [[1024], [1000000], [65536], [1e9], [4096]],
    build: (n) => ({
      q: tt(`Worst-case comparisons for binary search in a sorted list of ${nice(n)} items (about)?`, `ما أقصى عدد مقارنات للبحث الثنائي في قائمة مرتبة من ${nice(n)} عنصر (تقريبًا)؟`),
      right: Math.ceil(Math.log2(n + 1)), wrong: [n / 2, Math.ceil(Math.log10(n)), Math.ceil(Math.sqrt(n))], unit: '',
      explain: tt(`Each step halves the list: ⌈log₂(${nice(n)} + 1)⌉ = ${Math.ceil(Math.log2(n + 1))}.`, `كل خطوة تقسم القائمة نصفين: ⌈log₂(${nice(n)} + 1)⌉ = ${Math.ceil(Math.log2(n + 1))}.`),
    }),
  },
  // ───────── Petroleum ─────────
  {
    discipline: 'petroleum',
    params: [[1000], [5000], [250], [12000], [800]],
    build: (bbl) => ({
      q: tt(`${bbl} barrels of oil in cubic metres?`, `${bbl} برميل نفط كم مترًا مكعبًا؟`),
      right: bbl * 0.158987, wrong: [bbl * 0.0283, bbl / 0.159, bbl * 0.042], unit: 'm³',
      explain: tt(`1 bbl = 42 US gal = 0.159 m³ → ${bbl} × 0.159 = ${nice(bbl * 0.158987)} m³.`, `1 برميل = 42 جالون أمريكي = 0.159 م³ → ${bbl} × 0.159 = ${nice(bbl * 0.158987)} م³.`),
    }),
  },
  {
    discipline: 'petroleum',
    params: [[10, 8000], [12, 10000], [9.5, 6000], [14, 12000], [11, 9000]],
    build: (mw, tvd) => {
      const p = 0.052 * mw * tvd;
      return {
        q: tt(`Mud weight ${mw} ppg at ${tvd} ft true vertical depth. Hydrostatic pressure?`, `وزن طين ${mw} ppg عند عمق رأسي حقيقي ${tvd} ft. كم الضغط الهيدروستاتيكي؟`),
        right: p, wrong: [mw * tvd, p * 0.052 * 10, (mw * tvd) / 0.052 / 1000], unit: 'psi',
        explain: tt(`P = 0.052 × MW × TVD = 0.052 × ${mw} × ${tvd} = ${nice(p)} psi.`, `P = 0.052 × MW × TVD = 0.052 × ${mw} × ${tvd} = ${nice(p)} psi.`),
      };
    },
  },
  {
    discipline: 'petroleum',
    params: [[0.85], [0.9], [0.8], [0.95], [0.876]],
    build: (sg) => {
      const api = 141.5 / sg - 131.5;
      return {
        q: tt(`A crude has specific gravity ${sg} at 60 °F. API gravity?`, `زيت خام وزنه النوعي ${sg} عند 60 °F. كم درجة API؟`),
        right: api, wrong: [141.5 * sg - 131.5 > 0 ? 141.5 * sg - 131.5 + 30 : 30, 131.5 / sg - 141.5 + 30, api + 10], unit: '°API',
        explain: tt(`API = 141.5/SG − 131.5 = 141.5/${sg} − 131.5 = ${nice(api)}°. Higher API = lighter oil.`, `API = 141.5/SG − 131.5 = 141.5/${sg} − 131.5 = ${nice(api)}°. كلما زادت API كان الزيت أخف.`),
      };
    },
  },
  // ───────── General ─────────
  {
    discipline: 'general',
    params: [[100], [30], [250], [14.7], [60]],
    build: (psi) => ({
      q: tt(`${psi} psi in kPa?`, `${psi} psi كم كيلو باسكال؟`),
      right: psi * 6.894757, wrong: [psi / 6.894757, psi * 0.06895, psi * 14.5], unit: 'kPa',
      explain: tt(`1 psi = 6.895 kPa → ${psi} × 6.895 = ${nice(psi * 6.894757)} kPa.`, `1 psi = 6.895 kPa → ${psi} × 6.895 = ${nice(psi * 6.894757)} kPa.`),
    }),
  },
  {
    discipline: 'general',
    params: [[12], [40], [3.5], [100], [6]],
    build: (inch) => ({
      q: tt(`${inch} inches in millimetres?`, `${inch} بوصة كم مليمترًا؟`),
      right: inch * 25.4, wrong: [inch * 2.54, inch * 30.48, inch / 25.4], unit: 'mm',
      explain: tt(`1 in = 25.4 mm exactly → ${inch} × 25.4 = ${nice(inch * 25.4)} mm.`, `1 بوصة = 25.4 مم بالضبط → ${inch} × 25.4 = ${nice(inch * 25.4)} مم.`),
    }),
  },
  {
    discipline: 'general',
    params: [[100], [500], [55], [1000], [20]],
    build: (gpm) => ({
      q: tt(`${gpm} US gpm in litres per second?`, `${gpm} جالون أمريكي/دقيقة كم لترًا في الثانية؟`),
      right: (gpm * 3.785411784) / 60, wrong: [gpm * 3.785411784, (gpm * 4.546) / 60, gpm / 3.785411784], unit: 'L/s',
      explain: tt(`1 US gal = 3.785 L → ${gpm} × 3.785 / 60 = ${nice((gpm * 3.785411784) / 60)} L/s.`, `1 جالون أمريكي = 3.785 لتر → ${gpm} × 3.785 / 60 = ${nice((gpm * 3.785411784) / 60)} L/s.`),
    }),
  },
  {
    discipline: 'general',
    params: [[95], [212], [-40], [32], [70]],
    build: (F) => ({
      q: tt(`${F} °F in °C?`, `${F} °F كم درجة مئوية؟`),
      right: ((F - 32) * 5) / 9, wrong: [F * (5 / 9), (F - 32) * (9 / 5) + 1, (F * 9) / 5 + 32], unit: '°C',
      explain: tt(`°C = (°F − 32) × 5/9 = (${F} − 32) × 5/9 = ${nice(((F - 32) * 5) / 9)} °C.`, `°C = (°F − 32) × 5/9 = (${F} − 32) × 5/9 = ${nice(((F - 32) * 5) / 9)} °C.`),
    }),
  },
  {
    discipline: 'general',
    params: [[3, 4], [5, 12], [8, 15], [7, 24], [20, 21]],
    build: (a, b) => ({
      q: tt(`A right triangle has legs ${a} m and ${b} m. Hypotenuse?`, `مثلث قائم ضلعاه ${a} m و ${b} m. كم الوتر؟`),
      right: Math.hypot(a, b), wrong: [a + b, (a * b) / 2, Math.abs(b - a) + Math.min(a, b) / 2], unit: 'm',
      explain: tt(`c = √(a² + b²) = √(${a * a} + ${b * b}) = ${nice(Math.hypot(a, b))} m.`, `c = √(a² + b²) = √(${a * a} + ${b * b}) = ${nice(Math.hypot(a, b))} m.`),
    }),
  },
];

/** Options as text; the right one sits at `slot` so answers spread evenly over A–D. */
function options(right: number, wrong: number[], unit: string, slot: number): { opts: T[]; answer: number } | null {
  const UNIT_AR: Record<string, string> = { years: 'سنة', bits: 'بت' };
  const label = (x: number) => (unit ? `${nice(x)} ${unit}` : nice(x));
  const labelAr = (s: string) => (UNIT_AR[unit] ? s.replace(unit, UNIT_AR[unit]) : s);
  const r = label(right);
  const ws: string[] = [];
  for (const w of wrong) {
    let x = w;
    let s = label(x);
    // keep the wrong answers distinct from the right one and from each other
    for (let k = 0; (s === r || ws.includes(s) || !Number.isFinite(x)) && k < 6; k++) {
      x = right * [1.5, 0.6, 2.5, 0.4, 3, 0.3][k];
      s = label(x);
    }
    if (s === r || ws.includes(s)) return null;
    ws.push(s);
  }
  const all = [...ws];
  all.splice(slot, 0, r);
  return { opts: all.map((s) => ({ en: s, ar: labelAr(s) })), answer: slot };
}

export function generatedChallenges(): Challenge[] {
  const out: Challenge[] = [];
  let k = 0;
  FAMILIES.forEach((f, fi) => {
    f.params.forEach((p, pi) => {
      const b = f.build(...p);
      const o = options(b.right, b.wrong, b.unit, (fi + pi * 3 + k) % 4);
      k++;
      if (!o) return;
      out.push({ discipline: f.discipline, q: b.q, options: o.opts, answer: o.answer, explain: b.explain });
    });
  });
  return out;
}

export const FAMILY_COUNT = FAMILIES.length;
