const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

export async function getDashboardSummary() {
  const response = await fetch(`${API_BASE_URL}/security/monitoring/summary`, {
    method: 'GET',
    credentials: 'include',
    headers: { Accept: 'application/json' },
  });
  // ...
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