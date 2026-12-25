import { useEffect } from 'react';

const IAM_AUTHORIZE_URL = 'http://localhost:8080/oauth2/authorize';
const CLIENT_ID = 'baf2ef0c-8f2d-4694-ae42-13fdcc93fa39';
const REDIRECT_URI = 'http://localhost:5173/';
const SCOPE = 'openid profile email';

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

      window.location.replace(`${IAM_AUTHORIZE_URL}?${params.toString()}`);
    }
    redirectToIam();
    return () => { cancelled = true; };
  }, []);

  return null;
}