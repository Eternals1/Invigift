'use client';

import React from 'react';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { MERCHANT_INFO } from '@/lib/merchantInfo';
import styles from '../legal.module.css';

export default function TermsPage() {
  const { language } = useAuth();
  const tr = (id: string, en: string) => (language === 'id' ? id : en);

  return (
    <div className={styles.page}>
      <article className={styles.article}>
        <p className={styles.meta}>
          {tr('Pembaruan terakhir: Desember 2026', 'Last updated: December 2026')}
        </p>
        <h1 className={styles.title}>{tr('Syarat & Ketentuan Layanan', 'Terms of Service')}</h1>

        <section className={styles.section}>
          <h2>{tr('1. Ruang Lingkup Layanan', '1. Scope of Service')}</h2>
          <p>
            {tr(
              `${MERCHANT_INFO.brandName} menyediakan platform pembuatan halaman hadiah dan ucapan digital interaktif berbasis web dengan tautan kustom serta kartu QR Code siap cetak. Pengguna bertanggung jawab penuh atas seluruh foto, teks ucapan, dan berkas audio yang diunggah.`,
              `${MERCHANT_INFO.brandName} provides a web platform for creating interactive digital gift and greeting micro-sites with custom links and downloadable QR codes. Users are solely responsible for all photos, text, and audio files they upload.`
            )}
          </p>
        </section>

        <section className={styles.section}>
          <h2>{tr('2. Harga Rupiah (IDR), Pembayaran & Aktivasi Instan', '2. IDR Pricing, Payment & Instant Activation')}</h2>
          <p>
            {tr(
              'Seluruh harga layanan tercantum secara transparan dalam mata uang Rupiah (IDR), yaitu Rp 38.000 per template untuk sekali bayar tanpa biaya langganan bulanan. Pembayaran diproses secara resmi dan aman melalui mitra gerbang pembayaran di Indonesia (mendukung QRIS, Virtual Account perbankan, dan Dompet Digital). Segera setelah pembayaran terverifikasi lunas, status halaman otomatis aktif dan siap dibagikan.',
              'All prices are listed transparently in Indonesian Rupiah (IDR) at Rp 38,000 per template as a one-time payment with no monthly subscription fees. Payments are processed securely through licensed Indonesian payment partners (supporting QRIS, Bank Virtual Accounts, and E-Wallets). Once settlement is confirmed, the site activates automatically.'
            )}
          </p>
        </section>

        <section className={styles.section}>
          <h2>{tr('3. Konten & Hak Cipta', '3. Content & Intellectual Property')}</h2>
          <p>
            {tr(
              'Pengguna dilarang mengunggah konten yang melanggar hukum Republik Indonesia, mengandung unsur perjudian, penipuan, pornografi, ujaran kebencian, atau melanggar hak cipta pihak ketiga. Invigift berhak menonaktifkan halaman publik yang terbukti melanggar ketentuan ini.',
              'Users may not upload content that violates Indonesian law, promotes gambling, fraud, pornography, hate speech, or infringes third-party intellectual property rights. Invigift reserves the right to deactivate public pages that violate these terms.'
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

        <section className={styles.section}>
          <h2>{tr('5. Kebijakan Pengembalian Dana (Refund)', '5. Refund & Cancellation Policy')}</h2>
          <p>
            {tr(
              'Apabila terjadi kegagalan aktivasi halaman setelah saldo terpotong atau terjadi pembayaran ganda (double charge), pelanggan dilindungi oleh jaminan bantuan aktivasi atau pengembalian dana penuh (100%). Ketentuan dan prosedur lengkap tercantum pada halaman ',
              'In the event of an activation failure after payment deduction or a duplicate charge, customers are protected by our activation guarantee or a 100% full refund. Complete procedures are detailed on our '
            )}
            <Link href="/legal/refund" className={styles.inlineLink}>
              {tr('Kebijakan Pengembalian Dana', 'Refund & Cancellation Policy')}
            </Link>
            .
          </p>
        </section>

        <section className={styles.section}>
          <h2>{tr('6. Kontak Layanan Pelanggan', '6. Customer Support Contact')}</h2>
          <p>
            {tr(
              `Pertanyaan atau keluhan terkait layanan dan transaksi dapat disampaikan melalui email resmi ${MERCHANT_INFO.supportEmail} atau halaman `,
              `Questions or complaints regarding our service and transactions can be directed to ${MERCHANT_INFO.supportEmail} or our `
            )}
            <Link href="/legal/contact" className={styles.inlineLink}>
              {tr('Hubungi Kami', 'Contact Us')}
            </Link>
            .
          </p>
        </section>

        <div className={styles.navLinksRow}>
          <Link href="/" className={styles.backLink}>
            {tr('Kembali ke Beranda', 'Back to Home')}
          </Link>
          <Link href="/legal/refund" className={styles.backLink}>
            {tr('Kebijakan Refund', 'Refund Policy')}
          </Link>
          <Link href="/legal/privacy" className={styles.backLink}>
            {tr('Kebijakan Privasi', 'Privacy Policy')}
          </Link>
          <Link href="/legal/contact" className={styles.backLink}>
            {tr('Hubungi Kami', 'Contact Us')}
          </Link>
        </div>
      </article>
    </div>
  );
}
