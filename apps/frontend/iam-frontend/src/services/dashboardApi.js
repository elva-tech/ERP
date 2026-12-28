import { secureRequest } from './adminAuthApi';

async function requestJson(endpoint, options = {}) {
  const response = await secureRequest(endpoint, options);
  const result = await response.json().catch(() => null);

  if (!response.ok || (result && result.success === false)) {
    throw new Error(result?.message || `Request failed (${response.status})`);
  }

  return result?.data ?? result;
}

export async function getDashboardSummary() {
  return requestJson('/security/monitoring/summary', { method: 'GET' });
}

export async function getMonitoringSummary(signal) {
  return requestJson('/security/monitoring/summary', { method: 'GET', signal });
}

export async function getRecentAuditEvents(signal) {
  return requestJson('/audit-logs?page=0&size=5', { method: 'GET', signal });
}

export async function getAuditEventDetails(eventId, signal) {
  return requestJson(`/audit-logs/${encodeURIComponent(eventId)}`, { method: 'GET', signal });
}

export async function getOpenSecurityAlerts(signal) {
  return requestJson('/security/alerts?page=0&size=5&status=OPEN', { method: 'GET', signal });
}

export async function getSecurityAlertDetails(alertId, signal) {
  return requestJson(`/security/alerts/${encodeURIComponent(alertId)}`, { method: 'GET', signal });
}