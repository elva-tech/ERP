const API_BASE_URL = '/api/v1';
async function fetchDashboardData(endpoint, signal) {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
    },
    credentials: 'include',
    signal,
  });
  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`);
  }
  const result = await response.json();
  if (!result.success || result.data == null) {
    throw new Error(result.message || 'Failed to retrieve dashboard data');
  }
  return result.data;
}
export function getMonitoringSummary(signal) {
  return fetchDashboardData('/security/monitoring/summary', signal);
}
export function getRecentAuditEvents(signal) {
  return fetchDashboardData('/audit-logs?page=0&size=5', signal);
}
export function getAuditEventDetails(eventId, signal) {
  return fetchDashboardData(`/audit-logs/${encodeURIComponent(eventId)}`, signal);
}
export function getOpenSecurityAlerts(signal) {
  return fetchDashboardData('/security/alerts?page=0&size=5&status=OPEN', signal);
}
export function getSecurityAlertDetails(alertId, signal) {
  return fetchDashboardData(`/security/alerts/${encodeURIComponent(alertId)}`, signal);
}