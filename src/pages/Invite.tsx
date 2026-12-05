import { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { api } from '../lib/api';
import { useApp } from '../state/AppContext';
import { Spinner } from '../components/ui';
import { IconCheck, IconDownload, IconSparkles, IconStar, IconUser } from '../components/icons';
import { formatNumber } from '../lib/i18n';

type InviteInfo = { valid: boolean; code: string; inviterName: string; referrals: number; memberSince: number };

const PENDING_REF_KEY = 'ac_pending_ref';

export default function Invite() {
  const { code = '' } = useParams();
  const navigate = useNavigate();
  const { t, lang, user, claim, notify, meta } = useApp();
  const [info, setInfo] = useState<InviteInfo | null>(null);
  const [state, setState] = useState<'loading' | 'ok' | 'invalid' | 'joining'>('loading');

  useEffect(() => {
    let alive = true;
    api
      .invite(code)
      .then((payload) => {
        if (!alive) return;
        setInfo(payload);
        setState('ok');
      })
      .catch(() => alive && setState('invalid'));
    return () => {
      alive = false;
    };
  }, [code]);

  const join = async () => {
    setState('joining');
    if (user) {
      const ok = await claim(info?.code || code);
      navigate(ok ? '/' : '/explorer', { replace: true });
      return;
    }
    try {
      localStorage.setItem(PENDING_REF_KEY, info?.code || code);
      notify(lang === 'fr' ? 'Invitation enregistrée' : 'Invite saved', 'success');
    } catch {
      /* ignore */
    }
    navigate('/', { replace: true });
  };

  if (state === 'loading') return <Spinner label={t('common.loading')} />;

  if (state === 'invalid' || !info) {
    return (
      <div className="invite-page">
        <div className="invite-hero">
          <div className="invite-hero__glow" />
          <span className="brand__mark brand__mark--xl">A+</span>
          <h1>{t('invite.unknown')}</h1>
          <p>{t('app.tagline')}</p>
          <Link to="/" className="btn btn--primary">{t('invite.continue')}</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="invite-page">
      <div className="invite-hero">
        <div className="invite-hero__glow" />
        <span className="pill pill--accent">
          <IconSparkles width={13} height={13} /> {lang === 'fr' ? 'Invitation' : 'Invitation'}
        </span>
        <h1>{t('invite.title', { name: info.inviterName })}</h1>
        <p>{t('invite.text')}</p>

        <div className="invite-hero__card">
          <div className="invite-hero__avatar">
            <IconUser width={20} height={20} />
          </div>
          <div>
            <strong>{info.inviterName}</strong>
            <span>{t('invite.members', { n: info.referrals })}</span>
          </div>
          <code>{info.code}</code>
        </div>

        <div className="invite-hero__actions">
          <button type="button" className="btn btn--primary btn--lg" onClick={join} disabled={state === 'joining'}>
            {state === 'joining' ? t('common.loading') : t('invite.cta')} <IconCheck width={17} height={17} />
          </button>
          <Link to="/" className="btn btn--ghost btn--lg">{t('invite.continue')}</Link>
        </div>

        <ul className="invite-hero__features">
          <li><IconStar width={15} height={15} /> {lang === 'fr' ? 'Catalogue films & séries' : 'Movies & shows catalogue'}</li>
          <li><IconCheck width={15} height={15} /> {lang === 'fr' ? 'Où regarder légalement' : 'Where to watch legally'}</li>
          <li><IconDownload width={15} height={15} /> {lang === 'fr' ? 'Installable sans store' : 'Install without a store'}</li>
        </ul>

        <p className="fineprint invite-hero__social">
          {meta
            ? `${formatNumber(lang, meta.users)} ${lang === 'fr' ? 'membres dans la communauté' : 'members in the community'}`
            : ''}
        </p>
      </div>
    </div>
  );
}
