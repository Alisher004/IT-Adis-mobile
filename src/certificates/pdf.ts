import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

import { buildCertificateHtml } from './html';
import type { Certificate } from './types';

/** HTML → PDF файл → бөлүшүү баракчасы. Модулдар: `npx expo install expo-print expo-sharing`. */
export async function exportCertificatePdf(c: Certificate): Promise<void> {
  const { uri } = await Print.printToFileAsync({ html: buildCertificateHtml(c), width: 842, height: 595 });
  if (!(await Sharing.isAvailableAsync())) throw new Error('unavailable');
  await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: `${c.id}.pdf` });
}
