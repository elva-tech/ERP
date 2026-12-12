import { useState, useEffect, useRef } from 'react';
import Layout from './components/Layout';
import Login from './pages/Login/Login';
import CreateInvite from './pages/CreateInvite/CreateInvite';
import Authentication from './pages/Authentication/Authentication';
import Sessions from './pages/Sessions/Sessions';
import Audit from './pages/Audit/Audit';
import Dashboard from './pages/Dashboard/Dashboard';
import IdentityDirectory from './pages/IdentityDirectory/IdentityDirectory';
import IdentityDetails from './pages/IdentityDetails/IdentityDetails';
import { logoutAdmin, secureRequest } from './services/adminAuthApi';
export default function App() {
  const [authenticated, setAuthenticated] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [selectedIdentity, setSelectedIdentity] = useState(null);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState('');
  const logoutLock = useRef(false);
  useEffect(() => {
    const controller = new AbortController();
    const checkSession = async () => {
      try {
        const response = await secureRequest('/admin/security/password-policy', {
          signal: controller.signal,
        });
        const result = await response.json().catch(() => null);
        if (!controller.signal.aborted) {
          setAuthenticated(response.ok && result?.success === true);
        }
      } catch {
        if (!controller.signal.aborted) {
          setAuthenticated(false);
        }
      } finally {
        if (!controller.signal.aborted) {
          setCheckingSession(false);
        }
      }
    };
    checkSession();
    return () => controller.abort();
  }, []);
  useEffect(() => {
    const handleSessionExpired = () => {
      setAuthenticated(false);
      setSelectedIdentity(null);
      setActiveTab('dashboard');
    };
    window.addEventListener('iam-session-expired', handleSessionExpired);
    return () => window.removeEventListener('iam-session-expired', handleSessionExpired);
  }, []);
  const handleLogin = () => {
    setAuthenticated(true);
    setActiveTab('dashboard');
    setLogoutError('');
  };
  const handleLogout = async () => {
    if (logoutLock.current) return;
    logoutLock.current = true;
    setLoggingOut(true);
    setLogoutError('');
    try {
      await logoutAdmin();
      setAuthenticated(false);
      setSelectedIdentity(null);
      setActiveTab('dashboard');
    } catch (err) {
      setLogoutError(err.message || 'Unable to log out.');
    } finally {
      logoutLock.current = false;
      setLoggingOut(false);
    }
  };
  if (checkingSession) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F1F5F9] text-gray-600">
        Checking session...
      </div>
    );
  }
  if (!authenticated) {
    return <Login onLogin={handleLogin} />;
  }
  return (
    <Layout activeTab={activeTab} setActiveTab={setActiveTab} onLogout={handleLogout} loggingOut={loggingOut}>
      {logoutError && <p role="alert" className="mb-4 text-sm text-red-600">{logoutError}</p>}
      {activeTab === 'create' && <CreateInvite setActiveTab={setActiveTab} />}
      {activeTab === 'auth' && <Authentication />}
      {activeTab === 'sessions' && <Sessions />}
      {activeTab === 'audit' && <Audit />}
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