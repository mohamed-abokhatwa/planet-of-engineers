// Report details remembered on the device (name and company; project and reference are asked each time).
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ReportMeta } from './reportHtml';

export * from './reportHtml';

const KEY = 'poe.report.v1';

/** Name and company are remembered on the device for the next report; project and reference are not. */
export async function loadReportMeta(): Promise<ReportMeta> {
  try {
    const o = JSON.parse((await AsyncStorage.getItem(KEY)) ?? '{}') as Partial<ReportMeta>;
    return { project: '', ref: '', preparedBy: o.preparedBy ?? '', company: o.company ?? '' };
  } catch {
    return { project: '', ref: '', preparedBy: '', company: '' };
  }
}
export function saveReportMeta(m: ReportMeta) {
  AsyncStorage.setItem(KEY, JSON.stringify({ preparedBy: m.preparedBy, company: m.company })).catch(() => {});
}

