'use client';

import React from 'react';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import styles from '../legal.module.css';

export default function TermsPage() {
  const { language } = useAuth();
  const tr = (id: string, en: string) => (language === 'id' ? id : en);

  return (
    <div className={styles.page}>
      <article className={styles.article}>
        <p className={styles.meta}>{tr('Pembaruan terakhir: November 2026', 'Last updated: November 2026')}</p>
        <h1 className={styles.title}>{tr('Syarat & Ketentuan Layanan', 'Terms of Service')}</h1>

        <section className={styles.section}>
          <h2>{tr('1. Ruang Lingkup Layanan', '1. Scope of Service')}</h2>
          <p>
            {tr(
              'Invigift menyediakan platform pembuatan halaman hadiah digital interaktif berbasis web dengan tautan kustom dan kartu QR Code. Pengguna bertanggung jawab penuh atas seluruh foto, teks ucapan, dan berkas audio yang diunggah.',
              'Invigift provides a web platform for creating interactive digital gift micro-sites with custom links and downloadable QR codes. Users are solely responsible for all photos, text, and audio files they upload.'
            )}
          </p>
        </section>

        <section className={styles.section}>
          <h2>{tr('2. Pembayaran Sekali Bayar & Aktivasi', '2. One-Time Payment & Activation')}</h2>
          <p>
            {tr(
              'Setiap template kado digital dikenakan biaya satu kali yang seragam sesuai harga yang tertera pada katalog (Rp 38.000 per template) tanpa biaya langganan bulanan. Setelah pembayaran terverifikasi, status situs berubah menjadi aktif dan tautan publik beserta QR Code dapat segera dibagikan.',
              'Each digital gift template is billed as a one-time payment at the price listed in the catalog with no recurring subscription fees. Once payment is verified, the site becomes active and ready to share.'
            )}
          </p>
        </section>

        <section className={styles.section}>
          <h2>{tr('3. Konten & Hak Cipta', '3. Content & Intellectual Property')}</h2>
          <p>
            {tr(
              'Pengguna dilarang mengunggah konten yang melanggar hukum, mengandung unsur kebencian, atau melanggar hak cipta pihak ketiga. Invigift berhak menonaktifkan halaman publik yang terbukti melanggar ketentuan ini.',
              'Users may not upload unlawful content, hate speech, or materials that infringe third-party rights. Invigift reserves the right to deactivate public pages that violate these terms.'
            )}
          </p>
        </section>

        <section className={styles.section}>
          <h2>{tr('4. Perubahan & Penghapusan Situs', '4. Editing & Site Deletion')}</h2>
          <p>
            {tr(
              'Pengguna dapat mengedit teks, foto, maupun musik pada halaman yang sudah aktif kapan saja melalui menu Dasbor Saya tanpa biaya tambahan, atau menghapus situs secara permanen apabila tidak lagi diperlukan.',
              'Users may update text, photos, or music on published sites anytime through My Dashboard at no extra charge, or permanently delete a site whenever desired.'
            )}
          </p>
        </section>

        <Link href="/" className={styles.backLink}>
          {tr('Kembali ke Beranda', 'Back to Home')}
        </Link>
      </article>
    </div>
  );
}
