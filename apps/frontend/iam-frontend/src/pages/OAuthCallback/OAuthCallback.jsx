import { useEffect, useState } from 'react';

const CLIENT_ID = 'baf2ef0c-8f2d-4694-ae42-13fdcc93fa39';
const CLIENT_SECRET = 'Admin@123'; // demo only — production never in browser
const REDIRECT_URI = 'http://localhost:5173/';

function decodeJwtPayload(token) {
  try {
    const part = token.split('.')[1];
    const base64 = part.replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(
      atob(base64).split('').map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2)).join('')
    );
    return JSON.parse(json);
  } catch { return {}; }
}

export default function OAuthCallback() {
  const [status, setStatus] = useState('processing');
  const [error, setError] = useState('');
  const [user, setUser] = useState(null);

  useEffect(() => {
    let active = true;

    async function exchangeCode() {
      const params = new URLSearchParams(window.location.search);
      const code = params.get('code');
      const state = params.get('state');
      const errorParam = params.get('error');
      const errorDescription = params.get('error_description');

      if (errorParam) {
        if (active) { setError(errorDescription || errorParam); setStatus('error'); }
        return;
      }
      if (!code) {
        if (active) { setError('No authorization code returned by IAM.'); setStatus('error'); }
        return;
      }

      const expectedState = sessionStorage.getItem('erp_oauth_state');
      if (expectedState && state && expectedState !== state) {
        if (active) { setError('Invalid OAuth state.'); setStatus('error'); }
        return;
      }

      const verifier = sessionStorage.getItem('erp_pkce_verifier');
      if (!verifier) {
        if (active) { setError('Missing PKCE verifier. Start login again from ERP.'); setStatus('error'); }
        return;
      }

      try {
        const body = new URLSearchParams({
          grant_type: 'authorization_code',
          code,
          redirect_uri: REDIRECT_URI,
          code_verifier: verifier,
        });

        const basic = btoa(`${CLIENT_ID}:${CLIENT_SECRET}`);

        const tokenRes = await fetch('/oauth2/token', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            Authorization: `Basic ${basic}`,
          },
          body,
        });

        const tokenJson = await tokenRes.json().catch(() => ({}));
        if (!tokenRes.ok || tokenJson.error) {
          throw new Error(tokenJson.error_description || tokenJson.error || 'Token exchange failed');
        }

        const accessToken = tokenJson.access_token;
        const idToken = tokenJson.id_token;

        let profile = idToken ? decodeJwtPayload(idToken) : {};

        if (accessToken) {
          try {
            const infoRes = await fetch('/userinfo', {
              headers: { Authorization: `Bearer ${accessToken}` },
            });
            if (infoRes.ok) {
              const infoJson = await infoRes.json();
              profile = { ...profile, ...infoJson };
            }
          } catch {}
        }

        sessionStorage.removeItem('erp_pkce_verifier');
        sessionStorage.removeItem('erp_oauth_state');

        if (active) {
          setUser({
            userId: profile.sub || '—',
            email: profile.email || '—',
            name: profile.name || profile.preferred_username || 'ELVA User',
          });
          setStatus('success');
        }

        window.history.replaceState({}, document.title, '/erp-dashboard');
      } catch (err) {
        if (active) { setError(err.message || 'Login failed'); setStatus('error'); }
      }
    }

    exchangeCode();
    return () => { active = false; };
  }, []);

  if (status === 'processing') {
    return <div className="min-h-screen flex items-center justify-center bg-gray-50">Signing you into ERP...</div>;
  }

  if (status === 'error') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-6">
        <div className="bg-white rounded-xl shadow-md border border-gray-200 p-8 max-w-md w-full text-center">
          <h1 className="text-xl font-bold text-red-600 mb-2">Authorization denied</h1>
          <p className="text-sm text-gray-600 break-all">{error}</p>
          <a href="/erp-login" className="inline-block mt-6 bg-[#0F172A] text-white px-5 py-2 rounded-lg text-sm font-medium">
            Try again
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-6">
      <div className="bg-white rounded-xl shadow-md border border-gray-200 p-8 max-w-lg w-full">
        <h1 className="text-2xl font-bold text-[#0A192F]">ELVA ERP Dashboard</h1>
        <p className="text-sm text-gray-500 mt-1">You are logged in through ELVA IAM SSO.</p>

        <div className="mt-6 space-y-3 text-sm">
          <div className="rounded-lg bg-gray-50 border border-gray-200 p-4">
            <p className="text-xs text-gray-500 uppercase">User ID</p>
            <p className="font-semibold text-gray-800 break-all mt-1">{user?.userId}</p>
          </div>
          <div className="rounded-lg bg-gray-50 border border-gray-200 p-4">
            <p className="text-xs text-gray-500 uppercase">Email</p>
            <p className="font-semibold text-gray-800 break-all mt-1">{user?.email}</p>
          </div>
          <div className="rounded-lg bg-gray-50 border border-gray-200 p-4">
            <p className="text-xs text-gray-500 uppercase">Name</p>
            <p className="font-semibold text-gray-800 mt-1">{user?.name}</p>
          </div>
        </div>

        <div className="mt-6 flex gap-3">
          <a href="/erp-login" className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50">
            Sign out (demo)
          </a>
          <a href="/" className="px-4 py-2 bg-[#0F172A] text-white rounded-lg text-sm font-medium hover:bg-slate-800">
            Go to IAM
          </a>
        </div>
      </div>
    </div>
  );
}