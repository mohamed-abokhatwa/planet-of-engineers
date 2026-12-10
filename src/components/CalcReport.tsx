// "PDF report" sheet on a tool: project details, then a PDF made on the phone and handed to the share sheet
// (WhatsApp, e-mail, Drive…). On the web the browser's print dialog opens instead.
import { useEffect, useState } from 'react';
import { Platform, StyleSheet, TextInput, View } from 'react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { File, Paths } from 'expo-file-system';
import { Sheet } from './Sheet';
import { Button, Txt, haptic } from './ui';
import { radius, space, makeStyles, useColors } from '../theme';
import { useApp } from '../lib/store';
import { loadReportMeta, reportFileName, reportHtml, saveReportMeta, type ReportData, type ReportMeta } from '../lib/report';
import { track } from '../lib/analytics';
import { noteSuccess } from '../lib/review';

type Body = Pick<ReportData, 'title' | 'desc' | 'inputs' | 'results' | 'note'>;

export function CalcReportSheet({ visible, onClose, toolId, body }: { visible: boolean; onClose: () => void; toolId: string; body: () => Body | null }) {
  const styles = useStyles();
  const colors = useColors();
  const { t, rtl, locale, prefs } = useApp();
  const [meta, setMeta] = useState<ReportMeta>({ project: '', ref: '', preparedBy: '', company: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!visible) return;
    loadReportMeta().then((m) => setMeta({ ...m, preparedBy: m.preparedBy || prefs.profile.handle || '' }));
  }, [visible, prefs.profile.handle]);

  const make = async () => {
    const b = body();
    if (!b) return;
    setBusy(true);
    setError(false);
    saveReportMeta(meta);
    const now = new Date();
    const html = reportHtml({
      ...b,
      rtl,
      locale,
      meta,
      date: now.toLocaleDateString(locale === 'ar' ? 'ar' : 'en-GB', { year: 'numeric', month: 'long', day: 'numeric' }),
      labels: {
        report: t('calcReportTitle'),
        project: t('reportProject').replace(/ \(.*\)$/, ''),
        ref: t('reportRef').replace(/ \(.*\)$/, ''),
        preparedBy: t('reportPreparedBy'),
        company: t('reportCompany').replace(/ \(.*\)$/, ''),
        date: t('reportDate'),
        tool: t('reportTool'),
        inputs: t('inputs'),
        results: t('results'),
        verify: t('verifyNote'),
        footer: t('reportFooter'),
      },
    });
    try {
      if (Platform.OS === 'web') {
        await Print.printAsync({ html });
      } else {
        const { uri } = await Print.printToFileAsync({ html, width: 595, height: 842 });
        let shareUri = uri;
        try {
          // give the file a readable name (the printer makes a random one)
          const named = new File(Paths.cache, reportFileName(toolId, now));
          if (named.exists) named.delete();
          await new File(uri).move(named);
          shareUri = named.uri;
        } catch {
          /* keep the random name */
        }
        await Sharing.shareAsync(shareUri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: t('pdfReport') });
      }
      haptic.success();
      track('pdf', toolId);
      noteSuccess();
      onClose();
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  };

  const field = (key: keyof ReportMeta, label: string) => (
    <View style={{ marginBottom: space.sm }}>
      <Txt v="small" style={{ marginBottom: 4, color: colors.text }}>
        {label}
      </Txt>
      <TextInput
        value={meta[key]}
        onChangeText={(v) => setMeta((m) => ({ ...m, [key]: v.slice(0, 80) }))}
        style={[styles.input, { textAlign: rtl ? 'right' : 'left' }]}
        placeholderTextColor={colors.textFaint}
        accessibilityLabel={label}
      />
    </View>
  );

  return (
    <Sheet
      visible={visible}
      onClose={() => {
        setError(false);
        onClose();
      }}
      title={t('pdfReport')}
      scroll
    >
      <Txt v="small" style={{ marginBottom: space.md }}>
        {t('reportSub')}
      </Txt>
      {field('project', t('reportProject'))}
      {field('ref', t('reportRef'))}
      {field('preparedBy', t('reportPreparedBy'))}
      {field('company', t('reportCompany'))}
      {error ? (
        <Txt v="small" color={colors.bad} style={{ marginBottom: space.sm }}>
          {t('reportFailed')}
        </Txt>
      ) : null}
      <Button label={busy ? t('makingPdf') : t('makePdf')} onPress={make} disabled={busy} style={{ marginTop: space.sm }} />
    </Sheet>
  );
}

const useStyles = makeStyles((colors) => ({
  input: { minHeight: 46, borderRadius: radius.md, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.lineStrong, color: colors.text, paddingHorizontal: space.md, fontSize: 15, backgroundColor: colors.field },
}));
