import React, { useEffect, useState } from 'react';
import { getAdminSession, loadStore } from './data/store';
import PublicWebsite from './components/PublicWebsite';
import AdminLogin from './components/AdminLogin';
import AdminDashboard from './components/AdminDashboard';

export default function App() {
  const [data, setData] = useState(() => loadStore());
  const [view, setView] = useState(() => (window.location.hash === '#/admin' ? 'admin' : 'public'));
  const [authed, setAuthed] = useState(() => Boolean(getAdminSession()));

  useEffect(() => {
    const sync = () => setData(loadStore());
    window.addEventListener('storage', sync);
    window.addEventListener('compylo-store-updated', sync);
    const onHash = () => setView(window.location.hash === '#/admin' ? 'admin' : 'public');
    window.addEventListener('hashchange', onHash);
    return () => {
      window.removeEventListener('storage', sync);
      window.removeEventListener('compylo-store-updated', sync);
      window.removeEventListener('hashchange', onHash);
    };
  }, []);

  function openAdmin() {
    window.location.hash = '#/admin';
    setView('admin');
  }

  function backToSite() {
    window.location.hash = '';
    setView('public');
  }

  function handleLogout() {
    fetch('/api/admin/logout', { method: 'POST', credentials: 'include' }).catch(() => {});
    setAuthed(false);
  }

  if (view === 'admin') {
    if (!authed) {
      return (
        <AdminLogin
          data={data}
          onSuccess={() => setAuthed(true)}
          onBack={backToSite}
        />
      );
    }
    return (
      <AdminDashboard
        data={data}
        setData={setData}
        onLogout={handleLogout}
        onBackToSite={backToSite}
      />
    );
  }

  return <PublicWebsite data={data} setData={setData} onOpenAdmin={openAdmin} />;
}
