import { useEffect } from 'react';

const BACKEND = import.meta.env.VITE_BACKEND_URL;
const IAM_AUTHORIZE_URL = `${BACKEND}/oauth2/authorize`;
const CLIENT_ID = import.meta.env.VITE_IAM_CLIENT_ID;
const REDIRECT_URI = `${import.meta.env.VITE_FRONTEND_URL}/`;
const SCOPE = import.meta.env.VITE_IAM_SCOPE || 'openid profile email';

function base64Url(bytes) {
  let binary = '';
  bytes.forEach((b) => { binary += String.fromCharCode(b); });
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function generatePkce() {
  const random = new Uint8Array(32);
  window.crypto.getRandomValues(random);
  const verifier = base64Url(random);
  const digest = await window.crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(verifier)
  );
  const challenge = base64Url(new Uint8Array(digest));
  return { verifier, challenge };
}

export default function ErpLogin() {
  useEffect(() => {
    let cancelled = false;

    async function redirectToIam() {
      const { verifier, challenge } = await generatePkce();
      if (cancelled) return;

      const state = base64Url(window.crypto.getRandomValues(new Uint8Array(16)));
      sessionStorage.setItem('erp_pkce_verifier', verifier);
      sessionStorage.setItem('erp_oauth_state', state);

      const params = new URLSearchParams({
        response_type: 'code',
        client_id: CLIENT_ID,
        redirect_uri: REDIRECT_URI,
        scope: SCOPE,
        state,
        code_challenge: challenge,
        code_challenge_method: 'S256',
      });
      await fetch(
        `${import.meta.env.VITE_BACKEND_URL}/api/v1/auth/clear-session`,
        { method: 'POST', credentials: 'include' }
      ).catch(() => {});
      window.location.replace(`${IAM_AUTHORIZE_URL}?${params.toString()}`);
    }

    redirectToIam();
    return () => { cancelled = true; };
  }, []);

  return null;
}