import { useEffect, useState, useCallback } from 'react';
import { ChevronDown, RefreshCw } from 'lucide-react';
import { secureRequest } from '../../services/adminAuthApi';

const PAGE_SIZE = 10;

const readJson = async (response) => {
  const text = await response.text();
  if (!text) return {};
  try { return JSON.parse(text); } catch { return { message: text }; }
};

function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

function formatLabel(value) {
  if (!value) return 'Unknown';
  return String(value)
    .toLowerCase()
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function getResult(outcome) {
  switch (String(outcome || '').toUpperCase()) {
    case 'SUCCESS':
      return 'Success';
    case 'FAILURE':
    case 'FAILED':
      return 'Failed';
    case 'BLOCKED':
      return 'Blocked';
    default:
      return formatLabel(outcome);
  }
}

function getResultStyle(outcome) {
  switch (String(outcome || '').toUpperCase()) {
    case 'SUCCESS':
      return { badge: 'bg-green-50 text-green-700 border-green-200', dot: 'bg-green-500' };
    case 'FAILURE':
    case 'FAILED':
      return { badge: 'bg-red-50 text-red-700 border-red-200', dot: 'bg-red-500' };
    case 'BLOCKED':
      return { badge: 'bg-amber-50 text-amber-700 border-amber-200', dot: 'bg-amber-500' };
    default:
      return { badge: 'bg-gray-50 text-gray-700 border-gray-200', dot: 'bg-gray-500' };
  }
}

export default function Audit() {
  const [dateRange, setDateRange] = useState('30');
  const [page, setPage] = useState(0);
  const [logs, setLogs] = useState([]);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await secureRequest(
        `/audit-logs?page=${page}&size=${PAGE_SIZE}&days=${dateRange}`,
        { method: 'GET' }
      );
      const result = await readJson(response);
      if (!response.ok || !result.success) {
        throw new Error(result.message || `Failed to load audit logs (${response.status})`);
      }

      const raw = result.data;
      let list = [];
      if (Array.isArray(raw)) {
        list = raw;
        setTotalElements(raw.length);
        setTotalPages(Math.max(1, Math.ceil(raw.length / PAGE_SIZE)));
      } else if (raw) {
        list = raw.content || raw.logs || raw.items || [];
        const total = raw.totalElements ?? raw.pagination?.totalElements ?? list.length;
        const pages = raw.totalPages ?? raw.pagination?.totalPages ?? Math.max(1, Math.ceil(total / PAGE_SIZE));
        setTotalElements(total);
        setTotalPages(pages);
      }

      setLogs(list);
    } catch (err) {
      setError(err.message || 'Unable to load audit logs.');
      setLogs([]);
      setTotalElements(0);
      setTotalPages(1);
    } finally {
      setLoading(false);
    }
  }, [page, dateRange]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  function handleDateRangeChange(event) {
    setDateRange(event.target.value);
    setPage(0);
  }

  const start = totalElements === 0 ? 0 : page * PAGE_SIZE + 1;
  const end = Math.min((page + 1) * PAGE_SIZE, totalElements);

  return (
    <div className="max-w-[1200px] bg-white rounded-xl shadow-sm border border-gray-100">
      <div className="p-6 border-b border-gray-100 flex justify-between items-center">
        <div>
          <h2 className="text-xl font-bold text-gray-800">Security Audit Logs</h2>
          <p className="text-sm text-gray-500 mt-1">Track identity and security events</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={loadLogs}
            className="p-2 border border-gray-200 rounded-lg hover:bg-gray-50"
            title="Refresh"
          >
            <RefreshCw size={16} />
          </button>
          <div className="relative">
            <select
              aria-label="Audit date range"
              value={dateRange}
              onChange={handleDateRangeChange}
              className="appearance-none bg-white border border-gray-300 text-gray-700 py-2 pl-4 pr-10 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm font-medium shadow-sm"
            >
              <option value="30">Last 30 Days</option>
              <option value="90">Last 3 Months</option>
              <option value="180">Last 6 Months</option>
              <option value="365">Last 1 Year</option>
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-gray-500">
              <ChevronDown size={16} />
            </div>
          </div>
        </div>
      </div>

      {error && (
        <div className="mx-6 mt-4 p-3 bg-red-50 text-red-700 rounded-lg text-sm flex items-center justify-between">
          <span>{error}</span>
          <button onClick={loadLogs} className="underline">Retry</button>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-100">
              <th className="px-6 py-4 text-sm font-semibold text-gray-600">
                <div className="flex items-center gap-1">
                  Login / Event Time <ChevronDown size={14} />
                </div>
              </th>
              <th className="px-6 py-4 text-sm font-semibold text-gray-600">Event</th>
              <th className="px-6 py-4 text-sm font-semibold text-gray-600">User</th>
              {/* NEW extra column for Logout Time */}
              <th className="px-6 py-4 text-sm font-semibold text-gray-600">Result</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading ? (
              <tr>
                <td colSpan={5} className="px-6 py-10 text-center text-sm text-gray-500">
                  Loading audit logs...
                </td>
              </tr>
            ) : logs.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-6 py-10 text-center text-sm text-gray-500">
                  No audit logs found for the selected date range.
                </td>
              </tr>
            ) : (
              logs.map((log) => {
                const eventType = log.eventType || log.event_type || '';
                const outcome = log.outcome || log.result || 'SUCCESS';
                const occurredAt = log.occurredAt || log.occurred_at || log.timestamp || log.createdAt;
                const actor = log.actorUserId || log.actor_user_id || log.userEmail || log.email || 'Not recorded';
                const style = getResultStyle(outcome);

                // Logout timestamp: prefer explicit logoutAt/revokedAt, else for logout events use occurredAt
                const logoutAt =
                  log.logoutAt ||
                  log.logout_at ||
                  log.revokedAt ||
                  log.revoked_at ||
                  (String(eventType).toUpperCase().includes('LOGOUT') ||
                  String(eventType).toUpperCase().includes('SESSION_TERMINATED')
                    ? occurredAt
                    : null);

                return (
                  <tr key={log.id || `${actor}-${occurredAt}`} className="hover:bg-gray-50/50 transition-colors">
                    <td className="px-6 py-4 text-sm text-gray-600 whitespace-nowrap">
                      {formatDate(occurredAt)}
                    </td>
                    <td className="px-6 py-4 text-sm font-medium text-gray-800">
                      {formatLabel(eventType)}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      <span title={actor}>{actor}</span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${style.badge}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`} />
                        {getResult(outcome)}
                      </span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="p-4 border-t border-gray-100 flex justify-end items-center gap-2">
        <span className="text-sm text-gray-500 mr-4">
          {start}-{end} of {totalElements}
        </span>
        <button
          aria-label="Previous page"
          disabled={page === 0}
          onClick={() => setPage((previous) => Math.max(0, previous - 1))}
          className="px-3 py-1 border border-gray-200 rounded text-sm text-gray-600 bg-white disabled:text-gray-300 disabled:cursor-not-allowed"
        >
          &lt;
        </button>
        <span className="px-3 py-1 bg-[#0F172A] text-white rounded text-sm font-medium">
          {page + 1}
        </span>
        <button
          aria-label="Next page"
          disabled={page + 1 >= totalPages}
          onClick={() => setPage((previous) => previous + 1)}
          className="px-3 py-1 border border-gray-200 rounded text-sm text-gray-600 bg-white disabled:text-gray-300 disabled:cursor-not-allowed"
        >
          &gt;
        </button>
      </div>
    </div>
  );
}