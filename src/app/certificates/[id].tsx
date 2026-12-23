import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';

import { myCertificates } from '../../certificates/api';
import { exportCertificatePdf } from '../../certificates/pdf';
import type { Certificate } from '../../certificates/types';
import { Button, CertificateCard, EmptyState, Loader, Screen, ScreenHeader, Text } from '../../components';
import { useI18n } from '../../i18n/I18nProvider';

export default function CertificateScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useI18n();
  const [cert, setCert] = useState<Certificate | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [pdfError, setPdfError] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      // RLS: жалаң өз сертификаттары келет; бөтөн ID үчүн табылбайт.
      setCert((await myCertificates()).find((c) => c.id === id) ?? null);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const pdf = async () => {
    if (!cert) return;
    setBusy(true);
    setPdfError(false);
    try {
      await exportCertificatePdf(cert);
    } catch {
      setPdfError(true);
    } finally {
      setBusy(false);
    }
  };

  const back = () => (router.canGoBack() ? router.back() : router.replace('/certificates'));
  return (
    <Screen>
      <ScreenHeader title={t('cert.title')} onBack={back} />
      {loading ? (
        <Loader label={t('home.loading')} />
      ) : failed ? (
        <EmptyState title={t('hw.loadError')} actionTitle={t('hw.retry')} onAction={load} />
      ) : !cert ? (
        <EmptyState icon="ribbon" title={t('cert.notFound')} actionTitle={t('hw.back')} onAction={back} />
      ) : (
        <>
          <CertificateCard certificate={cert} />
          <Button title={t('cert.pdf')} icon="open" onPress={pdf} loading={busy} />
          {pdfError ? <Text tone="danger" accessibilityLiveRegion="polite">{t('cert.pdfError')}</Text> : null}
        </>
      )}
    </Screen>
  );
}
