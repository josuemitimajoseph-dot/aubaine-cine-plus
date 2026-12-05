import { Route, Routes, Link } from 'react-router-dom';
import Layout from './components/Layout';
import Home from './pages/Home';
import Explore from './pages/Explore';
import Channels from './pages/Channels';
import Downloads from './pages/Downloads';
import TitlePage from './pages/TitlePage';
import Library from './pages/Library';
import Profile from './pages/Profile';
import Invite from './pages/Invite';
import Admin from './pages/Admin';
import { EmptyState } from './components/ui';
import { IconCompass } from './components/icons';
import { useApp } from './state/AppContext';

function NotFound() {
  const { t } = useApp();
  return (
    <EmptyState
      icon={<IconCompass width={28} height={28} />}
      title="404"
      text={t('common.noResultsText')}
      action={<Link to="/" className="btn btn--primary">{t('nav.home')}</Link>}
    />
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/i/:code" element={<Invite />} />
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="explorer" element={<Explore />} />
        <Route path="direct" element={<Channels />} />
        <Route path="telechargements" element={<Downloads />} />
        <Route path="titre/:id" element={<TitlePage />} />
        <Route path="bibliotheque" element={<Library />} />
        <Route path="profil" element={<Profile />} />
        <Route path="admin" element={<Admin />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
