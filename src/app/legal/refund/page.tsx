'use client';

import React from 'react';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { MERCHANT_INFO } from '@/lib/merchantInfo';
import styles from '../legal.module.css';

export default function RefundPolicyPage() {
  const { language } = useAuth();
  const tr = (id: string, en: string) => (language === 'id' ? id : en);

  return (
    <div className={styles.page}>
      <article className={styles.article}>
        <p className={styles.meta}>
          {tr('Pembaruan terakhir: Desember 2026', 'Last updated: December 2026')}
        </p>
        <h1 className={styles.title}>
          {tr('Kebijakan Pengembalian Dana & Pembatalan', 'Refund & Cancellation Policy')}
        </h1>

        <section className={styles.section}>
          <h2>{tr('1. Pratinjau Gratis Sebelum Pembayaran', '1. Free Preview Before Checkout')}</h2>
          <p>
            {tr(
              'Invigift menyediakan fitur kustomisasi dan pratinjau penuh secara gratis sebelum pengguna melakukan pembayaran. Seluruh transaksi dilakukan dalam mata uang Rupiah (IDR) dengan harga transparan Rp 38.000 per template (sekali bayar, tanpa langganan berulang).',
              'Invigift provides full customization and interactive preview free of charge prior to checkout. All transactions are processed in Indonesian Rupiah (IDR) at a transparent one-time price of Rp 38,000 per template with no recurring subscription.'
            )}
          </p>
        </section>

        <section className={styles.section}>
          <h2>
            {tr(
              '2. Kondisi yang Berhak Mendapat Pengembalian Dana (Refund 100%)',
              '2. Eligibility for a Full Refund (100%)'
            )}
          </h2>
          <p>
            {tr(
              'Karena layanan berupa produk digital instan yang langsung aktif setelah lunas, pesanan yang telah berhasil dipublikasikan dan digunakan secara normal tidak dapat dibatalkan sepihak. Namun, pengguna berhak memperoleh pengembalian dana penuh (100%) apabila terjadi salah satu kondisi berikut:',
              'Because our service delivers instant digital goods activated immediately upon settlement, successfully published orders functioning normally are generally non-refundable. However, you are entitled to a 100% full refund under any of the following conditions:'
            )}
          </p>
          <ul className={styles.list}>
            <li>
              {tr(
                'Saldo pembeli telah terpotong tetapi halaman hadiah digital gagal aktif dan tim teknis kami tidak dapat mengaktifkannya dalam waktu 1x24 jam sejak laporan diterima.',
                'Your balance was deducted, yet the digital gift page failed to activate and our support team cannot resolve the activation within 24 hours of your report.'
              )}
            </li>
            <li>
              {tr(
                'Terjadi pembayaran ganda (double charge) untuk halaman atau proyek hadiah digital yang sama.',
                'A duplicate payment (double charge) occurred for the exact same digital gift site.'
              )}
            </li>
            <li>
              {tr(
                'Terjadi gangguan sistem fatal dari sisi platform Invigift yang menyebabkan halaman publik maupun QR Code tidak dapat diakses sama sekali sesuai fungsi template.',
                'A platform-side technical defect prevents the published gift page or QR code from functioning as described in the catalog.'
              )}
            </li>
          </ul>
        </section>

        <section className={styles.section}>
          <h2>
            {tr('3. Batas Waktu & Prosedur Pengajuan Refund', '3. Claim Window & How to Request a Refund')}
          </h2>
          <p>
            {tr(
              'Pengajuan pengembalian dana wajib dikirimkan paling lambat 3 (tiga) hari kalender sejak tanggal pembayaran dilakukan dengan menghubungi Layanan Pelanggan resmi kami di ',
              'Refund requests must be submitted within 3 (three) calendar days of the transaction date by contacting our official Customer Support at '
            )}
            <a href={`mailto:${MERCHANT_INFO.supportEmail}`} className={styles.inlineLink}>
              {MERCHANT_INFO.supportEmail}
            </a>
            {tr(' atau melalui halaman ', ' or via our ')}
            <Link href="/legal/contact" className={styles.inlineLink}>
              {tr('Hubungi Kami', 'Contact Us')}
            </Link>
            {tr(', dengan melampirkan:', ' page, including:')}
          </p>
          <ul className={styles.list}>
            <li>{tr('Nomor Invoice / ID Transaksi dan alamat email akun Invigift.', 'Invoice ID / Transaction reference and your Invigift account email.')}</li>
            <li>{tr('Bukti pembayaran yang sah (tangkapan layar mutasi bank, QRIS, atau e-wallet).', 'Valid proof of payment (bank transfer, QRIS, or e-wallet receipt screenshot).')}</li>
            <li>{tr('Keterangan singkat kendala yang dialami beserta nomor rekening/metode tujuan pengembalian dana atas nama pemilik akun.', 'A brief description of the issue and the destination bank/e-wallet details matching the payer identity.')}</li>
          </ul>
        </section>

        <section className={styles.section}>
          <h2>{tr('4. Estimasi Waktu Pemrosesan Dana', '4. Refund Processing Timeline')}</h2>
          <p>
            {tr(
              'Tim kami akan memverifikasi laporan Anda dalam waktu 1–2 hari kerja. Setelah permohonan disetujui, pengembalian dana akan diproses kembali ke rekening atau metode pembayaran pelanggan dalam estimasi 3–7 hari kerja sesuai ketentuan operasional mitra pembayaran dan perbankan tanpa potongan biaya admin dari pihak Invigift.',
              'Our team verifies requests within 1–2 business days. Once approved, refunds are disbursed back to your bank account or original payment channel within 3–7 business days depending on banking settlement schedules, with zero administrative fee deducted by Invigift.'
            )}
          </p>
        </section>

        <div className={styles.navLinksRow}>
          <Link href="/" className={styles.backLink}>
            {tr('Kembali ke Beranda', 'Back to Home')}
          </Link>
          <Link href="/legal/terms" className={styles.backLink}>
            {tr('Syarat & Ketentuan', 'Terms of Service')}
          </Link>
          <Link href="/legal/contact" className={styles.backLink}>
            {tr('Hubungi Kami', 'Contact Us')}
          </Link>
        </div>
      </article>
    </div>
  );
}
