import { useState, useEffect } from 'react';
import Layout from './components/Layout';
import CreateInvite from './pages/CreateInvite/CreateInvite';
import Authentication from './pages/Authentication/Authentication';
import Sessions from './pages/Sessions/Sessions';
import Audit from './pages/Audit/Audit';
import Dashboard from './pages/Dashboard/Dashboard';
import IdentityDirectory from './pages/IdentityDirectory/IdentityDirectory';
import IdentityDetails from './pages/IdentityDetails/IdentityDetails';
import Applications from './pages/Applications/Applications';
import AcceptInvitation from './pages/AcceptInvitation/AcceptInvitation';
import UserLogin from './pages/UserLogin/UserLogin';
import Login from './pages/Login/Login';
import { onSessionExpired, secureRequest } from './services/adminAuthApi';
import OAuthCallback from './pages/OAuthCallback/OAuthCallback';
import ErpLogin from './pages/ErpLogin/ErpLogin';

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [selectedIdentity, setSelectedIdentity] = useState(null);
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(false);
  const [checkingAdmin, setCheckingAdmin] = useState(true);

  const pathname = window.location.pathname;
  const searchParams = new URLSearchParams(window.location.search);

  const isPublicRoute =
    pathname === '/login' ||
    pathname === '/user-login' ||
    pathname === '/erp-login' ||
    pathname === '/oauth-callback' ||
    pathname === '/callback' ||
    pathname.startsWith('/accept-invitation');

  const isOAuthCallback =
    pathname === '/oauth-callback' ||
    pathname === '/callback' ||
    searchParams.has('code') ||
    searchParams.has('error');

  useEffect(() => {
    const unsubscribe = onSessionExpired(() => {
      setSelectedIdentity(null);
      setIsAdminAuthenticated(false);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (isPublicRoute || isOAuthCallback) {
      setCheckingAdmin(false);
      return;
    }

    let active = true;
    async function checkAdmin() {
      try {
        const res = await secureRequest('/admin/auth/me', { method: 'GET' });
        const json = await res.text();
        let ok = false;
        try {
          ok = res.ok && JSON.parse(json)?.success;
        } catch {}
        if (active) setIsAdminAuthenticated(!!ok);
      } catch {
        if (active) setIsAdminAuthenticated(false);
      } finally {
        if (active) setCheckingAdmin(false);
      }
    }

    checkAdmin();
    return () => {
      active = false;
    };
  }, [isPublicRoute, isOAuthCallback]);

  const handleLoginSuccess = () => {
    setIsAdminAuthenticated(true);
    setActiveTab('dashboard');
  };

  // 0) ERP demo login page
  if (pathname === '/erp-login') {
    return <ErpLogin />;
  }

  // 1) OAuth callback (supports /oauth-callback, /callback, or /?code=...)
  if (isOAuthCallback) {
    return <OAuthCallback />;
  }

  // 2) Invitee email link: /accept-invitation?token=...
  if (pathname === '/accept-invitation' || pathname.startsWith('/accept-invitation/')) {
    return <AcceptInvitation />;
  }

  // 3) App User SSO login (from /oauth2/authorize redirect)
  if (pathname === '/login' || pathname === '/user-login') {
    return <UserLogin />;
  }

  // 4) Central Admin gate
  if (checkingAdmin) {
    return <div className="p-10 text-center text-gray-500">Checking session...</div>;
  }

  if (!isAdminAuthenticated) {
    return <Login onLogin={handleLoginSuccess} />;
  }

  return (
    <Layout activeTab={activeTab} setActiveTab={setActiveTab}>
      {activeTab === 'create' && <CreateInvite setActiveTab={setActiveTab} />}
      {activeTab === 'auth' && <Authentication />}
      {activeTab === 'sessions' && <Sessions />}
      {activeTab === 'audit' && <Audit />}
      {activeTab === 'applications' && <Applications />}
      {activeTab === 'dashboard' && <Dashboard setActiveTab={setActiveTab} />}
      {activeTab === 'directory' && (
        <IdentityDirectory
          setActiveTab={setActiveTab}
          setSelectedIdentity={setSelectedIdentity}
        />
      )}
      {activeTab === 'details' && (
        <IdentityDetails
          identity={selectedIdentity}
          setActiveTab={setActiveTab}
        />
      )}
    </Layout>
  );
}