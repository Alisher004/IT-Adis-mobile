import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import type { Certificate } from '../domain/types';
import { formatDate } from './format';

const ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

function esc(value: string): string {
  return value.replace(/[&<>"']/g, (ch) => ESCAPES[ch] ?? ch);
}

/** PDF үчүн HTML (ландшафт A4 өлчөмү). Колдонуучунун маалыматы escape кылынат. */
export function buildCertificateHtml(c: Certificate): string {
  const isRed = c.variant === 'red';
  const accent = isRed ? '#E5383B' : '#2F6BFF';
  const kicker = isRed ? 'РАСМИЙ КЫЗЫЛ СЕРТИФИКАТ' : 'РАСМИЙ КӨК СЕРТИФИКАТ';
  const body = isRed
    ? `«${esc(c.courseTitle)}» курсун ${c.score}% жыйынтык менен артыкчылык менен аяктады.`
    : `«${esc(c.courseTitle)}» курсун толук аяктады.`;

  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>
  body { font-family: sans-serif; margin: 0; padding: 40px; color: #0A1140; }
  .frame { border: 6px solid ${accent}; border-radius: 18px; padding: 36px 48px; height: 440px; box-sizing: border-box; text-align: center; }
  .logo { font-size: 26px; font-weight: 800; color: #1B2FD6; }
  .logo-sub { font-size: 11px; letter-spacing: 2px; color: #555; }
  .kicker { color: ${accent}; font-weight: 700; letter-spacing: 2px; margin-top: 28px; }
  .name { font-size: 40px; font-weight: 800; margin: 12px 0; }
  .body { font-size: 18px; color: #333; }
  .footer { position: absolute; bottom: 60px; left: 88px; right: 88px; display: flex; justify-content: space-between; font-size: 14px; color: #555; }
  .id { font-family: monospace; font-weight: 700; color: #0A1140; }
</style>
</head>
<body>
  <div class="frame">
    <div class="logo">IT-ADIS</div>
    <div class="logo-sub">IT АКАДЕМИЯ</div>
    <div class="kicker">${kicker}</div>
    <div class="name">${esc(c.studentName)}</div>
    <div class="body">${body}</div>
    <div class="footer">
      <span>ID: <span class="id">${esc(c.id)}</span></span>
      <span>${formatDate(c.issuedAt)}</span>
    </div>
  </div>
</body>
</html>`;
}

/** Сертификатты PDF файл кылып түзүп, бөлүшүү баракчасын ачат. */
export async function exportCertificatePdf(c: Certificate): Promise<void> {
  const { uri } = await Print.printToFileAsync({
    html: buildCertificateHtml(c),
    width: 842,
    height: 595,
  });

  if (!(await Sharing.isAvailableAsync())) {
    throw new Error('Бул түзмөктө файлды бөлүшүү жеткиликсиз.');
  }

  await Sharing.shareAsync(uri, {
    mimeType: 'application/pdf',
    UTI: 'com.adobe.pdf',
    dialogTitle: `${c.id}.pdf`,
  });
}
