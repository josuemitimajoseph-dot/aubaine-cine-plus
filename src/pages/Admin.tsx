import { useState } from 'react';
import { api } from '../lib/api';
import type { Meta } from '../lib/types';
import { useApp } from '../state/AppContext';
import { IconTrophy } from '../components/icons';

interface Stats {
  users: number;
  referrals: number;
  eventsToday: number;
  totals: Array<{ type: string; count: number }>;
  recent: Array<{ type: string; meta: Record<string, unknown>; createdAt: number }>;
  meta: Meta;
  leaders: Array<{ name: string; code: string; referrals: number }>;
}

export default function Admin() {
  const { t, lang } = useApp();
  const [token, setToken] = useState(() => sessionStorage.getItem('ac_admin') || '');
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const connect = async () => {
    setLoading(true);
    setError('');
    try {
      const payload = (await api.adminStats(token)) as Stats;
      setStats(payload);
      sessionStorage.setItem('ac_admin', token);
    } catch (err) {
      const status = (err as { status?: number }).status;
      setError(status === 401 ? t('admin.denied') : (err as Error).message);
      setStats(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page page--admin">
      <header className="page-head">
        <div>
          <p className="eyebrow">
            <IconTrophy width={14} height={14} /> Aubaine Ciné+
          </p>
          <h1>{t('admin.title')}</h1>
          <p className="muted">
            {lang === 'fr' ? 'Jeton défini via ADMIN_TOKEN (défaut : change-me).' : 'Token set via ADMIN_TOKEN (default: change-me).'}
          </p>
        </div>
      </header>

      <div className="searchbar">
        <input
          type="password"
          value={token}
          onChange={(event) => setToken(event.target.value)}
          placeholder={t('admin.token')}
          aria-label={t('admin.token')}
        />
        <button type="button" className="btn btn--primary btn--sm" onClick={connect} disabled={loading || !token}>
          {loading ? t('common.loading') : t('admin.connect')}
        </button>
      </div>

      {error ? <p className="error-text">{error}</p> : null}

      {stats ? (
        <>
          <section className="stat-grid">
            <div className="stat"><strong>{stats.users}</strong><span>{t('admin.users')}</span></div>
            <div className="stat"><strong>{stats.eventsToday}</strong><span>{t('admin.eventsToday')}</span></div>
            <div className="stat"><strong>{stats.referrals}</strong><span>{t('admin.referrals')}</span></div>
            <div className="stat"><strong>{stats.meta.saves}</strong><span>{t('admin.saves')}</span></div>
          </section>

          <section className="panel">
            <h2>{t('admin.eventTypes')}</h2>
            {stats.totals.length ? (
              <ul className="bars">
                {stats.totals.map((row) => {
                  const max = stats.totals[0]?.count || 1;
                  return (
                    <li key={row.type}>
                      <span className="bars__label">{row.type}</span>
                      <span className="bars__track"><span style={{ width: `${Math.round((row.count / max) * 100)}%` }} /></span>
                      <strong>{row.count}</strong>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="muted">—</p>
            )}
          </section>

          <section className="panel">
            <h2>{t('profile.leaderboard')}</h2>
            <ol className="leaderboard">
              {stats.leaders.map((leader, index) => (
                <li key={leader.code}>
                  <span className="leaderboard__rank">{index + 1}</span>
                  <span className="leaderboard__name">{leader.name} <em>({leader.code})</em></span>
                  <strong>{leader.referrals}</strong>
                </li>
              ))}
            </ol>
          </section>

          <section className="panel">
            <h2>{t('admin.recent')}</h2>
            <ul className="ref-list">
              {stats.recent.map((event, index) => (
                <li key={`${event.type}-${index}`}>
                  <span>{event.type}</span>
                  <em>{new Date(event.createdAt).toLocaleString(lang === 'fr' ? 'fr-FR' : 'en-GB')}</em>
                </li>
              ))}
            </ul>
          </section>
        </>
      ) : null}
    </div>
  );
}
