'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Globe, LogOut, Menu, Moon, Sun, User as UserIcon, X } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { t } from '@/lib/i18n';
import BrandLogo from '@/components/BrandLogo';
import styles from './Navbar.module.css';

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const pathname = usePathname();
  const { user, partner, language, setLanguage, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 16);
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const toggleLanguage = () => setLanguage(language === 'id' ? 'en' : 'id');
  const closeDrawer = () => setDrawerOpen(false);
  const tr = (id: string, en: string) => (language === 'id' ? id : en);

  return (
    <header className={`${styles.header} ${scrolled ? styles.scrolled : ''}`}>
      <div className={styles.container}>
        <div className={styles.logoContainer}>
          <Link href="/" className={styles.logo} onClick={closeDrawer} aria-label="Invigift">
            <BrandLogo height={32} />
          </Link>
        </div>

        <nav className={styles.desktopNav} aria-label="Main navigation">
          <ul className={styles.navLinks}>
            <li>
              <Link href="/" className={`${styles.navLink} ${pathname === '/' ? styles.active : ''}`}>
                {t('nav.home', language)}
              </Link>
            </li>
            <li>
              <Link href="/catalog" className={`${styles.navLink} ${pathname === '/catalog' ? styles.active : ''}`}>
                {t('nav.catalog', language)}
              </Link>
            </li>
            <li>
              <Link href="/#pricing" className={styles.navLink}>
                {tr('Harga', 'Pricing')}
              </Link>
            </li>
            <li>
              <Link href="/#faq" className={styles.navLink}>
                FAQ
              </Link>
            </li>
            {user && (
              <>
                <li>
                  <Link href="/dashboard" className={`${styles.navLink} ${pathname === '/dashboard' ? styles.active : ''}`}>
                    {t('nav.dashboard', language)}
                  </Link>
                </li>
                <li>
                  <Link href="/profile" className={`${styles.navLink} ${pathname === '/profile' ? styles.active : ''}`}>
                    {tr('Akun', 'Account')}
                  </Link>
                </li>
              </>
            )}
          </ul>
        </nav>

        <div className={styles.actions}>
          <button
            type="button"
            onClick={toggleTheme}
            className={styles.iconBtn}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {theme === 'dark' ? <Sun size={16} strokeWidth={1.75} /> : <Moon size={16} strokeWidth={1.75} />}
          </button>

          <button
            type="button"
            onClick={toggleLanguage}
            className={styles.langToggle}
            aria-label="Toggle language"
          >
            <Globe size={15} strokeWidth={1.75} />
            <span>{language === 'id' ? 'ID' : 'EN'}</span>
          </button>

          <div className={styles.authContainerDesktop}>
            {user ? (
              <div className={styles.userMenu}>
                {partner && (
                  <Link
                    href="/dashboard"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      padding: '0.26rem 0.62rem',
                      borderRadius: 999,
                      background: 'var(--primary-soft)',
                      color: 'var(--primary)',
                      fontSize: '0.7rem',
                      fontWeight: 700,
                      letterSpacing: '0.03em',
                      whiteSpace: 'nowrap',
                    }}
                    title={`Akun Mitra Resmi: ${partner.shopName}`}
                  >
                    MITRA · {partner.shopName}
                  </Link>
                )}
                <Link href="/profile" className={styles.userPill}>
                  <span className={styles.avatar}>
                    <UserIcon size={14} strokeWidth={1.75} />
                  </span>
                  <span className={styles.userName}>{user.name}</span>
                </Link>
                <button
                  type="button"
                  onClick={logout}
                  className={styles.logoutBtn}
                  aria-label={t('nav.logout', language)}
                  title={t('nav.logout', language)}
                >
                  <LogOut size={16} strokeWidth={1.75} />
                </button>
              </div>
            ) : (
              <div className={styles.authButtons}>
                <Link href="/auth/login" className={styles.loginBtn}>
                  {t('nav.login', language)}
                </Link>
                <Link href="/auth/register" className={styles.registerBtn}>
                  {t('nav.register', language)}
                </Link>
              </div>
            )}
          </div>

          <button
            type="button"
            className={styles.mobileMenuBtn}
            onClick={() => setDrawerOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            aria-expanded={drawerOpen}
          >
            {drawerOpen ? <X size={21} strokeWidth={1.75} /> : <Menu size={21} strokeWidth={1.75} />}
          </button>
        </div>
      </div>

      {drawerOpen && (
        <div className={styles.drawerBackdrop} onClick={closeDrawer} aria-hidden="true" />
      )}

      <div className={`${styles.mobileDrawer} ${drawerOpen ? styles.drawerOpen : ''}`}>
        <nav className={styles.mobileNav} aria-label="Mobile navigation">
          <ul className={styles.mobileNavLinks}>
            <li>
              <Link href="/" className={`${styles.mobileNavLink} ${pathname === '/' ? styles.active : ''}`} onClick={closeDrawer}>
                {t('nav.home', language)}
              </Link>
            </li>
            <li>
              <Link href="/catalog" className={`${styles.mobileNavLink} ${pathname === '/catalog' ? styles.active : ''}`} onClick={closeDrawer}>
                {t('nav.catalog', language)}
              </Link>
            </li>
            <li>
              <Link href="/#pricing" className={styles.mobileNavLink} onClick={closeDrawer}>
                {tr('Daftar Harga', 'Pricing')}
              </Link>
            </li>
            <li>
              <Link href="/#faq" className={styles.mobileNavLink} onClick={closeDrawer}>
                FAQ
              </Link>
            </li>
            {user && (
              <>
                <li>
                  <Link href="/dashboard" className={`${styles.mobileNavLink} ${pathname === '/dashboard' ? styles.active : ''}`} onClick={closeDrawer}>
                    {t('nav.dashboard', language)}
                  </Link>
                </li>
                <li>
                  <Link href="/profile" className={`${styles.mobileNavLink} ${pathname === '/profile' ? styles.active : ''}`} onClick={closeDrawer}>
                    {tr('Akun & Tagihan', 'Account & Billing')}
                  </Link>
                </li>
              </>
            )}
          </ul>
        </nav>

        <div className={styles.mobileThemeToggle}>
          <span className={styles.mobileThemeLabel}>
            {theme === 'light'
              ? tr('Mode Terang', 'Light Mode')
              : tr('Mode Gelap', 'Dark Mode')}
          </span>
          <button
            type="button"
            onClick={toggleTheme}
            className={styles.iconBtn}
            aria-label="Toggle theme"
          >
            {theme === 'dark' ? <Sun size={16} strokeWidth={1.75} /> : <Moon size={16} strokeWidth={1.75} />}
          </button>
        </div>

        <div className={styles.mobileAuthContainer}>
          {user ? (
            <button
              type="button"
              onClick={() => { logout(); closeDrawer(); }}
              className={styles.mobileLogoutBtn}
            >
              <LogOut size={17} strokeWidth={1.75} />
              <span>{t('nav.logout', language)}</span>
            </button>
          ) : (
            <div className={styles.mobileAuthButtons}>
              <Link href="/auth/login" className={styles.mobileLoginBtn} onClick={closeDrawer}>
                {t('nav.login', language)}
              </Link>
              <Link href="/auth/register" className={styles.mobileRegisterBtn} onClick={closeDrawer}>
                {t('nav.register', language)}
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
