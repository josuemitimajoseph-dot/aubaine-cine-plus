import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useApp } from '../state/AppContext';
import { IconBookmark, IconClose, IconCompass, IconDownload, IconHome, IconInfo, IconSearch, IconTv, IconUser } from './icons';
import { initInstall, installAvailable, isIos, isStandalone, promptInstall, subscribeInstall } from '../lib/install';
import { initSpatialNavigation } from '../lib/tv';

const TABS = [
  { to: '/', labelKey: 'nav.home', icon: IconHome, end: true },
  { to: '/explorer', labelKey: 'nav.explore', icon: IconCompass },
  { to: '/direct', labelKey: 'nav.live', icon: IconTv },
  { to: '/telechargements', labelKey: 'nav.downloads', shortKey: 'nav.downloadsShort', icon: IconDownload },
  { to: '/bibliotheque', labelKey: 'nav.library', icon: IconBookmark },
  { to: '/profil', labelKey: 'nav.profile', icon: IconUser },
] as const;

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);
  return null;
}

function InstallBanner() {
  const { t } = useApp();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    initInstall();
    const dismissed = localStorage.getItem('ac_install_dismissed') === '1';
    if (!dismissed && !isStandalone()) {
      const timer = window.setTimeout(() => setVisible(true), 4500);
      const unsubscribe = subscribeInstall((available) => {
        if (available) setVisible(true);
      });
      return () => {
        window.clearTimeout(timer);
        unsubscribe();
      };
    }
    return undefined;
  }, []);

  if (!visible) return null;

  const close = () => {
    setVisible(false);
    try {
      localStorage.setItem('ac_install_dismissed', '1');
    } catch {
      /* ignore */
    }
  };

  const install = async () => {
    const result = await promptInstall();
    if (result !== 'dismissed') close();
  };

  return (
    <div className="install-banner" role="dialog" aria-label={t('common.installTitle')}>
      <div className="install-banner__icon">
        <IconDownload width={20} height={20} />
      </div>
      <div className="install-banner__text">
        <strong>{t('common.installTitle')}</strong>
        <p>{installAvailable() ? t('common.installText') : isIos() ? t('install.ios') : t('install.android')}</p>
      </div>
      {installAvailable() ? (
        <button type="button" className="btn btn--primary btn--sm" onClick={install}>
          {t('common.install')}
        </button>
      ) : null}
      <button type="button" className="icon-btn install-banner__close" onClick={close} aria-label={t('common.close')}>
        <IconClose width={16} height={16} />
      </button>
    </div>
  );
}

function Toasts() {
  const { toasts, dismiss } = useApp();
  return (
    <div className="toasts" role="status" aria-live="polite">
      {toasts.map((toast) => (
        <button key={toast.id} type="button" className={`toast toast--${toast.tone}`} onClick={() => dismiss(toast.id)}>
          {toast.message}
        </button>
      ))}
    </div>
  );
}

function TopBar() {
  const { t, user, meta } = useApp();
  const [offline, setOffline] = useState(!navigator.onLine);

  useEffect(() => {
    const on = () => setOffline(false);
    const off = () => setOffline(true);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);

  return (
    <header className="topbar">
      <div className="topbar__inner">
        <Link to="/" className="brand" aria-label="Aubaine Ciné+">
          <span className="brand__mark">A+</span>
          <span className="brand__word">Aubaine&nbsp;<span>Ciné+</span></span>
        </Link>

        <nav className="topbar__nav" aria-label="Navigation principale">
          {TABS.map((tab) => (
            <NavLink key={tab.to} to={tab.to} end={'end' in tab ? tab.end : false} className="topbar__link">
              {t(tab.labelKey)}
            </NavLink>
          ))}
        </nav>

        <div className="topbar__actions">
          {offline ? <span className="pill pill--warn">{t('common.offline')}</span> : null}
          {user ? <span className="pill">{user.name}</span> : null}
          <Link to="/explorer" className="icon-btn" aria-label={t('common.search')}>
            <IconSearch width={19} height={19} />
          </Link>
        </div>
      </div>
      {meta?.source === 'demo' ? (
        <p className="topbar__notice">
          <IconInfo width={13} height={13} /> {t('title.demoNotice')}
        </p>
      ) : null}
    </header>
  );
}

function BottomNav() {
  const { t } = useApp();
  return (
    <nav className="bottomnav" aria-label="Navigation mobile">
      {TABS.map((tab) => {
        const Icon = tab.icon;
        return (
          <NavLink key={tab.to} to={tab.to} end={'end' in tab ? tab.end : false} className="bottomnav__link">
            <Icon width={20} height={20} />
            <span>{t('shortKey' in tab ? tab.shortKey : tab.labelKey)}</span>
          </NavLink>
        );
      })}
    </nav>
  );
}

export default function Layout() {
  const { t, tvMode } = useApp();

  useEffect(() => initSpatialNavigation(), []);

  return (
    <div className="shell">
      <ScrollToTop />
      <TopBar />
      <main className="main">
        <Outlet />
      </main>
      <footer className="footer">
        <p>
          <strong>Aubaine Ciné+</strong> {t('app.tagline')}
        </p>
        <p className="fineprint">{t('disclaimer')}</p>
        {tvMode ? <p className="fineprint">{t('tv.hint')}</p> : null}
        <p className="fineprint">
          Contact : <a href="mailto:josuemitimajoseph@gmail.com">josuemitimajoseph@gmail.com</a> ·{' '}
          <a href="tel:+243851306600">0851306600</a> · <a href="tel:+243899858093">0899858093</a> ·{' '}
          <a href="https://wa.me/243851306600" target="_blank" rel="noopener noreferrer">WhatsApp 0851306600</a> ·{' '}
          <a href="https://wa.me/243899858093" target="_blank" rel="noopener noreferrer">WhatsApp 0899858093</a>
        </p>
        <p className="fineprint">
          <Link to="/admin">Admin</Link> · v1.0.0
        </p>
      </footer>
      <BottomNav />
      <InstallBanner />
      <Toasts />
    </div>
  );
}
