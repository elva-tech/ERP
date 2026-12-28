import { secureRequest } from './adminAuthApi';

export async function getDashboardSummary() {
  return secureRequest('/security/monitoring/summary', { method: 'GET' });
}
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1';
// Fired when the backend says the session is gone (401) on a normal request.
export const SESSION_EXPIRED_EVENT = 'iam:session-expired';

// Login, MFA and logout answer 401 for their own reasons (wrong password, no session to end).
const AUTH_ENDPOINT_PREFIXES = ['/admin/auth/', '/auth/'];

export function onSessionExpired(handler) {
  window.addEventListener(SESSION_EXPIRED_EVENT, handler);
  return () => window.removeEventListener(SESSION_EXPIRED_EVENT, handler);
}

export async function getCsrfToken() {
  const response = await fetch(`${API_BASE_URL}/auth/csrf`, {
    method: 'GET',
    credentials: 'include',
    headers: {
      Accept: 'application/json',
    },
    cache: 'no-store',
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || !result?.success || !result.data?.token || !result.data?.headerName) {
    throw new Error(result?.message || 'Unable to initialize secure authentication.');
  }
  return result.data;
}
export async function secureRequest(endpoint, options = {}) {
  const method = (options.method || 'GET').toUpperCase();
  const headers = new Headers(options.headers || {});
  headers.set('Accept', 'application/json');
  if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    const csrf = await getCsrfToken();
    headers.set(csrf.headerName, csrf.token);
  }
  if (options.body) {
    headers.set('Content-Type', 'application/json');
  }
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    method,
    headers,
    credentials: 'include',
    cache: 'no-store',
  });
  if (response.status === 401 && !AUTH_ENDPOINT_PREFIXES.some((prefix) => endpoint.startsWith(prefix))) {
    window.dispatchEvent(new CustomEvent(SESSION_EXPIRED_EVENT));
  }
  return response;
}
async function authenticationRequest(endpoint, payload) {
  const response = await secureRequest(endpoint, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || !result?.success || !result.data) {
    const error = new Error(result?.message || `Authentication failed (${response.status}).`);
    error.status = response.status;
    error.code = result?.data?.status;
    throw error;
  }
  return result.data;
}
export async function loginAdmin(email, password) {
  return authenticationRequest('/admin/auth/login', {
    email: email.trim(),
    password,
  });
}
export async function verifyAdminMfa(challengeId, otp) {
  return authenticationRequest('/admin/auth/mfa/verify', {
    challengeId,
    otp,
  });
}
export async function logoutAdmin() {
  const response = await secureRequest('/auth/logout', {
    method: 'POST',
  });
  if (!response.ok && response.status !== 401) {
    throw new Error('Unable to log out. Please try again.');
  }
}