// Calculation report HTML (pure, tested in tests/exam.test.ts). expo-print turns it into a PDF on the phone.
import { SITE } from './links';

export interface ReportMeta {
  project: string;
  ref: string;
  preparedBy: string;
  company: string;
}

export interface ReportData {
  rtl: boolean;
  locale: 'en' | 'ar';
  title: string; // tool name
  desc: string;
  date: string;
  meta: ReportMeta;
  inputs: { label: string; value: string }[];
  results: { label: string; value: string; highlight?: boolean; tone?: 'good' | 'bad' | 'warn' }[];
  note?: string;
  labels: {
    report: string;
    project: string;
    ref: string;
    preparedBy: string;
    company: string;
    date: string;
    tool: string;
    inputs: string;
    results: string;
    verify: string;
    footer: string;
  };
}

export const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Numbers and units always read left to right, even in an Arabic report. */
const num = (s: string) => `<bdi dir="ltr">${esc(s)}</bdi>`;

export function reportHtml(d: ReportData): string {
  const L = d.labels;
  const metaRows = [
    [L.project, d.meta.project],
    [L.ref, d.meta.ref],
    [L.tool, d.title],
    [L.preparedBy, d.meta.preparedBy],
    [L.company, d.meta.company],
    [L.date, d.date],
  ].filter(([, v]) => v.trim());
  const tone = (t?: string) => (t === 'good' ? '#1f7a4d' : t === 'bad' ? '#b3261e' : t === 'warn' ? '#a15c00' : '#14231b');
  const font = d.rtl ? `'Geeza Pro', 'Noto Naskh Arabic', 'Segoe UI', Tahoma, sans-serif` : `-apple-system, 'Helvetica Neue', Roboto, Arial, sans-serif`;
  return `<!doctype html><html lang="${d.locale}" dir="${d.rtl ? 'rtl' : 'ltr'}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
@page { size: A4; margin: 16mm 14mm; }
* { box-sizing: border-box; }
body { font-family: ${font}; color: #14231b; font-size: 11pt; margin: 0; }
.band { border-bottom: 3px solid #1f5b3f; padding-bottom: 8px; display: flex; justify-content: space-between; align-items: flex-end; }
.brand { font-size: 9pt; color: #1f5b3f; letter-spacing: .04em; font-weight: 600; }
h1 { font-size: 18pt; margin: 2px 0 0; }
.desc { color: #556b5f; font-size: 10pt; margin: 4px 0 0; }
table { width: 100%; border-collapse: collapse; margin-top: 6px; }
td { padding: 6px 8px; border-bottom: 1px solid #dfe7e2; vertical-align: top; }
td.v { text-align: ${d.rtl ? 'left' : 'right'}; font-variant-numeric: tabular-nums; white-space: nowrap; }
.meta td { border: none; padding: 2px 8px 2px 0; font-size: 10pt; }
.meta td.k { color: #556b5f; width: 34%; }
h2 { font-size: 11pt; text-transform: uppercase; letter-spacing: .06em; color: #1f5b3f; margin: 18px 0 0; }
tr.hl td { font-weight: 700; background: #f1f6f3; }
.note { margin-top: 12px; padding: 8px 10px; background: #f6f3ea; border-${d.rtl ? 'right' : 'left'}: 3px solid #c9a86a; font-size: 10pt; }
.verify { margin-top: 16px; font-size: 9pt; color: #556b5f; }
.foot { margin-top: 22px; padding-top: 8px; border-top: 1px solid #dfe7e2; font-size: 8.5pt; color: #556b5f; display: flex; justify-content: space-between; }
.sign { margin-top: 28px; display: flex; gap: 40px; font-size: 9.5pt; color: #556b5f; }
.sign div { flex: 1; border-top: 1px solid #9fb3a7; padding-top: 4px; }
</style></head><body>
<div class="band"><div><div class="brand">${esc(L.report.toUpperCase())}</div><h1>${esc(d.title)}</h1>${d.desc ? `<p class="desc">${esc(d.desc)}</p>` : ''}</div></div>
<table class="meta">${metaRows.map(([k, v]) => `<tr><td class="k">${esc(k)}</td><td>${esc(v)}</td></tr>`).join('')}</table>
<h2>${esc(L.inputs)}</h2>
<table>${d.inputs.map((r) => `<tr><td>${esc(r.label)}</td><td class="v">${num(r.value)}</td></tr>`).join('')}</table>
<h2>${esc(L.results)}</h2>
<table>${d.results.map((r) => `<tr class="${r.highlight ? 'hl' : ''}"><td>${esc(r.label)}</td><td class="v" style="color:${tone(r.tone)}">${num(r.value)}</td></tr>`).join('')}</table>
${d.note ? `<div class="note">${esc(d.note)}</div>` : ''}
<div class="sign"><div>${esc(L.preparedBy)}</div><div>${d.rtl ? 'المراجعة' : 'Checked by'}</div></div>
<p class="verify">${esc(L.verify)}</p>
<div class="foot"><span>${esc(L.footer)}</span><span dir="ltr">${esc(SITE.replace('https://', ''))}</span></div>
</body></html>`;
}

/** File name like "Beam-design_2026-12-10.pdf" (ASCII only, so every app can open it). */
export function reportFileName(toolId: string, date: Date) {
  const d = date.toISOString().slice(0, 10);
  return `${toolId.replace(/[^a-z0-9]+/gi, '-')}_${d}.pdf`;
}
