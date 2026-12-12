import { secureRequest } from './adminAuthApi';
const API_BASE_URL = '/audit-logs';
export async function getAuditLogs({
  page = 0,
  size = 4,
  from,
  to,
  signal,
} = {}) {
  const params = new URLSearchParams({
    page: String(page),
    size: String(size),
  });
  if (from) {
    params.set('from', from);
  }
  if (to) {
    params.set('to', to);
  }
  const response = await secureRequest(
    `${API_BASE_URL}?${params.toString()}`,
    {
      method: 'GET',
      signal,
    }
  );
  if (response.status === 401) {
    window.dispatchEvent(new Event('iam-session-expired'));
    throw new Error('Session expired. Please sign in again.');
  }
  const result = await response.json().catch(() => null);
  if (!response.ok || !result?.success || !result.data) {
    throw new Error(
      result?.message || 'Failed to retrieve audit logs.'
    );
  }
  if (!Array.isArray(result.data.content)) {
    throw new Error('Invalid audit log response.');
  }
  return result.data;
}