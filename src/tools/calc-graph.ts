// Formulas for the graph tools (version 1.2). Pure functions; tests/crosscheck/reference.py re-implements each one.
const G = 9.80665;
const RAD = Math.PI / 180;

// ───────── Mohr's circle (plane stress) ─────────
export function mohr(sx: number, sy: number, txy: number) {
  const c = (sx + sy) / 2;
  const r = Math.hypot((sx - sy) / 2, txy);
  const thetaP = (0.5 * Math.atan2(2 * txy, sx - sy)) / RAD; // angle to σ1, counter-clockwise from x
  return { center: c, radius: r, s1: c + r, s2: c - r, tmax: r, thetaP, thetaS: thetaP - 45 };
}

// ───────── Pump and system curves ─────────
/** Pump H = H0 − kp·Q² through (Qr, Hr); system H = Hs + ks·Q² with friction hf at Qr. */
export function operatingPoint(H0: number, Qr: number, Hr: number, Hs: number, hf: number) {
  const kp = (H0 - Hr) / (Qr * Qr);
  const ks = hf / (Qr * Qr);
  if (!(H0 > Hs) || !(kp > 0) || !(ks > 0)) return null;
  const Q = Math.sqrt((H0 - Hs) / (kp + ks));
  const H = Hs + ks * Q * Q;
  const kW = (1000 * G * (Q / 3600) * H) / 1000;
  return { kp, ks, Q, H, kW, pump: (q: number) => H0 - kp * q * q, system: (q: number) => Hs + ks * q * q };
}

// ───────── Friction factor (Colebrook–White) ─────────
export function colebrook(re: number, rr: number) {
  if (!(re > 0) || !(rr >= 0)) return NaN;
  if (re < 2300) return 64 / re;
  let x = -2 * Math.log10(rr / 3.7 + 5.74 / re ** 0.9); // x = 1/√f, Swamee–Jain start
  for (let i = 0; i < 60; i++) x = -2 * Math.log10(rr / 3.7 + (2.51 * x) / re);
  return 1 / (x * x);
}

// ───────── Psychrometrics (moist air) ─────────
export function pressureAtAltitude(zM: number) {
  return 101.325 * (1 - 2.25577e-5 * zM) ** 5.2559; // kPa
}
/** Saturation vapour pressure over water, kPa (Magnus–Alduchov). */
export const psat = (T: number) => 0.61094 * Math.exp((17.625 * T) / (T + 243.04));
export function psychro(T: number, RH: number, zM: number) {
  const p = pressureAtAltitude(zM);
  const pw = (RH / 100) * psat(T);
  const W = (0.621945 * pw) / (p - pw); // kg/kg dry air
  const g = Math.log(pw / 0.61094);
  const dew = (243.04 * g) / (17.625 - g);
  const h = 1.006 * T + W * (2501 + 1.86 * T); // kJ/kg dry air
  const v = (0.287042 * (T + 273.15) * (1 + 1.607858 * W)) / p; // m³/kg dry air
  // Stull (2011) wet-bulb, valid about −20…50 °C, RH 5…99 % at sea level
  const wb =
    T * Math.atan(0.151977 * Math.sqrt(RH + 8.313659)) + Math.atan(T + RH) - Math.atan(RH - 1.676331) + 0.00391838 * RH ** 1.5 * Math.atan(0.023101 * RH) - 4.686035;
  return { p, pw, W, dew, h, v, wb };
}
export const humidityRatio = (T: number, RH: number, p: number) => {
  const pw = (RH / 100) * psat(T);
  return (0.621945 * pw) / (p - pw);
};

// ───────── Sun position ─────────
export function sunPosition(latDeg: number, day: number, hour: number) {
  const dec = 23.45 * Math.sin(((360 / 365) * (284 + day)) * RAD); // Cooper
  const phi = latDeg * RAD;
  const d = dec * RAD;
  const altAt = (h: number) => Math.asin(Math.sin(phi) * Math.sin(d) + Math.cos(phi) * Math.cos(d) * Math.cos(15 * (h - 12) * RAD)) / RAD;
  const alt = altAt(hour);
  const cosAz = (Math.sin(d) - Math.sin(alt * RAD) * Math.sin(phi)) / (Math.cos(alt * RAD) * Math.cos(phi));
  let az = Math.acos(Math.min(1, Math.max(-1, cosAz))) / RAD; // from north, morning side
  if (hour > 12) az = 360 - az;
  const x = -Math.tan(phi) * Math.tan(d);
  const ws = x <= -1 ? 180 : x >= 1 ? 0 : Math.acos(x) / RAD; // sunrise hour angle
  const dayLength = (2 * ws) / 15;
  return { dec, alt, az, dayLength, sunrise: 12 - ws / 15, sunset: 12 + ws / 15, noonAlt: 90 - Math.abs(latDeg - dec), altAt };
}

// ───────── Wall U-value ─────────
export const WALL_MATERIALS: Record<string, number> = {
  plaster: 0.72, // cement plaster
  brick: 0.77,
  block: 1.1, // hollow concrete block, effective
  concrete: 1.75,
  stone: 2.3,
  gypsum: 0.25,
  eps: 0.035,
  xps: 0.032,
  rockwool: 0.037,
  pu: 0.025,
};
export const RSI = 0.13;
export const RSE = 0.04;
export function wallU(layers: { k: number; dMm: number }[], tIn: number, tOut: number) {
  const used = layers.filter((l) => l.dMm > 0);
  const Rs = used.map((l) => l.dMm / 1000 / l.k);
  const R = RSI + Rs.reduce((a, b) => a + b, 0) + RSE;
  const U = 1 / R;
  const q = U * (tIn - tOut);
  // temperature at each boundary, inside to outside
  const temps = [tIn - q * RSI];
  for (const r of Rs) temps.push(temps[temps.length - 1] - q * r);
  return { R, U, q, surfaceIn: temps[0], surfaceOut: temps[temps.length - 1], temps, thickness: used.reduce((a, l) => a + l.dMm, 0), used };
}

// ───────── Vibration isolation (single degree of freedom) ─────────
export function vibration(mKg: number, kKNm: number, zeta: number, fHz: number) {
  const fn = Math.sqrt((kKNm * 1000) / mKg) / (2 * Math.PI);
  const r = fHz / fn;
  const T = transmissibility(r, zeta);
  return { fn, r, T, isolation: (1 - T) * 100, staticMm: ((mKg * G) / (kKNm * 1000)) * 1000 };
}
export const transmissibility = (r: number, zeta: number) => Math.sqrt((1 + (2 * zeta * r) ** 2) / ((1 - r * r) ** 2 + (2 * zeta * r) ** 2));

// ───────── Cash flow: NPV, IRR, payback ─────────
export function cashflow(C0: number, A: number, n: number, iPct: number, gPct: number) {
  const flows = Array.from({ length: n }, (_, k) => A * (1 + gPct / 100) ** k); // years 1…n
  const npvAt = (r: number) => -C0 + flows.reduce((s, f, k) => s + f / (1 + r) ** (k + 1), 0);
  const npv = npvAt(iPct / 100);
  // IRR by bisection on [−99 %, 1000 %]
  let irr: number | null = null;
  let lo = -0.99;
  let hi = 10;
  if (npvAt(lo) > 0 && npvAt(hi) < 0) {
    for (let k = 0; k < 200; k++) {
      const mid = (lo + hi) / 2;
      if (npvAt(mid) > 0) lo = mid;
      else hi = mid;
    }
    irr = ((lo + hi) / 2) * 100;
  }
  const payback = (discounted: boolean) => {
    let cum = -C0;
    for (let k = 0; k < n; k++) {
      const f = discounted ? flows[k] / (1 + iPct / 100) ** (k + 1) : flows[k];
      if (cum + f >= 0) return k + (f > 0 ? -cum / f : 0);
      cum += f;
    }
    return null;
  };
  const cumulative: [number, number][] = [[0, -C0]];
  let c = -C0;
  flows.forEach((f, k) => {
    c += f / (1 + iPct / 100) ** (k + 1);
    cumulative.push([k + 1, c]);
  });
  return { flows, npv, irr, payback: payback(false), dPayback: payback(true), cumulative, total: flows.reduce((a, b) => a + b, 0) };
}

// ───────── Earned value ─────────
export function evm(BAC: number, plannedPct: number, completePct: number, AC: number) {
  const PV = (BAC * plannedPct) / 100;
  const EV = (BAC * completePct) / 100;
  const CPI = EV / AC;
  const SPI = EV / PV;
  const EAC = BAC / CPI;
  return { PV, EV, AC, SV: EV - PV, CV: EV - AC, CPI, SPI, EAC, ETC: EAC - AC, VAC: BAC - EAC, TCPI: (BAC - EV) / (BAC - AC) };
}

// ───────── Reinforced concrete beam (singly reinforced, ACI 318 rectangular block) ─────────
export const beta1 = (fc: number) => Math.min(0.85, Math.max(0.65, 0.85 - (0.05 * (fc - 28)) / 7));
export function rcBeam(b: number, d: number, fc: number, fy: number, MukNm: number) {
  const phi = 0.9;
  const Mu = MukNm * 1e6; // N·mm
  const Rn = Mu / (phi * b * d * d);
  const disc = 1 - (2 * Rn) / (0.85 * fc);
  const asMin = Math.max((0.25 * Math.sqrt(fc)) / fy, 1.4 / fy) * b * d;
  const b1 = beta1(fc);
  const asMax = ((0.85 * fc * b * b1 * 0.375 * d) / fy); // tension-controlled limit, c/d = 0.375
  const capacity = (As: number) => {
    const a = (As * fy) / (0.85 * fc * b);
    return (phi * As * fy * (d - a / 2)) / 1e6; // kN·m
  };
  if (disc < 0) return { ok: false as const, Rn, asMin, asMax, b1, capacity };
  const rho = ((0.85 * fc) / fy) * (1 - Math.sqrt(disc));
  const asReq = rho * b * d;
  const As = Math.max(asReq, asMin);
  const a = (As * fy) / (0.85 * fc * b);
  const cd = a / b1 / d;
  return { ok: true as const, Rn, rho, asReq, asMin, asMax, As, a, cd, b1, capacity };
}

// ───────── Isolated square footing ─────────
export function footing(PkN: number, qa: number, extraPct: number, MkNm: number) {
  const Pt = PkN * (1 + extraPct / 100);
  const area = Pt / qa;
  const B = Math.ceil(Math.sqrt(area) / 0.05 - 1e-9) * 0.05;
  const e = MkNm / Pt;
  let qmax: number;
  let qmin: number;
  let contact = B;
  if (e <= B / 6) {
    qmax = (Pt / (B * B)) * (1 + (6 * e) / B);
    qmin = (Pt / (B * B)) * (1 - (6 * e) / B);
  } else {
    contact = 3 * (B / 2 - e);
    qmax = contact > 0 ? (2 * Pt) / (3 * B * (B / 2 - e)) : Infinity;
    qmin = 0;
  }
  return { Pt, area, B, e, qmax, qmin, contact, avg: Pt / (B * B) };
}

// ───────── Water hammer ─────────
export const WAVE_SPEED: Record<string, number> = { steel: 1200, ductile: 1100, concrete: 1000, pvc: 400, hdpe: 300 };
export function waterHammer(a: number, dv: number, L: number, tc: number, pBar: number) {
  const tcr = (2 * L) / a;
  const joukowskyM = (a * dv) / G;
  const headM = tc <= tcr ? joukowskyM : (2 * L * dv) / (G * tc); // Michaud for slow closure
  const surgeBar = (1000 * G * headM) / 1e5;
  return { tcr, rapid: tc <= tcr, headM, surgeBar, maxBar: pBar + surgeBar, joukowskyBar: (1000 * a * dv) / 1e5, surgeAt: (t: number) => (t <= tcr ? joukowskyM : (2 * L * dv) / (G * t)) * G * 1000 / 1e5 };
}

// ───────── Beam diagrams (match calc-more beam()) ─────────
/** Shear (kN), moment (kN·m, sagging +) and deflection (mm, downward +) along a beam, x in m from the left (fixed end for cantilevers). */
export function beamDiagrams(support: 'simple' | 'cantilever' | 'fixed', load: 'udl' | 'point', value: number, Lm: number, EGPa: number, Icm4: number) {
  const EI = EGPa * 1000 * Icm4 * 1e4; // N·mm²
  const L = Lm;
  const w = value; // kN/m
  const P = value; // kN
  const Lmm = L * 1000;
  let V: (x: number) => number;
  let M: (x: number) => number;
  let y: (x: number) => number; // mm
  if (load === 'udl') {
    const wN = w; // N/mm
    if (support === 'simple') {
      V = (x) => w * (L / 2 - x);
      M = (x) => (w * x * (L - x)) / 2;
      y = (x) => { const X = x * 1000; return (wN * X * (Lmm ** 3 - 2 * Lmm * X * X + X ** 3)) / (24 * EI); };
    } else if (support === 'cantilever') {
      V = (x) => w * (L - x);
      M = (x) => (-w * (L - x) ** 2) / 2;
      y = (x) => { const X = x * 1000; return (wN * X * X * (6 * Lmm * Lmm - 4 * Lmm * X + X * X)) / (24 * EI); };
    } else {
      V = (x) => w * (L / 2 - x);
      M = (x) => (w * (6 * L * x - 6 * x * x - L * L)) / 12;
      y = (x) => { const X = x * 1000; return (wN * X * X * (Lmm - X) ** 2) / (24 * EI); };
    }
  } else {
    const PN = P * 1000;
    if (support === 'simple') {
      V = (x) => (x < L / 2 ? P / 2 : -P / 2);
      M = (x) => (P * Math.min(x, L - x)) / 2;
      y = (x) => { const X = Math.min(x, L - x) * 1000; return (PN * X * (3 * Lmm * Lmm - 4 * X * X)) / (48 * EI); };
    } else if (support === 'cantilever') {
      V = () => P;
      M = (x) => -P * (L - x);
      y = (x) => { const X = x * 1000; return (PN * X * X * (3 * Lmm - X)) / (6 * EI); };
    } else {
      V = (x) => (x < L / 2 ? P / 2 : -P / 2);
      M = (x) => (P * (4 * Math.min(x, L - x) - L)) / 8;
      y = (x) => { const X = Math.min(x, L - x) * 1000; return (PN * X * X * (3 * Lmm - 4 * X)) / (48 * EI); };
    }
  }
  return { V, M, y };
}
