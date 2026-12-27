/**
 * Centralized merchant identity & customer support metadata.
 * Used across footer, checkout, and legal compliance pages (Terms, Privacy, Refund, Contact)
 * so payment gateway KYC reviewers see consistent, transparent Indonesian merchant information.
 */

function cleanPublicEnv(value: string | undefined, fallback: string): string {
  const trimmed = (value || '').trim().replace(/^["']|["']$/g, '').trim();
  return trimmed.length > 0 ? trimmed : fallback;
}

export const MERCHANT_INFO = {
  brandName: cleanPublicEnv(
    process.env.NEXT_PUBLIC_MERCHANT_NAME,
    'Invigift Indonesia'
  ),
  domain: 'invigift.biz.id',
  supportEmail: cleanPublicEnv(
    process.env.NEXT_PUBLIC_SUPPORT_EMAIL,
    'aska.siapa@gmail.com'
  ),
  /** WhatsApp number in international format without '+', e.g. '6285831285361' */
  supportWhatsApp: cleanPublicEnv(
    process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP,
    '6285831285361'
  ),
  /** Matches KTP / business domicile address submitted for Mayar KYC */
  address: cleanPublicEnv(
    process.env.NEXT_PUBLIC_MERCHANT_ADDRESS,
    'Jl. Deli Tua No. 8, Desa Namo Bintang'
  ),
  operationalHoursId: 'Senin – Minggu, 09.00 – 21.00 WIB',
  operationalHoursEn: 'Monday – Sunday, 09:00 – 21:00 WIB (UTC+7)',
} as const;

export function getSupportWhatsAppUrl(customMessage?: string): string | null {
  const raw = MERCHANT_INFO.supportWhatsApp.replace(/\D/g, '');
  if (!raw) return null;
  const normalized = raw.startsWith('0')
    ? `62${raw.slice(1)}`
    : raw.startsWith('8')
    ? `62${raw}`
    : raw;
  const query = customMessage ? `?text=${encodeURIComponent(customMessage)}` : '';
  return `https://wa.me/${normalized}${query}`;
}
