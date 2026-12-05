import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, exportUrl, getToken } from '../lib/api';
import { useApp } from '../state/AppContext';
import { IconCheck, IconCopy, IconDownload, IconGlobe, IconMoon, IconShare, IconSparkles, IconSun, IconTrash, IconTrophy, IconTv } from '../components/icons';
import { formatDate, formatNumber } from '../lib/i18n';
import { EmptyState, Spinner } from '../components/ui';

export default function Profile() {
  const { t, lang, user, referrals, setLang, setTheme, theme, tvMode, setTvMode, rename, notify, reset, refresh, ready } = useApp();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user?.name || '');
  const [leaders, setLeaders] = useState<Array<{ name: string; code: string; referrals: number }>>([]);

  useEffect(() => {
    setName(user?.name || '');
  }, [user?.name]);

  useEffect(() => {
    api.leaderboard().then((payload) => setLeaders(payload.leaders)).catch(() => undefined);
  }, [user?.referrals]);

  if (!ready) return <Spinner label={t('common.loading')} />;
  if (!user) {
    return (
      <EmptyState
        icon={<IconSparkles width={26} height={26} />}
        title={t('common.error')}
        text={t('common.retry')}
        action={
          <button type="button" className="btn btn--primary" onClick={() => refresh()}>
            {t('common.retry')}
          </button>
        }
      />
    );
  }

  const inviteUrl = `${window.location.origin}/i/${user.code}`;
  const initials = user.name.split(' ').map((part) => part.slice(0, 1)).join('').slice(0, 2).toUpperCase();

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      notify(t('common.copied'), 'success');
      api.event('code_copy', { code: user.code });
    } catch {
      notify(t('common.error'), 'error');
    }
  };

  const share = async () => {
    const text = t('profile.shareText', { code: user.code });
    try {
      if (navigator.share) await navigator.share({ title: 'Aubaine Ciné+', text, url: inviteUrl });
      else await copy(`${text} ${inviteUrl}`);
      api.event('invite_share', { code: user.code });
    } catch {
      /* annulé */
    }
  };

  const saveName = async () => {
    const trimmed = name.trim();
    if (!trimmed || trimmed === user.name) {
      setEditing(false);
      return;
    }
    try {
      await rename(trimmed);
      setEditing(false);
      notify(t('profile.save'), 'success');
    } catch (error) {
      notify((error as Error).message, 'error');
    }
  };

  const download = async (format: 'json' | 'csv') => {
    try {
      const response = await fetch(exportUrl(format), { headers: { authorization: `Bearer ${getToken()}` } });
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `aubaine-${user.code}.${format}`;
      anchor.click();
      URL.revokeObjectURL(url);
      notify(t('common.copied'), 'success');
    } catch {
      notify(t('common.error'), 'error');
    }
  };

  return (
    <div className="page page--profile">
      <header className="profile-head">
        <div className="avatar" aria-hidden="true">{initials || 'A+'}</div>
        <div className="profile-head__id">
          <p className="eyebrow">{t('profile.guest')}</p>
          {editing ? (
            <form
              className="inline-form"
              onSubmit={(event) => {
                event.preventDefault();
                saveName();
              }}
            >
              <input value={name} maxLength={32} onChange={(event) => setName(event.target.value)} aria-label={t('profile.editName')} autoFocus />
              <button type="submit" className="btn btn--primary btn--sm">
                <IconCheck width={15} height={15} /> {t('profile.save')}
              </button>
            </form>
          ) : (
            <h1>
              {user.name}
              <button type="button" className="link-btn" onClick={() => setEditing(true)}>
                {t('profile.editName')}
              </button>
            </h1>
          )}
          <p className="muted">{lang === 'fr' ? 'Membre depuis le' : 'Member since'} {formatDate(lang, user.createdAt)}</p>
        </div>
      </header>

      <section className="invite-card">
        <div className="invite-card__top">
          <div>
            <p className="eyebrow">{t('profile.yourCode')}</p>
            <p className="invite-card__code">{user.code}</p>
          </div>
          <div className="invite-card__count">
            <strong>{user.referrals}</strong>
            <span>{t('profile.referrals')}</span>
          </div>
        </div>
        <p className="fineprint invite-card__url">{inviteUrl}</p>
        <div className="invite-card__actions">
          <button type="button" className="btn btn--primary" onClick={share}>
            <IconShare width={16} height={16} /> {t('common.share')}
          </button>
          <button type="button" className="btn btn--ghost" onClick={() => copy(user.code)}>
            <IconCopy width={16} height={16} /> {t('common.copy')}
          </button>
        </div>
      </section>

      <section className="stat-grid">
        <Stat label={t('library.watchlist')} value={user.stats.watchlist} />
        <Stat label={t('library.watching')} value={user.stats.watching} />
        <Stat label={t('library.done')} value={user.stats.done} />
        <Stat label={t('profile.minutes')} value={formatNumber(lang, user.stats.minutes)} />
      </section>

      <section className="panel">
        <h2><IconDownload width={18} height={18} /> {t('downloads.title')}</h2>
        <p className="muted">{t('downloads.subtitle')}</p>
        <div className="inline-actions">
          <Link to="/telechargements" className="btn btn--primary btn--sm">{t('downloads.title')}</Link>
          <Link to="/direct" className="btn btn--ghost btn--sm">{t('live.title')}</Link>
        </div>
        <p className="fineprint noads-line">
          <IconCheck width={13} height={13} /> {t('profile.noAds')} — {t('profile.noAdsHint')}
        </p>
      </section>

      <section className="panel">
        <h2><IconTrophy width={18} height={18} /> {t('profile.badges')}</h2>
        {user.badges.length ? (
          <ul className="badges">
            {user.badges.map((badge) => (
              <li key={badge.id} className="badge">
                <IconSparkles width={14} height={14} /> {badge.label}
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">{t('profile.noBadges')}</p>
        )}
      </section>

      <section className="panel">
        <h2>{t('profile.referrals')}</h2>
        {referrals.length ? (
          <ul className="ref-list">
            {referrals.map((entry) => (
              <li key={entry.code}>
                <span>{entry.name}</span>
                <em>{formatDate(lang, entry.created_at)}</em>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">{t('profile.none')}</p>
        )}
      </section>

      {leaders.length ? (
        <section className="panel">
          <h2><IconTrophy width={18} height={18} /> {t('profile.leaderboard')}</h2>
          <ol className="leaderboard">
            {leaders.map((leader, index) => (
              <li key={leader.code} className={leader.code === user.code ? 'is-me' : ''}>
                <span className="leaderboard__rank">{index + 1}</span>
                <span className="leaderboard__name">
                  {leader.name}
                  {leader.code === user.code ? <em> ({t('profile.you')})</em> : null}
                </span>
                <strong>{leader.referrals}</strong>
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      <section className="panel settings">
        <h2>{t('profile.stats')}</h2>
        <div className="setting-row">
          <span><IconTv width={17} height={17} /> {t('profile.tv')}</span>
          <div className="segmented segmented--sm">
            <button type="button" className={tvMode ? 'is-active' : ''} onClick={() => setTvMode(true)}>{t('profile.tvOn')}</button>
            <button type="button" className={!tvMode ? 'is-active' : ''} onClick={() => setTvMode(false)}>{t('profile.tvOff')}</button>
          </div>
        </div>
        <p className="fineprint">{t('profile.tvHint')}</p>
        <div className="setting-row">
          <span><IconGlobe width={17} height={17} /> {t('profile.language')}</span>
          <div className="segmented segmented--sm">
            <button type="button" className={lang === 'fr' ? 'is-active' : ''} onClick={() => setLang('fr')}>Français</button>
            <button type="button" className={lang === 'en' ? 'is-active' : ''} onClick={() => setLang('en')}>English</button>
          </div>
        </div>
        <div className="setting-row">
          <span>{theme === 'dark' ? <IconMoon width={17} height={17} /> : <IconSun width={17} height={17} />} {t('profile.theme')}</span>
          <div className="segmented segmented--sm">
            <button type="button" className={theme === 'dark' ? 'is-active' : ''} onClick={() => setTheme('dark')}>{t('profile.dark')}</button>
            <button type="button" className={theme === 'light' ? 'is-active' : ''} onClick={() => setTheme('light')}>{t('profile.light')}</button>
          </div>
        </div>
        <div className="setting-row">
          <span><IconDownload width={17} height={17} /> {t('profile.export')}</span>
          <div className="inline-actions">
            <button type="button" className="mini-btn" onClick={() => download('json')}>JSON</button>
            <button type="button" className="mini-btn" onClick={() => download('csv')}>{t('profile.exportCsv')}</button>
          </div>
        </div>
        <div className="setting-row">
          <span><IconTrash width={17} height={17} /> {t('profile.reset')}</span>
          <button
            type="button"
            className="mini-btn mini-btn--danger"
            onClick={() => {
              if (window.confirm(t('profile.resetConfirm'))) reset();
            }}
          >
            {t('profile.reset')}
          </button>
        </div>
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="stat">
      <strong>{value}</strong>
      <span>{label}</span>
    </div>
  );
}
