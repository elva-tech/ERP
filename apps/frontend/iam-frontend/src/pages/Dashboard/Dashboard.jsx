
import { useEffect, useState } from 'react';
import { Users, UserCheck, Clock3, UserX, ShieldCheck, ShieldAlert, ArrowRight, RefreshCw, AlertTriangle, LockKeyhole, Fingerprint, Activity, X, Eye } from 'lucide-react';
import { getMonitoringSummary, getRecentAuditEvents, getAuditEventDetails, getOpenSecurityAlerts, getSecurityAlertDetails } from '../../services/dashboardApi';
export default function Dashboard({ setActiveTab }) {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);
  const [events, setEvents] = useState([]);
  const [eventsLoading, setEventsLoading] = useState(true);
  const [eventsError, setEventsError] = useState('');
  const [eventsRefreshKey, setEventsRefreshKey] = useState(0);
  const [selectedEventId, setSelectedEventId] = useState(null);
  const [eventDetails, setEventDetails] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState('');
  const [detailsRefreshKey, setDetailsRefreshKey] = useState(0);
  const [alerts, setAlerts] = useState([]);
  const [alertsLoading, setAlertsLoading] = useState(true);
  const [alertsError, setAlertsError] = useState('');
  const [alertsRefreshKey, setAlertsRefreshKey] = useState(0);
  const [selectedAlertId, setSelectedAlertId] = useState(null);
  const [alertDetails, setAlertDetails] = useState(null);
  const [alertDetailsLoading, setAlertDetailsLoading] = useState(false);
  const [alertDetailsError, setAlertDetailsError] = useState('');
  const [alertDetailsRefreshKey, setAlertDetailsRefreshKey] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    getMonitoringSummary(controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        setSummary(data);
        setError('');
      })
      .catch((err) => {
        if (!controller.signal.aborted && err.name !== 'AbortError') {
          setError(err.message);
          setSummary(null);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [refreshKey]);
  useEffect(() => {
    const controller = new AbortController();
    getRecentAuditEvents(controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        if (!Array.isArray(data.content)) {
          throw new Error('Invalid audit events response');
        }
        setEvents(data.content);
        setEventsError('');
      })
      .catch((err) => {
        if (!controller.signal.aborted && err.name !== 'AbortError') {
          setEventsError(err.message);
          setEvents([]);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setEventsLoading(false);
      });
    return () => controller.abort();
  }, [eventsRefreshKey]);
  useEffect(() => {
    if (!selectedEventId) return;
    const controller = new AbortController();
    getAuditEventDetails(selectedEventId, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) {
          setEventDetails(data);
          setDetailsError('');
        }
      })
      .catch((err) => {
        if (!controller.signal.aborted && err.name !== 'AbortError') {
          setDetailsError(err.message);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setDetailsLoading(false);
      });
    return () => controller.abort();
  }, [selectedEventId, detailsRefreshKey]);
  useEffect(() => {
    const controller = new AbortController();
    getOpenSecurityAlerts(controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        if (!Array.isArray(data.content)) {
          throw new Error('Invalid security alerts response');
        }
        setAlerts(data.content);
        setAlertsError('');
      })
      .catch((err) => {
        if (!controller.signal.aborted && err.name !== 'AbortError') {
          setAlertsError(err.message);
          setAlerts([]);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setAlertsLoading(false);
      });
    return () => controller.abort();
  }, [alertsRefreshKey]);
  useEffect(() => {
    if (!selectedAlertId) return;
    const controller = new AbortController();
    getSecurityAlertDetails(selectedAlertId, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) {
          setAlertDetails(data);
          setAlertDetailsError('');
        }
      })
      .catch((err) => {
        if (!controller.signal.aborted && err.name !== 'AbortError') {
          setAlertDetailsError(err.message);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setAlertDetailsLoading(false);
      });
    return () => controller.abort();
  }, [selectedAlertId, alertDetailsRefreshKey]);
  const refreshSummary = () => {
    setLoading(true);
    setError('');
    setRefreshKey((previous) => previous + 1);
  };
  const refreshEvents = () => {
    setEventsLoading(true);
    setEventsError('');
    setEventsRefreshKey((previous) => previous + 1);
  };
  const refreshAlerts = () => {
    setAlertsLoading(true);
    setAlertsError('');
    setAlertsRefreshKey((previous) => previous + 1);
  };
  const refreshDashboard = () => {
    refreshSummary();
    refreshEvents();
    refreshAlerts();
  };
  const openEventDetails = (eventId) => {
    setEventDetails(null);
    setDetailsError('');
    setDetailsLoading(true);
    setSelectedEventId(eventId);
    setDetailsRefreshKey((previous) => previous + 1);
  };
  const closeEventDetails = () => {
    setSelectedEventId(null);
    setEventDetails(null);
    setDetailsError('');
    setDetailsLoading(false);
  };
  const openAlertDetails = (alertId) => {
    setAlertDetails(null);
    setAlertDetailsError('');
    setAlertDetailsLoading(true);
    setSelectedAlertId(alertId);
    setAlertDetailsRefreshKey((previous) => previous + 1);
  };
  const closeAlertDetails = () => {
    setSelectedAlertId(null);
    setAlertDetails(null);
    setAlertDetailsError('');
    setAlertDetailsLoading(false);
  };
  const formatCount = (value) => {
    if (loading) return '...';
    if (error || typeof value !== 'number') return '\u2014';
    return value.toLocaleString();
  };
  const formatDate = (value) => {
    if (!value) return '\u2014';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '\u2014';
    return date.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  };
  const formatLabel = (value) => {
    return value ? value.replaceAll('_', ' ') : '\u2014';
  };
  const getOutcomeStyle = (outcome) => {
    if (outcome === 'SUCCESS') return 'bg-green-100 text-green-700';
    if (outcome === 'FAILURE') return 'bg-red-100 text-red-700';
    if (outcome === 'BLOCKED') return 'bg-orange-100 text-orange-700';
    return 'bg-gray-100 text-gray-700';
  };
  const getSeverityStyle = (severity) => {
    if (severity === 'CRITICAL') return 'bg-red-100 text-red-700';
    if (severity === 'HIGH') return 'bg-orange-100 text-orange-700';
    if (severity === 'MEDIUM') return 'bg-yellow-100 text-yellow-700';
    if (severity === 'LOW') return 'bg-blue-100 text-blue-700';
    return 'bg-gray-100 text-gray-700';
  };
  const getAlertStatusStyle = (status) => {
    if (status === 'OPEN') return 'bg-red-100 text-red-700';
    if (status === 'ACKNOWLEDGED') return 'bg-yellow-100 text-yellow-700';
    if (status === 'RESOLVED') return 'bg-green-100 text-green-700';
    return 'bg-gray-100 text-gray-700';
  };
  const stats = [
    { title: 'Total Identities', value: summary?.identityCounts?.totalIdentities, icon: Users, color: 'text-blue-600', bg: 'bg-blue-50' },
    { title: 'Active', value: summary?.identityCounts?.activeIdentities, icon: UserCheck, color: 'text-green-600', bg: 'bg-green-50' },
    { title: 'Pending', value: summary?.identityCounts?.pendingIdentities, icon: Clock3, color: 'text-orange-500', bg: 'bg-orange-50' },
    { title: 'Suspended', value: summary?.identityCounts?.suspendedIdentities, icon: UserX, color: 'text-red-500', bg: 'bg-red-50' }
  ];
  const securityStats = [
    { title: 'Total Alerts', value: summary?.totalAlerts, icon: ShieldAlert, color: 'text-blue-600', bg: 'bg-blue-50' },
    { title: 'Open Alerts', value: summary?.openAlerts, icon: AlertTriangle, color: 'text-orange-500', bg: 'bg-orange-50' },
    { title: 'Critical Alerts', value: summary?.criticalAlerts, icon: ShieldAlert, color: 'text-red-600', bg: 'bg-red-50' },
    { title: 'High Alerts', value: summary?.highAlerts, icon: AlertTriangle, color: 'text-orange-600', bg: 'bg-orange-50' },
    { title: 'Failed Login Attempts', value: summary?.failedLoginAttempts, icon: LockKeyhole, color: 'text-red-500', bg: 'bg-red-50' },
    { title: 'MFA Failures', value: summary?.mfaFailures, icon: Fingerprint, color: 'text-purple-600', bg: 'bg-purple-50' },
    { title: 'Suspicious Activities', value: summary?.suspiciousActivities, icon: Activity, color: 'text-yellow-600', bg: 'bg-yellow-50' }
  ];
  const detailFields = eventDetails ? [
    ['Event ID', eventDetails.id],
    ['Event Type', formatLabel(eventDetails.eventType)],
    ['Category', formatLabel(eventDetails.eventCategory)],
    ['Action', formatLabel(eventDetails.action)],
    ['Actor User ID', eventDetails.actorUserId],
    ['Target User ID', eventDetails.targetUserId],
    ['Outcome', eventDetails.outcome],
    ['Description', eventDetails.description],
    ['Source IP', eventDetails.sourceIp],
    ['User Agent', eventDetails.userAgent],
    ['Correlation ID', eventDetails.correlationId],
    ['Occurred At', formatDate(eventDetails.occurredAt)]
  ] : [];
  const alertDetailFields = alertDetails ? [
    ['Alert ID', alertDetails.id],
    ['Alert Type', formatLabel(alertDetails.alertType)],
    ['Title', alertDetails.title],
    ['Description', alertDetails.description],
    ['Severity', alertDetails.severity],
    ['Status', alertDetails.status],
    ['Associated User ID', alertDetails.userId],
    ['Related Event ID', alertDetails.relatedEventId],
    ['Detected At', formatDate(alertDetails.detectedAt)],
    ['Acknowledged At', formatDate(alertDetails.acknowledgedAt)],
    ['Resolved At', formatDate(alertDetails.resolvedAt)],
    ['Assigned To', alertDetails.assignedTo],
    ['Resolution Notes', alertDetails.resolutionNotes]
  ] : [];
  const dashboardLoading = loading || eventsLoading || alertsLoading;
  return (
    <div className="space-y-7">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0A192F]">Welcome, Central Admin</h1>
          <p className="text-gray-500 mt-1">Manage identities and security across ELVA</p>
        </div>
        <button type="button" onClick={refreshDashboard} disabled={dashboardLoading} className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-lg text-sm font-semibold text-[#0A192F] hover:bg-gray-50 disabled:opacity-50">
          <RefreshCw size={16} className={dashboardLoading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>
      {loading && (
        <div role="status" className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-sm text-blue-700">
          Loading dashboard statistics...
        </div>
      )}
      {error && (
        <div role="alert" className="flex items-center justify-between gap-4 bg-red-50 border border-red-200 rounded-lg p-4">
          <div>
            <p className="font-semibold text-red-700">Unable to load dashboard statistics</p>
            <p className="text-sm text-red-600 mt-1">{error}</p>
          </div>
          <button type="button" onClick={refreshSummary} className="px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-semibold">
            Retry
          </button>
        </div>
      )}
      <section className="space-y-4">
        <h2 className="text-lg font-bold text-[#0A192F]">Identity Overview</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
          {stats.map((stat) => {
            const Icon = stat.icon;
            return (
              <div key={stat.title} className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
                <div className={`w-12 h-12 ${stat.bg} rounded-xl flex items-center justify-center mb-4`}>
                  <Icon size={24} className={stat.color} />
                </div>
                <p className="text-sm font-medium text-gray-600">{stat.title}</p>
                <h2 className="text-3xl font-bold text-[#0A192F] mt-2">{formatCount(stat.value)}</h2>
              </div>
            );
          })}
        </div>
      </section>
      <section className="space-y-4">
        <h2 className="text-lg font-bold text-[#0A192F]">Security Overview</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
          {securityStats.map((stat) => {
            const Icon = stat.icon;
            return (
              <div key={stat.title} className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
                <div className={`w-10 h-10 ${stat.bg} rounded-lg flex items-center justify-center mb-3`}>
                  <Icon size={20} className={stat.color} />
                </div>
                <p className="text-sm font-medium text-gray-600">{stat.title}</p>
                <h2 className="text-2xl font-bold text-[#0A192F] mt-2">{formatCount(stat.value)}</h2>
              </div>
            );
          })}
        </div>
      </section>
      <section className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
        <div className="flex items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="text-lg font-bold text-[#0A192F]">Recent Security Events</h2>
            <p className="text-sm text-gray-500 mt-1">Latest audit activity across ELVA</p>
          </div>
          <button type="button" onClick={() => setActiveTab('audit')} className="flex items-center gap-1 text-sm text-blue-600 font-semibold hover:text-blue-800">
            View All <ArrowRight size={16} />
          </button>
        </div>
        {eventsLoading ? (
          <div role="status" className="py-10 text-center text-sm text-gray-500">
            Loading recent security events...
          </div>
        ) : eventsError ? (
          <div role="alert" className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-red-700">Unable to load security events</p>
              <p className="text-sm text-red-600 mt-1">{eventsError}</p>
            </div>
            <button type="button" onClick={refreshEvents} className="px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-semibold">
              Retry
            </button>
          </div>
        ) : events.length === 0 ? (
          <div className="py-10 text-center text-sm text-gray-500">
            No recent security events found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="bg-gray-50 text-gray-600">
                <tr>
                  <th className="px-4 py-3 font-semibold">Timestamp</th>
                  <th className="px-4 py-3 font-semibold">Action</th>
                  <th className="px-4 py-3 font-semibold">Actor</th>
                  <th className="px-4 py-3 font-semibold">Target</th>
                  <th className="px-4 py-3 font-semibold">Outcome</th>
                  <th className="px-4 py-3 font-semibold">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {events.map((event) => (
                  <tr key={event.id} className="hover:bg-gray-50">
                    <td className="px-4 py-4 text-gray-600 whitespace-nowrap">{formatDate(event.occurredAt)}</td>
                    <td className="px-4 py-4">
                      <p className="font-semibold text-[#0A192F]">{formatLabel(event.action)}</p>
                      <p className="text-xs text-gray-500 mt-1">{event.description || formatLabel(event.eventType)}</p>
                    </td>
                    <td className="px-4 py-4 text-gray-600 break-all">{event.actorUserId || '\u2014'}</td>
                    <td className="px-4 py-4 text-gray-600 break-all">{event.targetUserId || '\u2014'}</td>
                    <td className="px-4 py-4">
                      <span className={`inline-flex px-3 py-1 rounded-full text-xs font-semibold ${getOutcomeStyle(event.outcome)}`}>
                        {event.outcome || '\u2014'}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      <button type="button" onClick={() => openEventDetails(event.id)} className="flex items-center gap-1 text-blue-600 font-semibold hover:text-blue-800 whitespace-nowrap">
                        <Eye size={16} /> View Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <section className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
        <div className="flex items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="text-lg font-bold text-[#0A192F]">Open Security Alerts</h2>
            <p className="text-sm text-gray-500 mt-1">Latest open alerts requiring attention</p>
          </div>
          <button type="button" onClick={() => setActiveTab('audit')} className="flex items-center gap-1 text-sm text-blue-600 font-semibold hover:text-blue-800">
            View All <ArrowRight size={16} />
          </button>
        </div>
        {alertsLoading ? (
          <div role="status" className="py-10 text-center text-sm text-gray-500">
            Loading open security alerts...
          </div>
        ) : alertsError ? (
          <div role="alert" className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-red-700">Unable to load security alerts</p>
              <p className="text-sm text-red-600 mt-1">{alertsError}</p>
            </div>
            <button type="button" onClick={refreshAlerts} className="px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-semibold">
              Retry
            </button>
          </div>
        ) : alerts.length === 0 ? (
          <div className="py-10 text-center">
            <ShieldCheck size={32} className="mx-auto mb-3 text-green-600" />
            <p className="text-sm font-semibold text-gray-600">No open security alerts found.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="bg-gray-50 text-gray-600">
                <tr>
                  <th className="px-4 py-3 font-semibold">Alert</th>
                  <th className="px-4 py-3 font-semibold">Severity</th>
                  <th className="px-4 py-3 font-semibold">Detected At</th>
                  <th className="px-4 py-3 font-semibold">Associated User</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {alerts.map((alert) => (
                  <tr key={alert.id} className="hover:bg-gray-50">
                    <td className="px-4 py-4">
                      <p className="font-semibold text-[#0A192F]">{alert.title || formatLabel(alert.alertType)}</p>
                      <p className="text-xs text-gray-500 mt-1">{alert.description || formatLabel(alert.alertType)}</p>
                    </td>
                    <td className="px-4 py-4">
                      <span className={`inline-flex px-3 py-1 rounded-full text-xs font-semibold ${getSeverityStyle(alert.severity)}`}>
                        {alert.severity || '\u2014'}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-gray-600 whitespace-nowrap">{formatDate(alert.detectedAt)}</td>
                    <td className="px-4 py-4 text-gray-600 break-all">{alert.userId || '\u2014'}</td>
                    <td className="px-4 py-4">
                      <span className={`inline-flex px-3 py-1 rounded-full text-xs font-semibold ${getAlertStatusStyle(alert.status)}`}>
                        {alert.status || '\u2014'}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      <button type="button" onClick={() => openAlertDetails(alert.id)} className="flex items-center gap-1 text-blue-600 font-semibold hover:text-blue-800 whitespace-nowrap">
                        <Eye size={16} /> View Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <div className="bg-[#EFF6FF] rounded-xl border border-blue-100 shadow-sm p-8 flex flex-col items-center justify-center text-center">
        <div className="w-16 h-16 rounded-2xl bg-blue-100 flex items-center justify-center mb-4">
          <ShieldCheck size={36} className="text-[#0F172A]" />
        </div>
        <h2 className="text-xl font-bold text-[#0A192F]">Secure. Manage. Control.</h2>
        <p className="text-sm text-gray-600 mt-3">ELVA IAM - Your Central Identity Platform</p>
      </div>
      {selectedEventId && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div role="dialog" aria-modal="true" aria-labelledby="event-details-title" className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <h2 id="event-details-title" className="text-xl font-bold text-[#0A192F]">Audit Event Details</h2>
              <button type="button" onClick={closeEventDetails} aria-label="Close event details" className="text-gray-500 hover:text-gray-800">
                <X size={22} />
              </button>
            </div>
            <div className="p-6">
              {detailsLoading ? (
                <p role="status" className="text-sm text-gray-500 py-6 text-center">Loading event details...</p>
              ) : detailsError ? (
                <div role="alert" className="space-y-3">
                  <p className="text-sm text-red-600">{detailsError}</p>
                  <button type="button" onClick={() => openEventDetails(selectedEventId)} className="px-4 py-2 bg-red-600 text-white rounded-lg text-sm">
                    Retry
                  </button>
                </div>
              ) : eventDetails && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {detailFields.map(([label, value]) => (
                      <div key={label} className="bg-gray-50 rounded-lg p-3">
                        <p className="text-xs font-semibold text-gray-500 mb-1">{label}</p>
                        <p className="text-sm text-[#0A192F] break-all">{value ?? '\u2014'}</p>
                      </div>
                    ))}
                  </div>
                  {eventDetails.metadata != null && (
                    <div className="bg-gray-50 rounded-lg p-3">
                      <p className="text-xs font-semibold text-gray-500 mb-2">Metadata</p>
                      <pre className="text-xs text-gray-700 whitespace-pre-wrap break-all">{JSON.stringify(eventDetails.metadata, null, 2)}</pre>
                    </div>
                  )}
                </div>
              )}
            </div>
            <div className="flex justify-end p-4 border-t border-gray-200">
              <button type="button" onClick={closeEventDetails} className="px-5 py-2 bg-[#0A192F] text-white rounded-lg text-sm font-semibold">
                Close
              </button>
            </div>
          </div>
        </div>
      )}
      {selectedAlertId && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div role="dialog" aria-modal="true" aria-labelledby="alert-details-title" className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <h2 id="alert-details-title" className="text-xl font-bold text-[#0A192F]">Security Alert Details</h2>
              <button type="button" onClick={closeAlertDetails} aria-label="Close alert details" className="text-gray-500 hover:text-gray-800">
                <X size={22} />
              </button>
            </div>
            <div className="p-6">
              {alertDetailsLoading ? (
                <p role="status" className="text-sm text-gray-500 py-6 text-center">Loading alert details...</p>
              ) : alertDetailsError ? (
                <div role="alert" className="space-y-3">
                  <p className="text-sm text-red-600">{alertDetailsError}</p>
                  <button type="button" onClick={() => openAlertDetails(selectedAlertId)} className="px-4 py-2 bg-red-600 text-white rounded-lg text-sm">
                    Retry
                  </button>
                </div>
              ) : alertDetails && (
                <div className="space-y-4">
                  <div className="flex flex-wrap gap-2">
                    <span className={`inline-flex px-3 py-1 rounded-full text-xs font-semibold ${getSeverityStyle(alertDetails.severity)}`}>
                      {alertDetails.severity || '\u2014'}
                    </span>
                    <span className={`inline-flex px-3 py-1 rounded-full text-xs font-semibold ${getAlertStatusStyle(alertDetails.status)}`}>
                      {alertDetails.status || '\u2014'}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {alertDetailFields.map(([label, value]) => (
                      <div key={label} className="bg-gray-50 rounded-lg p-3">
                        <p className="text-xs font-semibold text-gray-500 mb-1">{label}</p>
                        <p className="text-sm text-[#0A192F] break-all">{value ?? '\u2014'}</p>
                      </div>
                    ))}
                  </div>
                  {alertDetails.metadata != null && (
                    <div className="bg-gray-50 rounded-lg p-3">
                      <p className="text-xs font-semibold text-gray-500 mb-2">Metadata</p>
                      <pre className="text-xs text-gray-700 whitespace-pre-wrap break-all">{JSON.stringify(alertDetails.metadata, null, 2)}</pre>
                    </div>
                  )}
                </div>
              )}
            </div>
            <div className="flex justify-end p-4 border-t border-gray-200">
              <button type="button" onClick={closeAlertDetails} className="px-5 py-2 bg-[#0A192F] text-white rounded-lg text-sm font-semibold">
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
