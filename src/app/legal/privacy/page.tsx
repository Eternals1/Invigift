'use client';

import React from 'react';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { MERCHANT_INFO } from '@/lib/merchantInfo';
import styles from '../legal.module.css';

export default function PrivacyPage() {
  const { language } = useAuth();
  const tr = (id: string, en: string) => (language === 'id' ? id : en);

  return (
    <div className={styles.page}>
      <article className={styles.article}>
        <p className={styles.meta}>
          {tr('Pembaruan terakhir: Desember 2026', 'Last updated: December 2026')}
        </p>
        <h1 className={styles.title}>{tr('Kebijakan Privasi', 'Privacy Policy')}</h1>

        <section className={styles.section}>
          <h2>{tr('1. Data yang Kami Kumpulkan', '1. Information We Collect')}</h2>
          <p>
            {tr(
              'Kami mengumpulkan informasi akun dasar (nama, alamat email, dan nomor kontak opsional untuk pengiriman bukti pembayaran), konten media yang Anda unggah untuk hadiah digital Anda, serta catatan status transaksi untuk keperluan aktivasi situs dan penerbitan invoice.',
              'We collect basic account information (name, email address, and optional phone contact for payment receipts), media assets you upload for your digital gift, and transaction status records required to activate sites and issue invoices.'
            )}
          </p>
        </section>

        <section className={styles.section}>
          <h2>{tr('2. Keamanan Pemrosesan Pembayaran', '2. Payment Processing Security')}</h2>
          <p>
            {tr(
              'Seluruh transaksi pembayaran diproses melalui mitra gerbang pembayaran resmi di Indonesia (termasuk Mayar.id) dengan enkripsi HTTPS. Invigift tidak pernah meminta atau menyimpan kredensial sensitif pembayaran seperti nomor kartu kredit lengkap, PIN, maupun kata sandi perbankan Anda.',
              'All payment transactions are processed through official Indonesian payment gateway partners (including Mayar.id) over encrypted HTTPS connections. Invigift never requests or stores sensitive payment credentials such as full card numbers, PINs, or banking passwords.'
            )}
          </p>
        </section>

        <section className={styles.section}>
          <h2>{tr('3. Penyimpanan & Perlindungan Data', '3. Data Storage & Protection')}</h2>
          <p>
            {tr(
              'Data akun, halaman hadiah, dan media disimpan menggunakan infrastruktur cloud dengan kebijakan Row Level Security (RLS) berbasis kepemilikan akun, sehingga hanya pemilik akun yang dapat mengubah atau menghapus datanya.',
              'Account records, gift sites, and media are stored on cloud infrastructure protected by owner-scoped Row Level Security (RLS) policies so only the account owner can modify or delete their data.'
            )}
          </p>
        </section>

        <section className={styles.section}>
          <h2>{tr('4. Akses Publik & Hak Penghapusan Data', '4. Public Visibility & Data Deletion Rights')}</h2>
          <p>
            {tr(
              'Halaman kado yang berstatus Terpublikasi hanya dapat diakses oleh orang yang memiliki tautan unik atau memindai QR Code Anda, sedangkan Draf bersifat privat. Anda dapat menghapus halaman hadiah digital kapan saja melalui Dasbor Saya atau menghubungi layanan pelanggan kami di ',
              'Published gift pages are accessible to anyone holding your unique slug URL or scanning your QR code, while Draft pages remain private. You may delete any digital gift site anytime from My Dashboard or contact our support team at '
            )}
            <a href={`mailto:${MERCHANT_INFO.supportEmail}`} className={styles.inlineLink}>
              {MERCHANT_INFO.supportEmail}
            </a>
            .
          </p>
        </section>

        <div className={styles.navLinksRow}>
          <Link href="/" className={styles.backLink}>
            {tr('Kembali ke Beranda', 'Back to Home')}
          </Link>
          <Link href="/legal/terms" className={styles.backLink}>
            {tr('Syarat & Ketentuan', 'Terms of Service')}
          </Link>
          <Link href="/legal/refund" className={styles.backLink}>
            {tr('Kebijakan Refund', 'Refund Policy')}
          </Link>
          <Link href="/legal/contact" className={styles.backLink}>
            {tr('Hubungi Kami', 'Contact Us')}
          </Link>
        </div>
      </article>
    </div>
  );
}
