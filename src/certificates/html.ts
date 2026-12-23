import { formatDate } from '../profile/format';
import type { Certificate } from './types';

const ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (v: string) => v.replace(/[&<>"']/g, (c) => ESCAPES[c] ?? c);

/** PDF үчүн HTML (A4 ландшафт). Колдонуучунун маалыматы escape кылынат. */
export function buildCertificateHtml(c: Certificate): string {
  const red = c.variant === 'red';
  const accent = red ? '#E5383B' : '#2F6BFF';
  const kicker = red ? 'РАСМИЙ КЫЗЫЛ СЕРТИФИКАТ' : 'РАСМИЙ КӨК СЕРТИФИКАТ';
  const course = esc(c.course_title);
  const body = red ? `«${course}» курсун ${c.score}% жыйынтык менен артыкчылык менен аяктады.` : `«${course}» курсун толук аяктады.`;
  return `<!doctype html><html><head><meta charset="utf-8" /><style>
  body{font-family:sans-serif;margin:0;padding:40px;color:#0A1140}
  .frame{border:6px solid ${accent};border-radius:18px;padding:36px 48px;height:440px;box-sizing:border-box;text-align:center;position:relative}
  .logo{font-size:26px;font-weight:800;color:#1B2FD6}.logo-sub{font-size:11px;letter-spacing:2px;color:#555}
  .kicker{color:${accent};font-weight:700;letter-spacing:2px;margin-top:28px}
  .name{font-size:40px;font-weight:800;margin:12px 0}.body{font-size:18px;color:#333}
  .footer{position:absolute;bottom:28px;left:48px;right:48px;display:flex;justify-content:space-between;font-size:14px;color:#555}
  .id{font-family:monospace;font-weight:700;color:#0A1140}
  </style></head><body><div class="frame">
  <div class="logo">IT-ADIS</div><div class="logo-sub">IT АКАДЕМИЯ</div>
  <div class="kicker">${kicker}</div><div class="name">${esc(c.student_name)}</div><div class="body">${body}</div>
  <div class="footer"><span>ID: <span class="id">${esc(c.id)}</span></span><span>${formatDate(c.issued_at)}</span></div>
  </div></body></html>`;
}
