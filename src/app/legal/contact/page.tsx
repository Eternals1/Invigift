'use client';

import React from 'react';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { getSupportWhatsAppUrl, MERCHANT_INFO } from '@/lib/merchantInfo';
import styles from '../legal.module.css';

export default function ContactPage() {
  const { language } = useAuth();
  const tr = (id: string, en: string) => (language === 'id' ? id : en);
  const waUrl = getSupportWhatsAppUrl(
    'Halo Tim Invigift, saya membutuhkan bantuan terkait pesanan/layanan Invigift.'
  );

  return (
    <div className={styles.page}>
      <article className={styles.article}>
        <p className={styles.meta}>
          {tr('Layanan Pelanggan Resmi', 'Official Customer Support')}
        </p>
        <h1 className={styles.title}>
          {tr('Hubungi Kami', 'Contact Us')}
        </h1>

        <section className={styles.section}>
          <p>
            {tr(
              `${MERCHANT_INFO.brandName} melayani pertanyaan seputar penggunaan template hadiah digital, kendala aktivasi pembayaran, maupun pengajuan pengembalian dana (refund). Tim kami berkomitmen menanggapi setiap pesan masuk paling lambat dalam 1x24 jam.`,
              `${MERCHANT_INFO.brandName} assists with template customization questions, payment activation inquiries, and refund requests. Our support team responds to all inquiries within 24 hours.`
            )}
          </p>
        </section>

        <div className={styles.contactGrid}>
          <div className={styles.contactCard}>
            <p className={styles.contactLabel}>{tr('Nama Layanan / Merchant', 'Merchant / Brand Name')}</p>
            <p className={styles.contactValue}>{MERCHANT_INFO.brandName}</p>
          </div>

          <div className={styles.contactCard}>
            <p className={styles.contactLabel}>{tr('Email Resmi', 'Official Support Email')}</p>
            <p className={styles.contactValue}>
              <a href={`mailto:${MERCHANT_INFO.supportEmail}`} className={styles.inlineLink}>
                {MERCHANT_INFO.supportEmail}
              </a>
            </p>
          </div>

          {waUrl && (
            <div className={styles.contactCard}>
              <p className={styles.contactLabel}>WhatsApp</p>
              <p className={styles.contactValue}>
                <a href={waUrl} target="_blank" rel="noreferrer" className={styles.inlineLink}>
                  +{MERCHANT_INFO.supportWhatsApp.replace(/^\+/, '')} ({tr('Chat Langsung', 'Chat Now')})
                </a>
              </p>
            </div>
          )}

          <div className={styles.contactCard}>
            <p className={styles.contactLabel}>{tr('Jam Operasional', 'Operational Hours')}</p>
            <p className={styles.contactValue}>
              {language === 'id'
                ? MERCHANT_INFO.operationalHoursId
                : MERCHANT_INFO.operationalHoursEn}
            </p>
          </div>

          <div className={styles.contactCard}>
            <p className={styles.contactLabel}>{tr('Alamat / Domisili Operasional', 'Operational Domicile')}</p>
            <p className={styles.contactValue}>{MERCHANT_INFO.address}</p>
          </div>
        </div>

        <section className={styles.section}>
          <h2>{tr('Panduan Kendala Pembayaran', 'Payment Assistance Guide')}</h2>
          <p>
            {tr(
              'Apabila Anda telah menyelesaikan pembayaran melalui QRIS, Virtual Account, atau E-Wallet namun status situs belum otomatis berubah menjadi Aktif dalam 5 menit, Anda dapat menekan tombol "Periksa Status Pembayaran" pada halaman konfirmasi atau mengirimkan Nomor Invoice beserta bukti transaksi ke email layanan pelanggan kami.',
              'If you completed your QRIS, Virtual Account, or E-Wallet payment and your gift site does not activate within 5 minutes, click "Check Payment Status" on the confirmation screen or email your Invoice ID and payment receipt to our customer support.'
            )}
          </p>
        </section>

        <div className={styles.navLinksRow}>
          <Link href="/" className={styles.backLink}>
            {tr('Kembali ke Beranda', 'Back to Home')}
          </Link>
          <Link href="/legal/refund" className={styles.backLink}>
            {tr('Kebijakan Pengembalian Dana', 'Refund Policy')}
          </Link>
          <Link href="/legal/terms" className={styles.backLink}>
            {tr('Syarat & Ketentuan', 'Terms of Service')}
          </Link>
          <Link href="/legal/privacy" className={styles.backLink}>
            {tr('Kebijakan Privasi', 'Privacy Policy')}
          </Link>
        </div>
      </article>
    </div>
  );
}
