'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  CheckCircle2,
  ClipboardList,
  Copy,
  CreditCard,
  Download,
  ExternalLink,
  Eye,
  Gift,
  Link2,
  MessageCircle,
  Pencil,
  Plus,
  QrCode,
  Receipt,
  Search,
  Settings,
  Share2,
  Store,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import * as storage from '@/lib/storage';
import {
  createCustomerOrderLink,
  fetchMyPartnerOrders,
  updateMyPartnerSettings,
} from '@/lib/partners';
import { getTemplateById } from '@/data/templates';
import {
  getDisplaySitePath,
  getPartnerOrderUrl,
  getPublicSiteUrl,
} from '@/lib/siteUrl';
import {
  downloadPartnerGreetingCardPng,
  downloadShapedQrPng,
} from '@/lib/shapedQr';
import ShapedQrCode from '@/components/ShapedQrCode';
import type {
  PartnerOrder,
  PartnerProfile,
  RsvpAttendanceStatus,
  Site,
  SiteRsvp,
} from '@/types';
import styles from './dashboard.module.css';

const formatRp = (n: number) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(n);

function QrModal({
  site,
  partner,
  onClose,
  tr,
}: {
  site: Site;
  partner: PartnerProfile | null;
  onClose: () => void;
  tr: (id: string, en: string) => string;
}) {
  const [copied, setCopied] = useState(false);
  const [cardShopName, setCardShopName] = useState(partner?.shopName || '');
  const url = getPublicSiteUrl(site.slug, { isPartner: Boolean(partner) });

  const recipientLabel = String(
    site.customization?.recipient_name ||
      (site.customization?.bride_nickname && site.customization?.groom_nickname
        ? `${site.customization.bride_nickname} & ${site.customization.groom_nickname}`
        : '')
  ).trim();

  const handleDownloadCard = () => {
    void downloadPartnerGreetingCardPng({
      qr: {
        data: url,
        shape: site.qrConfig?.shape || 'rounded',
        foreground: site.qrConfig?.foreground || '#141416',
        background: site.qrConfig?.background || '#FFFFFF',
      },
      shopName: cardShopName.trim(),
      recipientName: recipientLabel,
      fileName: `kartu-qr-${site.slug}.png`,
    });
  };

  const handleDownload = () => {
    void downloadShapedQrPng(
      {
        data: url,
        shape: site.qrConfig?.shape || 'rounded',
        foreground: site.qrConfig?.foreground || '#141416',
        background: site.qrConfig?.background || '#FFFFFF',
      },
      `qr-${site.slug}.png`,
      600
    );
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(url).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(
    tr(
      `Ada halaman spesial untukmu di sini: ${url}`,
      `Here is a special invitation/gift page for you: ${url}`
    )
  )}`;

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.modalCard} onClick={(e) => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <h3 className={styles.modalTitle}>{tr('QR Code & Kartu Siap Cetak', 'QR Code & Print Card')}</h3>
          <button type="button" className={styles.modalClose} onClick={onClose} aria-label="Close">
            <X size={16} strokeWidth={1.75} />
          </button>
        </div>

        <div className={styles.qrBox}>
          <ShapedQrCode
            data={url}
            shape={site.qrConfig?.shape || 'rounded'}
            foreground={site.qrConfig?.foreground || '#141416'}
            background={site.qrConfig?.background || '#FFFFFF'}
            size={210}
            alt={`QR ${site.slug}`}
          />
        </div>

        <p
          style={{
            fontSize: 'var(--text-caption)',
            color: 'var(--text-secondary)',
            wordBreak: 'break-all',
            textAlign: 'center',
            marginBottom: '0.85rem',
          }}
        >
          {url}
        </p>

        <div style={{ marginBottom: '0.9rem' }}>
          <label
            style={{
              display: 'block',
              fontSize: '0.75rem',
              fontWeight: 600,
              color: 'var(--text-secondary)',
              marginBottom: '0.3rem',
            }}
          >
            {tr('Nama Toko / Pengirim di Kartu Cetak (Opsional)', 'Store / Sender Signature on Print Card')}
          </label>
          <input
            type="text"
            value={cardShopName}
            onChange={(e) => setCardShopName(e.target.value)}
            placeholder={tr('Contoh: Aulia Flogift', 'e.g. Aulia Flogift')}
            style={{
              width: '100%',
              padding: '0.55rem 0.78rem',
              borderRadius: 'var(--radius-sm, 8px)',
              border: '1px solid var(--border-strong)',
              background: 'var(--bg-dark)',
              color: 'var(--text-primary)',
              fontSize: '0.82rem',
            }}
          />
        </div>

        <div className={styles.modalBtnStack}>
          <button
            type="button"
            onClick={handleDownloadCard}
            className={`${styles.btnAction} ${styles.btnPayAction}`}
            style={{ padding: '0.68rem' }}
          >
            <Download size={15} strokeWidth={1.75} />
            <span>{tr('Unduh Kartu Ucapan QR Siap Cetak (PNG)', 'Download Print-Ready QR Card (PNG)')}</span>
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className={styles.btnAction}
            style={{ padding: '0.68rem' }}
          >
            <QrCode size={15} strokeWidth={1.75} />
            <span>{tr('Unduh QR Code Polos (PNG)', 'Download Plain QR Code (PNG)')}</span>
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className={styles.btnAction}
            style={{ padding: '0.68rem' }}
          >
            <Copy size={15} strokeWidth={1.75} />
            <span>{copied ? tr('Tautan Tersalin', 'Link Copied') : tr('Salin Tautan', 'Copy Link')}</span>
          </button>
          <a
            href={whatsappHref}
            target="_blank"
            rel="noreferrer"
            className={styles.btnAction}
            style={{ padding: '0.68rem' }}
          >
            <Share2 size={15} strokeWidth={1.75} />
            <span>{tr('Bagikan via WhatsApp', 'Share via WhatsApp')}</span>
          </a>
        </div>
      </div>
    </div>
  );
}

function AttendanceModal({
  site,
  onClose,
  onCountChange,
  tr,
}: {
  site: Site;
  onClose: () => void;
  onCountChange: (siteId: string, nextCount: number) => void;
  tr: (id: string, en: string) => string;
}) {
  const [rsvps, setRsvps] = useState<SiteRsvp[]>(() => storage.getLocalSiteRsvps(site.id));
  const [loadingList, setLoadingList] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'all' | RsvpAttendanceStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [guestTargetName, setGuestTargetName] = useState('');
  const [copiedGuestLink, setCopiedGuestLink] = useState(false);

  useEffect(() => {
    let active = true;
    storage.fetchSiteRsvps(site.id).then((list) => {
      if (!active) return;
      setRsvps(list);
      onCountChange(site.id, list.length);
      setLoadingList(false);
    });
    return () => {
      active = false;
    };
  }, [site.id, onCountChange]);

  const baseUrl = getPublicSiteUrl(site.slug);
  const personalizedUrl = useMemo(() => {
    const trimmed = guestTargetName.trim();
    if (!trimmed) return baseUrl;
    return `${baseUrl}?to=${encodeURIComponent(trimmed)}`;
  }, [baseUrl, guestTargetName]);

  const coupleTitle = useMemo(() => {
    const bride = String(site.customization?.bride_nickname || '').trim();
    const groom = String(site.customization?.groom_nickname || '').trim();
    if (bride && groom) return `${bride} & ${groom}`;
    return getDisplaySitePath(site.slug);
  }, [site]);

  const summary = useMemo(() => {
    let hadirEntries = 0;
    let hadirPax = 0;
    let tidakHadirEntries = 0;
    let raguEntries = 0;

    for (const item of rsvps) {
      if (item.attendance === 'hadir') {
        hadirEntries += 1;
        hadirPax += Math.max(1, item.guestCount || 1);
      } else if (item.attendance === 'tidak_hadir') {
        tidakHadirEntries += 1;
      } else {
        raguEntries += 1;
      }
    }

    return {
      hadirEntries,
      hadirPax,
      tidakHadirEntries,
      raguEntries,
      total: rsvps.length,
    };
  }, [rsvps]);

  const filteredRsvps = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rsvps.filter((item) => {
      if (statusFilter !== 'all' && item.attendance !== statusFilter) return false;
      if (!q) return true;
      return (
        item.guestName.toLowerCase().includes(q) ||
        (item.message || '').toLowerCase().includes(q)
      );
    });
  }, [rsvps, statusFilter, searchQuery]);

  const handleCopyGuestLink = () => {
    navigator.clipboard.writeText(personalizedUrl).then(() => {
      setCopiedGuestLink(true);
      setTimeout(() => setCopiedGuestLink(false), 2000);
    });
  };

  const handleDeleteEntry = async (rsvpId: string) => {
    await storage.deleteSiteRsvp(site.id, rsvpId);
    setRsvps((prev) => {
      const next = prev.filter((r) => r.id !== rsvpId);
      onCountChange(site.id, next.length);
      return next;
    });
  };

  const handleExportCsv = () => {
    const headers = [
      tr('Nama Tamu', 'Guest Name'),
      tr('Status Kehadiran', 'Attendance'),
      tr('Jumlah Orang', 'Guest Count'),
      tr('Ucapan & Doa', 'Message'),
      tr('Waktu Konfirmasi', 'Submitted At'),
    ];

    const statusLabel = (st: RsvpAttendanceStatus) =>
      st === 'hadir'
        ? tr('Hadir', 'Attending')
        : st === 'tidak_hadir'
        ? tr('Berhalangan', 'Not Attending')
        : tr('Masih Ragu', 'Tentative');

    const escapeCsv = (val: string | number) => {
      const s = String(val ?? '').replace(/"/g, '""');
      return `"${s}"`;
    };

    const rows = filteredRsvps.map((r) =>
      [
        escapeCsv(r.guestName),
        escapeCsv(statusLabel(r.attendance)),
        escapeCsv(r.attendance === 'tidak_hadir' ? 0 : r.guestCount),
        escapeCsv(r.message || '-'),
        escapeCsv(new Date(r.createdAt).toLocaleString('id-ID')),
      ].join(',')
    );

    const csvContent = '\uFEFF' + [headers.map(escapeCsv).join(','), ...rows].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `kehadiran-${site.slug}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const waGuestMessage = `https://wa.me/?text=${encodeURIComponent(
    guestTargetName.trim()
      ? `Kepada Yth. ${guestTargetName.trim()},\n\nTanpa mengurangi rasa hormat, kami mengundang Bapak/Ibu/Saudara/i untuk menghadiri acara pernikahan kami (${coupleTitle}).\n\nBuka undangan digital di sini:\n${personalizedUrl}`
      : `Buka undangan pernikahan digital kami (${coupleTitle}) di sini:\n${personalizedUrl}`
  )}`;

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.attendanceModalCard} onClick={(e) => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <div>
            <h3 className={styles.modalTitle}>
              {tr('Tabel Kehadiran & Link Tamu', 'Attendance Table & Guest Links')}
            </h3>
            <p className={styles.attendanceSub}>{coupleTitle}</p>
          </div>
          <button type="button" className={styles.modalClose} onClick={onClose} aria-label="Close">
            <X size={16} strokeWidth={1.75} />
          </button>
        </div>

        {/* Personalized Guest Link Generator (?to=Nama+Tamu) */}
        <div className={styles.guestGeneratorBox}>
          <div className={styles.guestGeneratorLabelRow}>
            <UserPlus size={14} strokeWidth={1.9} />
            <span>
              {tr(
                'Buat Link Nama Tamu Otomatis (?to=)',
                'Generate Personalized Guest Link (?to=)'
              )}
            </span>
          </div>
          <div className={styles.guestGeneratorControls}>
            <input
              type="text"
              value={guestTargetName}
              onChange={(e) => setGuestTargetName(e.target.value)}
              placeholder={tr(
                'Ketik nama tamu, misal: Budi & Partner',
                'Enter guest name, e.g. Budi & Partner'
              )}
              className={styles.guestInput}
            />
            <button
              type="button"
              onClick={handleCopyGuestLink}
              className={`${styles.btnAction} ${styles.btnPayAction}`}
            >
              <Copy size={14} strokeWidth={1.8} />
              <span>{copiedGuestLink ? tr('Tersalin', 'Copied') : tr('Salin Link', 'Copy Link')}</span>
            </button>
            <a
              href={waGuestMessage}
              target="_blank"
              rel="noreferrer"
              className={styles.btnAction}
            >
              <Share2 size={14} strokeWidth={1.8} />
              <span>WhatsApp</span>
            </a>
          </div>
          <p className={styles.guestUrlPreview}>{personalizedUrl}</p>
        </div>

        {/* 4 Summary Metrics */}
        <div className={styles.rsvpSummaryGrid}>
          <div className={styles.rsvpMetricCard}>
            <span className={styles.rsvpMetricLabel}>{tr('Hadir', 'Attending')}</span>
            <strong className={`${styles.rsvpMetricVal} ${styles.rsvpMetricAttend}`}>
              {summary.hadirPax} {tr('orang', 'guests')}
            </strong>
            <span className={styles.rsvpMetricHint}>
              {summary.hadirEntries} {tr('konfirmasi', 'entries')}
            </span>
          </div>
          <div className={styles.rsvpMetricCard}>
            <span className={styles.rsvpMetricLabel}>{tr('Berhalangan', 'Unable')}</span>
            <strong className={styles.rsvpMetricVal}>{summary.tidakHadirEntries}</strong>
            <span className={styles.rsvpMetricHint}>{tr('tamu', 'entries')}</span>
          </div>
          <div className={styles.rsvpMetricCard}>
            <span className={styles.rsvpMetricLabel}>{tr('Masih Ragu', 'Tentative')}</span>
            <strong className={styles.rsvpMetricVal}>{summary.raguEntries}</strong>
            <span className={styles.rsvpMetricHint}>{tr('tamu', 'entries')}</span>
          </div>
          <div className={styles.rsvpMetricCard}>
            <span className={styles.rsvpMetricLabel}>{tr('Total Respon', 'Total Responses')}</span>
            <strong className={styles.rsvpMetricVal}>{summary.total}</strong>
            <span className={styles.rsvpMetricHint}>{tr('ucapan masuk', 'submitted')}</span>
          </div>
        </div>

        {/* Filter Bar + Search + CSV Download */}
        <div className={styles.rsvpToolbar}>
          <div className={styles.rsvpFilterPills}>
            {(
              [
                { id: 'all', label: tr('Semua', 'All') },
                { id: 'hadir', label: tr('Hadir', 'Attending') },
                { id: 'tidak_hadir', label: tr('Berhalangan', 'Unable') },
                { id: 'ragu', label: tr('Masih Ragu', 'Tentative') },
              ] as const
            ).map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => setStatusFilter(pill.id)}
                className={`${styles.rsvpPill} ${
                  statusFilter === pill.id ? styles.rsvpPillActive : ''
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>

          <div className={styles.rsvpRightTools}>
            <div className={styles.rsvpSearchBox}>
              <Search size={14} strokeWidth={1.8} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={tr('Cari nama tamu...', 'Search guest...')}
                className={styles.rsvpSearchInput}
              />
            </div>
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={filteredRsvps.length === 0}
              className={styles.btnAction}
            >
              <Download size={14} strokeWidth={1.8} />
              <span>{tr('Unduh CSV', 'Export CSV')}</span>
            </button>
          </div>
        </div>

        {/* Table Body */}
        <div className={styles.rsvpTableWrap}>
          {loadingList ? (
            <div className={styles.rsvpEmptyBox}>
              {tr('Memuat data kehadiran...', 'Loading attendance list...')}
            </div>
          ) : filteredRsvps.length === 0 ? (
            <div className={styles.rsvpEmptyBox}>
              {rsvps.length === 0
                ? tr(
                    'Belum ada tamu yang mengisi konfirmasi kehadiran.',
                    'No attendance confirmations submitted yet.'
                  )
                : tr(
                    'Tidak ada data tamu yang cocok dengan filter ini.',
                    'No entries match the current filter.'
                  )}
            </div>
          ) : (
            <table className={styles.rsvpTable}>
              <thead>
                <tr>
                  <th>{tr('Nama Tamu', 'Guest Name')}</th>
                  <th>{tr('Status', 'Status')}</th>
                  <th>{tr('Jml', 'Pax')}</th>
                  <th>{tr('Ucapan & Doa', 'Wishes')}</th>
                  <th>{tr('Waktu', 'Date')}</th>
                  <th aria-label={tr('Aksi', 'Action')} />
                </tr>
              </thead>
              <tbody>
                {filteredRsvps.map((row) => (
                  <tr key={row.id}>
                    <td className={styles.rsvpNameCell}>{row.guestName}</td>
                    <td>
                      <span
                        className={`${styles.rsvpBadge} ${
                          row.attendance === 'hadir'
                            ? styles.rsvpBadgeHadir
                            : row.attendance === 'tidak_hadir'
                            ? styles.rsvpBadgeTidak
                            : styles.rsvpBadgeRagu
                        }`}
                      >
                        {row.attendance === 'hadir'
                          ? tr('Hadir', 'Attending')
                          : row.attendance === 'tidak_hadir'
                          ? tr('Berhalangan', 'Unable')
                          : tr('Masih Ragu', 'Tentative')}
                      </span>
                    </td>
                    <td className={styles.rsvpPaxCell}>
                      {row.attendance === 'tidak_hadir' ? '-' : `${row.guestCount} org`}
                    </td>
                    <td className={styles.rsvpMsgCell}>{row.message || '-'}</td>
                    <td className={styles.rsvpTimeCell}>
                      {new Date(row.createdAt).toLocaleDateString('id-ID', {
                        day: '2-digit',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className={styles.rsvpActionCell}>
                      <button
                        type="button"
                        onClick={() => handleDeleteEntry(row.id)}
                        className={styles.rsvpDeleteIconBtn}
                        title={tr('Hapus entri', 'Delete entry')}
                      >
                        <Trash2 size={14} strokeWidth={1.75} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const router = useRouter();
  const { user, partner, refreshPartner, loading, language } = useAuth();
  const [sites, setSites] = useState<Site[]>([]);
  const [partnerOrders, setPartnerOrders] = useState<PartnerOrder[]>([]);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [qrSite, setQrSite] = useState<Site | null>(null);
  const [attendanceSite, setAttendanceSite] = useState<Site | null>(null);
  const [rsvpCounts, setRsvpCounts] = useState<Record<string, number>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedOrderToken, setCopiedOrderToken] = useState<string | null>(null);

  // Partner customer link generator modal state
  const [showCreateLinkModal, setShowCreateLinkModal] = useState(false);
  const [customerLabelInput, setCustomerLabelInput] = useState('');
  const [creatingLink, setCreatingLink] = useState(false);
  const [createdOrderResult, setCreatedOrderResult] = useState<PartnerOrder | null>(null);
  const [copiedCreatedMode, setCopiedCreatedMode] = useState<'url' | 'wa' | null>(null);
  const [partnerError, setPartnerError] = useState<string | null>(null);

  // Partner shop & WhatsApp settings modal state
  const [showPartnerSettings, setShowPartnerSettings] = useState(false);
  const [shopNameInput, setShopNameInput] = useState('');
  const [shopWaInput, setShopWaInput] = useState('');
  const [savingPartnerSettings, setSavingPartnerSettings] = useState(false);

  const tr = (id: string, en: string) => (language === 'id' ? id : en);

  useEffect(() => {
    if (!loading && !user) {
      router.push('/auth/login?next=/dashboard');
    }
  }, [user, loading, router]);

  useEffect(() => {
    if (!user) return;
    setSites(storage.getUserSites(user.id));

    if (storage.isCloud()) {
      storage.syncUserSitesFromCloud(user.id).then((cloudSites) => {
        if (cloudSites) setSites(cloudSites);
      });
    }
  }, [user]);

  useEffect(() => {
    if (!user || !partner) {
      setPartnerOrders([]);
      return;
    }
    setShopNameInput(partner.shopName);
    setShopWaInput(partner.whatsapp || '');
    fetchMyPartnerOrders(user.id).then((orders) => {
      setPartnerOrders(orders);
    });
  }, [user, partner]);

  const partnerOrdersBySiteId = useMemo(() => {
    const map: Record<string, PartnerOrder> = {};
    for (const o of partnerOrders) {
      map[o.siteId] = o;
    }
    return map;
  }, [partnerOrders]);

  // Prefetch RSVP counts for wedding sites so badge displays immediately on dashboard cards
  useEffect(() => {
    if (sites.length === 0) return;
    let active = true;
    const weddingSites = sites.filter(
      (s) => getTemplateById(s.templateId)?.category === 'wedding'
    );
    weddingSites.forEach((ws) => {
      storage.fetchSiteRsvps(ws.id).then((list) => {
        if (!active) return;
        setRsvpCounts((prev) => ({ ...prev, [ws.id]: list.length }));
      });
    });
    return () => {
      active = false;
    };
  }, [sites]);

  if (loading || !user) {
    return (
      <div
        style={{
          minHeight: 'calc(100vh - 72px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'var(--bg-dark)',
        }}
      >
        <div
          style={{
            width: 38,
            height: 38,
            border: '3px solid var(--border)',
            borderTopColor: 'var(--primary)',
            borderRadius: '50%',
            animation: 'spin 0.8s linear infinite',
          }}
        />
      </div>
    );
  }

  const handleDelete = (id: string) => {
    storage.deleteSite(id);
    setSites((prev) => prev.filter((s) => s.id !== id));
    setPartnerOrders((prev) => prev.filter((o) => o.siteId !== id));
    setDeleteConfirm(null);
  };

  const handleCopySlug = (site: Site) => {
    navigator.clipboard
      .writeText(getPublicSiteUrl(site.slug, { isPartner: Boolean(partner) }))
      .then(() => {
        setCopiedId(site.id);
        setTimeout(() => setCopiedId(null), 1800);
      });
  };

  const buildCustomerWhatsAppShareText = (order: PartnerOrder) => {
    const orderUrl = getPartnerOrderUrl(order.token);
    const shop = partner?.shopName || 'Toko Kami';
    const buyer = order.customerLabel ? ` (${order.customerLabel})` : '';
    return tr(
      `Halo Kak! Berikut tautan khusus dari ${shop} untuk memilih desain template serta mengisi foto, musik, dan ucapan kartu digital pesanan Anda${buyer}:\n\n${orderUrl}\n\nCatatan: Tidak perlu daftar/login akun. Setelah selesai mengisi dan klik Simpan/Kirim, kabari kami kembali ya Kak agar segera kami aktifkan dan cetak QR Code-nya. Terima kasih!`,
      `Hi! Here is your personal link from ${shop} to choose a template and fill in photos, music, and wishes for your digital card${buyer}:\n\n${orderUrl}\n\nNo account sign-up required. Once you save & submit, let us know so we can activate and print your QR card!`
    );
  };

  const handleCopyOrderLink = (order: PartnerOrder) => {
    navigator.clipboard.writeText(getPartnerOrderUrl(order.token)).then(() => {
      setCopiedOrderToken(order.token);
      setTimeout(() => setCopiedOrderToken(null), 2000);
    });
  };

  const handleCreateCustomerLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !partner) return;
    setCreatingLink(true);
    setPartnerError(null);
    try {
      const res = await createCustomerOrderLink({
        customerLabel: customerLabelInput.trim() || 'Pesanan Customer',
        defaultTemplateId: 'la-petite-fleuriste',
        partner,
        userId: user.id,
      });

      if (!res.ok || !res.order) {
        setPartnerError(res.error || tr('Gagal membuat tautan customer.', 'Failed to create customer link.'));
        return;
      }

      setCreatedOrderResult(res.order);
      setPartnerOrders((prev) => [res.order!, ...prev]);
      if (storage.isCloud()) {
        const refreshedSites = await storage.syncUserSitesFromCloud(user.id);
        setSites(refreshedSites);
      } else {
        setSites(storage.getUserSites(user.id));
      }
    } finally {
      setCreatingLink(false);
    }
  };

  const handleSavePartnerSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPartnerSettings(true);
    setPartnerError(null);
    try {
      const res = await updateMyPartnerSettings(shopNameInput, shopWaInput);
      if (!res.ok) {
        setPartnerError(res.error || 'Gagal menyimpan pengaturan toko.');
        return;
      }
      await refreshPartner();
      setShowPartnerSettings(false);
    } finally {
      setSavingPartnerSettings(false);
    }
  };

  const handleCountChange = (siteId: string, nextCount: number) => {
    setRsvpCounts((prev) => ({ ...prev, [siteId]: nextCount }));
  };

  const publishedCount = sites.filter((s) => s.status === 'published').length;
  const totalViews = sites.reduce((acc, site) => acc + (site.views || 0), 0);
  const submittedCustomerOrdersCount = partnerOrders.filter((o) => {
    const linkedSite = sites.find((s) => s.id === o.siteId);
    return o.status === 'submitted' && linkedSite && linkedSite.status !== 'published';
  }).length;

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <header className={styles.header}>
          <div>
            <h1 className={styles.title}>{tr('Dasbor Saya', 'My Dashboard')}</h1>
            <p className={styles.subtitle}>
              {tr(
                'Kelola halaman kado maupun undangan digital, cek tabel kehadiran, dan unduh QR Code Anda.',
                'Manage your digital gifts and invitations, view guest attendance tables, and download QR codes.'
              )}
            </p>
          </div>
          <div className={styles.headerActions}>
            <Link href="/profile" className={styles.btnSecondary}>
              <Receipt size={15} strokeWidth={1.75} />
              <span>{tr('Riwayat Tagihan', 'Billing History')}</span>
            </Link>
            <Link href="/catalog" className={styles.btnCreate}>
              <Plus size={16} strokeWidth={2} />
              <span>{tr('Buat Halaman Baru', 'Create New Page')}</span>
            </Link>
          </div>
        </header>

        <section className={styles.stats} aria-label="Dashboard summary">
          <div className={styles.statCard}>
            <div className={styles.statLabel}>{tr('Total Situs', 'Total Sites')}</div>
            <div className={styles.statValue}>{sites.length}</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>{tr('Sudah Aktif', 'Published')}</div>
            <div className={styles.statValue}>{publishedCount}</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>{tr('Total Kunjungan', 'Total Views')}</div>
            <div className={styles.statValue}>{totalViews}</div>
          </div>
        </section>

        {partner && (
          <section
            aria-label="Partner B2B Panel"
            style={{
              background: 'var(--bg-card)',
              border: '1.5px solid var(--primary)',
              borderRadius: 'var(--radius-md)',
              padding: '1.35rem 1.5rem',
              marginBottom: '2.25rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '1.1rem',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                flexWrap: 'wrap',
                gap: '1rem',
              }}
            >
              <div>
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.42rem',
                    padding: '0.24rem 0.65rem',
                    borderRadius: 999,
                    background: 'var(--primary-soft)',
                    color: 'var(--primary)',
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    letterSpacing: '0.03em',
                    marginBottom: '0.5rem',
                  }}
                >
                  <Store size={13} strokeWidth={2} />
                  <span>PANEL MITRA RESMI · {partner.shopName.toUpperCase()}</span>
                </div>
                <h2
                  style={{
                    fontFamily: 'var(--font-serif)',
                    fontSize: '1.35rem',
                    fontWeight: 500,
                    margin: '0 0 0.25rem',
                    color: 'var(--text-primary)',
                  }}
                >
                  {tr(
                    'Buat Kartu Digital untuk Pembeli Buket Anda',
                    'Create Digital Gift Cards for Your Customers'
                  )}
                </h2>
                <p
                  style={{
                    margin: 0,
                    fontSize: 'var(--text-body-sm)',
                    color: 'var(--text-secondary)',
                    maxWidth: 640,
                    lineHeight: 1.55,
                  }}
                >
                  {tr(
                    'Kirim tautan khusus tanpa harga & tanpa login agar customer mengisi sendiri, atau kerjakan langsung oleh admin toko.',
                    'Send a price-free, no-login link for your customer to fill in themselves, or build it directly as store admin.'
                  )}
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setShopNameInput(partner.shopName);
                  setShopWaInput(partner.whatsapp || '');
                  setPartnerError(null);
                  setShowPartnerSettings(true);
                }}
                className={styles.btnSecondary}
                style={{ padding: '0.55rem 0.9rem' }}
              >
                <Settings size={14} strokeWidth={1.85} />
                <span>{tr('Nama Toko & WA', 'Store & WhatsApp')}</span>
              </button>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                gap: '0.75rem',
              }}
            >
              <div
                style={{
                  padding: '0.8rem 1rem',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-dark)',
                  border: '1px solid var(--border)',
                }}
              >
                <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginBottom: '0.2rem' }}>
                  {tr('Harga Modal Mitra', 'Partner Unit Rate')}
                </div>
                <div style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--primary)' }}>
                  {formatRp(partner.partnerPrice)}{' '}
                  <span
                    style={{
                      fontSize: '0.76rem',
                      color: 'var(--text-muted)',
                      textDecoration: 'line-through',
                      fontWeight: 500,
                    }}
                  >
                    Rp 38.000
                  </span>
                </div>
              </div>

              <div
                style={{
                  padding: '0.8rem 1rem',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-dark)',
                  border: '1px solid var(--border)',
                }}
              >
                <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginBottom: '0.2rem' }}>
                  {tr('Kuota Gratis (Trial)', 'Free Trial Credits')}
                </div>
                <div style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                  {partner.freeCredits} {tr('slot gratis', 'free slots')}
                </div>
              </div>

              <div
                style={{
                  padding: '0.8rem 1rem',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-dark)',
                  border: '1px solid var(--border)',
                }}
              >
                <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginBottom: '0.2rem' }}>
                  {tr('Siap Diaktifkan (Diisi Customer)', 'Filled by Customer')}
                </div>
                <div style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                  {submittedCustomerOrdersCount} {tr('pesanan', 'orders')}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => {
                  setCustomerLabelInput('');
                  setCreatedOrderResult(null);
                  setCopiedCreatedMode(null);
                  setPartnerError(null);
                  setShowCreateLinkModal(true);
                }}
                className={styles.btnCreate}
                style={{ padding: '0.76rem 1.25rem' }}
              >
                <Link2 size={16} strokeWidth={2} />
                <span>{tr('Buat Link Isi Sendiri (Untuk Customer)', 'Create Self-Fill Link for Customer')}</span>
              </button>

              <Link href="/catalog" className={styles.btnSecondary} style={{ padding: '0.76rem 1.15rem' }}>
                <Plus size={15} strokeWidth={1.85} />
                <span>{tr('Isi Sendiri oleh Admin Toko', 'Fill Directly as Store Admin')}</span>
              </Link>
            </div>
          </section>
        )}

        {sites.length === 0 ? (
          <div className={styles.emptyState}>
            <h2 className={styles.emptyTitle}>
              {tr('Belum ada halaman digital', 'No digital pages yet')}
            </h2>
            <p className={styles.emptyText}>
              {tr(
                'Mulai dengan memilih template hadiah atau undangan yang sesuai dengan momen Anda di katalog kami.',
                'Start by choosing a gift or wedding invitation template from the catalog.'
              )}
            </p>
            <Link href="/catalog" className={styles.btnCreate}>
              {tr('Jelajahi Katalog', 'Browse Catalog')}
            </Link>
          </div>
        ) : (
          <div className={styles.grid}>
            {sites.map((site) => {
              const template = getTemplateById(site.templateId);
              const isPublished = site.status === 'published';
              const isPending = site.status === 'pending_payment';
              const isWedding = template?.category === 'wedding';
              const linkedOrder = partnerOrdersBySiteId[site.id];
              const isCustomerSubmitted =
                Boolean(linkedOrder) && !isPublished && linkedOrder.status === 'submitted';
              const isWaitingCustomer =
                Boolean(linkedOrder) && !isPublished && linkedOrder.status === 'pending_fill';
              const subtitlePerson =
                site.customization?.bride_nickname && site.customization?.groom_nickname
                  ? `${String(site.customization.bride_nickname)} & ${String(
                      site.customization.groom_nickname
                    )}`
                  : site.customization?.recipient_name
                  ? String(site.customization.recipient_name)
                  : '';
              const rsvpCount = rsvpCounts[site.id];

              return (
                <article key={site.id} className={styles.siteCard}>
                  <div
                    className={styles.previewBanner}
                    style={{
                      background: `linear-gradient(135deg, ${
                        site.colorScheme?.primary ?? '#B91C47'
                      }, ${site.colorScheme?.background ?? '#1A0A0F'})`,
                    }}
                  >
                    {linkedOrder ? (
                      <span
                        style={{
                          padding: '0.22rem 0.58rem',
                          borderRadius: 4,
                          background: 'rgba(20, 20, 22, 0.72)',
                          color: '#FFFFFF',
                          fontSize: '0.7rem',
                          fontWeight: 600,
                          maxWidth: '58%',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                        title={linkedOrder.customerLabel}
                      >
                        {linkedOrder.customerLabel}
                      </span>
                    ) : (
                      <span />
                    )}

                    <span
                      className={`${styles.statusBadge} ${
                        isPublished
                          ? styles.statusPublished
                          : isCustomerSubmitted
                          ? styles.statusPublished
                          : isPending
                          ? styles.statusPending
                          : styles.statusDraft
                      }`}
                    >
                      {isPublished
                        ? tr('Aktif', 'Published')
                        : isCustomerSubmitted
                        ? tr('Sudah Diisi Customer', 'Customer Submitted')
                        : isWaitingCustomer
                        ? tr('Menunggu Customer Isi', 'Waiting for Customer')
                        : isPending
                        ? tr('Menunggu Bayar', 'Pending Payment')
                        : tr('Draf', 'Draft')}
                    </span>
                  </div>

                  <div className={styles.siteInfo}>
                    <h3 className={styles.siteName}>
                      {getDisplaySitePath(site.slug, { isPartner: Boolean(partner) })}
                    </h3>
                    <p className={styles.templateName}>
                      {template?.name[language] ?? site.templateId}
                      {subtitlePerson ? ` — ${subtitlePerson}` : ''}
                    </p>
                    <div className={styles.meta}>
                      <span>{new Date(site.createdAt).toLocaleDateString('id-ID')}</span>
                      <span>
                        {site.views ?? 0} {tr('kunjungan', 'views')}
                      </span>
                    </div>

                    <div className={styles.actionsGrid}>
                      {isPublished ? (
                        <a
                          href={`/s/${site.slug}`}
                          target="_blank"
                          rel="noreferrer"
                          className={styles.btnAction}
                        >
                          <ExternalLink size={14} strokeWidth={1.75} />
                          <span>{tr('Buka', 'Open')}</span>
                        </a>
                      ) : (
                        <Link href={`/preview/${site.id}`} className={styles.btnAction}>
                          <Eye size={14} strokeWidth={1.75} />
                          <span>{tr('Pratinjau', 'Preview')}</span>
                        </Link>
                      )}

                      <Link
                        href={`/customize/${site.templateId}?siteId=${site.id}`}
                        className={styles.btnAction}
                      >
                        <Pencil size={14} strokeWidth={1.75} />
                        <span>{tr('Edit', 'Edit')}</span>
                      </Link>

                      {isPublished ? (
                        <>
                          <button
                            type="button"
                            className={styles.btnAction}
                            onClick={() => setQrSite(site)}
                          >
                            <QrCode size={14} strokeWidth={1.75} />
                            <span>{tr('QR & Kartu', 'QR & Card')}</span>
                          </button>
                          <button
                            type="button"
                            className={styles.btnAction}
                            onClick={() => handleCopySlug(site)}
                          >
                            <Copy size={14} strokeWidth={1.75} />
                            <span>
                              {copiedId === site.id
                                ? tr('Tersalin', 'Copied')
                                : tr('Salin Link', 'Copy Link')}
                            </span>
                          </button>
                        </>
                      ) : (
                        <Link
                          href={`/payment/${site.id}`}
                          className={`${styles.btnAction} ${styles.btnPayAction}`}
                        >
                          {partner && partner.freeCredits > 0 ? (
                            <Gift size={14} strokeWidth={1.85} />
                          ) : (
                            <CreditCard size={14} strokeWidth={1.75} />
                          )}
                          <span>
                            {partner && partner.freeCredits > 0
                              ? tr('Aktifkan (Gratis)', 'Activate (Free)')
                              : tr('Bayar & Aktifkan', 'Pay & Publish')}
                          </span>
                        </Link>
                      )}

                      {!isPublished && linkedOrder && (
                        <button
                          type="button"
                          onClick={() => handleCopyOrderLink(linkedOrder)}
                          className={styles.btnAction}
                          style={{ gridColumn: '1 / -1' }}
                        >
                          <Link2 size={14} strokeWidth={1.8} />
                          <span>
                            {copiedOrderToken === linkedOrder.token
                              ? tr('Link Isi Customer Tersalin!', 'Customer Fill Link Copied!')
                              : tr('Salin Link Pengisian Customer', 'Copy Customer Fill Link')}
                          </span>
                        </button>
                      )}

                      {isWedding && (
                        <button
                          type="button"
                          className={`${styles.btnAction} ${styles.btnAttendance}`}
                          style={{ gridColumn: '1 / -1' }}
                          onClick={() => setAttendanceSite(site)}
                        >
                          <ClipboardList size={14} strokeWidth={1.8} />
                          <span>
                            {tr('Tabel Kehadiran & Link Tamu', 'Attendance Table & Guest Links')}
                            {typeof rsvpCount === 'number' ? ` (${rsvpCount})` : ''}
                          </span>
                        </button>
                      )}

                      <button
                        type="button"
                        className={`${styles.btnAction} ${styles.btnDelete}`}
                        style={{ gridColumn: isPublished || isWedding ? '1 / -1' : undefined }}
                        onClick={() => setDeleteConfirm(site.id)}
                      >
                        <Trash2 size={14} strokeWidth={1.75} />
                        <span>{tr('Hapus Situs', 'Delete')}</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {deleteConfirm && (
        <div className={styles.modalOverlay} onClick={() => setDeleteConfirm(null)}>
          <div className={styles.modalCard} onClick={(e) => e.stopPropagation()}>
            <h3 className={styles.modalTitle} style={{ marginBottom: '0.5rem' }}>
              {tr('Hapus halaman digital ini?', 'Delete this digital page?')}
            </h3>
            <p
              style={{
                color: 'var(--text-secondary)',
                fontSize: 'var(--text-body-sm)',
                marginBottom: '1.5rem',
              }}
            >
              {tr(
                'Tautan publik dan QR Code terkait tidak akan dapat diakses lagi setelah dihapus.',
                'The public link and QR code will stop working permanently after deletion.'
              )}
            </p>
            <div style={{ display: 'flex', gap: '0.65rem' }}>
              <button
                type="button"
                onClick={() => handleDelete(deleteConfirm)}
                className="btn-danger"
                style={{ flex: 1, fontSize: 'var(--text-caption)', padding: '0.65rem' }}
              >
                {tr('Ya, Hapus', 'Yes, Delete')}
              </button>
              <button
                type="button"
                onClick={() => setDeleteConfirm(null)}
                className="btn-secondary"
                style={{ flex: 1, fontSize: 'var(--text-caption)', padding: '0.65rem' }}
              >
                {tr('Batal', 'Cancel')}
              </button>
            </div>
          </div>
        </div>
      )}

      {qrSite && <QrModal site={qrSite} partner={partner} onClose={() => setQrSite(null)} tr={tr} />}
      {attendanceSite && (
        <AttendanceModal
          site={attendanceSite}
          onClose={() => setAttendanceSite(null)}
          onCountChange={handleCountChange}
          tr={tr}
        />
      )}

      {showCreateLinkModal && partner && (
        <div className={styles.modalOverlay} onClick={() => setShowCreateLinkModal(false)}>
          <div
            className={styles.modalCard}
            style={{ maxWidth: 470 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={styles.modalHeader}>
              <h3 className={styles.modalTitle}>
                {createdOrderResult
                  ? tr('Link Customer Siap Dikirim', 'Customer Link Ready')
                  : tr('Buat Link Isi Sendiri untuk Customer', 'Create Customer Self-Fill Link')}
              </h3>
              <button
                type="button"
                className={styles.modalClose}
                onClick={() => setShowCreateLinkModal(false)}
                aria-label="Close"
              >
                <X size={16} strokeWidth={1.75} />
              </button>
            </div>

            {partnerError && (
              <div
                style={{
                  padding: '0.7rem 0.9rem',
                  borderRadius: 8,
                  background: 'var(--error-soft)',
                  color: 'var(--error)',
                  fontSize: '0.8rem',
                  marginBottom: '0.9rem',
                }}
              >
                {partnerError}
              </div>
            )}

            {!createdOrderResult ? (
              <form onSubmit={handleCreateCustomerLink}>
                <p
                  style={{
                    fontSize: 'var(--text-body-sm)',
                    color: 'var(--text-secondary)',
                    lineHeight: 1.55,
                    marginBottom: '1rem',
                  }}
                >
                  {tr(
                    'Customer akan membuka halaman khusus berlabel nama toko Anda (tanpa harga & tanpa perlu daftar akun) untuk memilih template serta mengisi foto, musik, dan ucapan.',
                    'Your customer will open a price-free, no-login portal branded with your store name to choose a template and fill in photos, music, and wishes.'
                  )}
                </p>

                <label
                  style={{
                    display: 'block',
                    fontSize: '0.78rem',
                    fontWeight: 600,
                    color: 'var(--text-secondary)',
                    marginBottom: '0.35rem',
                  }}
                >
                  {tr('Nama Pembeli / Catatan Buket', 'Customer Name / Bouquet Note')}
                </label>
                <input
                  type="text"
                  required
                  value={customerLabelInput}
                  onChange={(e) => setCustomerLabelInput(e.target.value)}
                  placeholder={tr('Contoh: Kak Rina - Buket Mawar Pink', 'e.g. Rina - Pink Rose Bouquet')}
                  style={{
                    width: '100%',
                    padding: '0.7rem 0.85rem',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--border-strong)',
                    background: 'var(--bg-dark)',
                    color: 'var(--text-primary)',
                    fontSize: '0.88rem',
                    marginBottom: '1.15rem',
                  }}
                />

                <button
                  type="submit"
                  disabled={creatingLink}
                  className={`${styles.btnAction} ${styles.btnPayAction}`}
                  style={{ width: '100%', padding: '0.75rem' }}
                >
                  <Link2 size={15} strokeWidth={1.85} />
                  <span>
                    {creatingLink
                      ? tr('Membuat Link...', 'Generating Link...')
                      : tr('Buat Link Customer Sekarang', 'Generate Customer Link')}
                  </span>
                </button>
              </form>
            ) : (
              <div>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.45rem',
                    color: 'var(--success, #16a34a)',
                    fontSize: '0.82rem',
                    fontWeight: 600,
                    marginBottom: '0.65rem',
                  }}
                >
                  <CheckCircle2 size={16} strokeWidth={2} />
                  <span>
                    {tr(
                      `Link untuk "${createdOrderResult.customerLabel}" berhasil dibuat!`,
                      `Link for "${createdOrderResult.customerLabel}" created!`
                    )}
                  </span>
                </div>

                <div
                  style={{
                    padding: '0.75rem 0.85rem',
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--bg-dark)',
                    border: '1px solid var(--border)',
                    fontSize: '0.8rem',
                    wordBreak: 'break-all',
                    color: 'var(--text-primary)',
                    marginBottom: '1rem',
                  }}
                >
                  {getPartnerOrderUrl(createdOrderResult.token)}
                </div>

                <div className={styles.modalBtnStack}>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard
                        .writeText(buildCustomerWhatsAppShareText(createdOrderResult))
                        .then(() => {
                          setCopiedCreatedMode('wa');
                          setTimeout(() => setCopiedCreatedMode(null), 2200);
                        });
                    }}
                    className={`${styles.btnAction} ${styles.btnPayAction}`}
                    style={{ padding: '0.72rem' }}
                  >
                    <MessageCircle size={15} strokeWidth={1.85} />
                    <span>
                      {copiedCreatedMode === 'wa'
                        ? tr('Pesan WA Tersalin! Tinggal Paste ke Pembeli', 'WA Message Copied!')
                        : tr('Salin Pesan Siap Kirim ke WA Pembeli', 'Copy Ready-to-Send WhatsApp Message')}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard
                        .writeText(getPartnerOrderUrl(createdOrderResult.token))
                        .then(() => {
                          setCopiedCreatedMode('url');
                          setTimeout(() => setCopiedCreatedMode(null), 2200);
                        });
                    }}
                    className={styles.btnAction}
                    style={{ padding: '0.68rem' }}
                  >
                    <Copy size={15} strokeWidth={1.75} />
                    <span>
                      {copiedCreatedMode === 'url'
                        ? tr('Link Tersalin!', 'Link Copied!')
                        : tr('Salin Link Saja', 'Copy Link Only')}
                    </span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {showPartnerSettings && partner && (
        <div className={styles.modalOverlay} onClick={() => setShowPartnerSettings(false)}>
          <div
            className={styles.modalCard}
            style={{ maxWidth: 430 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={styles.modalHeader}>
              <h3 className={styles.modalTitle}>
                {tr('Pengaturan Profil Toko Mitra', 'Partner Store Settings')}
              </h3>
              <button
                type="button"
                className={styles.modalClose}
                onClick={() => setShowPartnerSettings(false)}
                aria-label="Close"
              >
                <X size={16} strokeWidth={1.75} />
              </button>
            </div>

            {partnerError && (
              <div
                style={{
                  padding: '0.7rem 0.9rem',
                  borderRadius: 8,
                  background: 'var(--error-soft)',
                  color: 'var(--error)',
                  fontSize: '0.8rem',
                  marginBottom: '0.9rem',
                }}
              >
                {partnerError}
              </div>
            )}

            <form onSubmit={handleSavePartnerSettings}>
              <label
                style={{
                  display: 'block',
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  color: 'var(--text-secondary)',
                  marginBottom: '0.32rem',
                }}
              >
                {tr('Nama Tampilan Toko', 'Store Display Name')}
              </label>
              <input
                type="text"
                required
                value={shopNameInput}
                onChange={(e) => setShopNameInput(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.68rem 0.85rem',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border-strong)',
                  background: 'var(--bg-dark)',
                  color: 'var(--text-primary)',
                  fontSize: '0.88rem',
                  marginBottom: '0.95rem',
                }}
              />

              <label
                style={{
                  display: 'block',
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  color: 'var(--text-secondary)',
                  marginBottom: '0.32rem',
                }}
              >
                {tr(
                  'Nomor WhatsApp Admin Toko (Tujuan Konfirmasi Customer)',
                  'Store Admin WhatsApp Number (for Customer Confirmation)'
                )}
              </label>
              <input
                type="text"
                value={shopWaInput}
                onChange={(e) => setShopWaInput(e.target.value)}
                placeholder="6281234567890"
                style={{
                  width: '100%',
                  padding: '0.68rem 0.85rem',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border-strong)',
                  background: 'var(--bg-dark)',
                  color: 'var(--text-primary)',
                  fontSize: '0.88rem',
                  marginBottom: '1.15rem',
                }}
              />

              <button
                type="submit"
                disabled={savingPartnerSettings}
                className={`${styles.btnAction} ${styles.btnPayAction}`}
                style={{ width: '100%', padding: '0.72rem' }}
              >
                <span>
                  {savingPartnerSettings
                    ? tr('Menyimpan...', 'Saving...')
                    : tr('Simpan Pengaturan Toko', 'Save Store Settings')}
                </span>
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
