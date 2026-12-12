const API_BASE_URL = '/api/v1';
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
  return fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    method,
    headers,
    credentials: 'include',
    cache: 'no-store',
  });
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