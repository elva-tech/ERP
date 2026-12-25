import { useState, useEffect, useCallback } from 'react';
import { Search, RefreshCw, Ban, CheckCircle2, Monitor } from 'lucide-react';
import { secureRequest } from '../../services/adminAuthApi';

const PAGE_SIZE = 10;

const readJson = async (response) => {
  const text = await response.text();
  if (!text) return {};
  try { return JSON.parse(text); } catch { return { message: text }; }
};

function formatDate(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

function statusBadge(status) {
  const s = String(status || '').toUpperCase();
  if (s === 'ACTIVE') return 'bg-green-50 text-green-700';
  if (s === 'REVOKED') return 'bg-red-50 text-red-700';
  if (s === 'EXPIRED') return 'bg-orange-50 text-orange-700';
  return 'bg-gray-100 text-gray-600';
}

export default function Sessions() {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [notice, setNotice] = useState('');
  const [page, setPage] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const loadSessions = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await secureRequest(
        `/admin/sessions?page=${page}&size=${PAGE_SIZE}`,
        { method: 'GET' }
      );
      const result = await readJson(response);
      if (!response.ok || !result.success) {
        throw new Error(result.message || `Failed to load sessions (${response.status})`);
      }

      const raw = result.data;
      const list = Array.isArray(raw)
        ? raw
        : (raw?.content || raw?.sessions || []);

      const total = Number(raw?.totalElements ?? list.length);
      const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

      setSessions(list);
      setTotalElements(total);
      setTotalPages(pages);
    } catch (err) {
      setError(err.message || 'Unable to load sessions.');
      setSessions([]);
      setTotalElements(0);
      setTotalPages(1);
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  const revokeSession = async (session) => {
    const id = session.id || session.sessionId;
    if (!id) return;
    setBusyId(id);
    setError('');
    setNotice('');
    try {
      const response = await secureRequest(
        `/admin/sessions/${encodeURIComponent(id)}/revoke`,
        { method: 'POST' }
      );
      const result = await readJson(response);
      if (!response.ok || !result.success) {
        throw new Error(result.message || `Failed to revoke session (${response.status})`);
      }

      setSessions((current) =>
        current.map((s) =>
          (s.id || s.sessionId) === id
            ? { ...s, status: 'REVOKED', revokedAt: new Date().toISOString() }
            : s
        )
      );
      setNotice('Session revoked successfully.');
    } catch (err) {
      setError(err.message || 'Unable to revoke session.');
    } finally {
      setBusyId(null);
    }
  };

  const mappedSessions = sessions.map((s) => {
    const status = (s.status || 'ACTIVE').toUpperCase();
    const active = status === 'ACTIVE';
    return {
      id: s.id || s.sessionId,
      user: s.displayName || s.userDisplayName || s.userEmail || s.email || s.userId || 'Unknown User',
      email: s.email || s.userEmail || '',
      device: s.userAgent || s.device || 'Unknown device',
      location: s.applicationName || s.location || 'ELVA IAM',
      login: formatDate(s.createdAt || s.loginTime),
      expiry: formatDate(s.expiresAt || s.expiryTime),
      status,
      active,
    };
  });

  const filteredSessions = mappedSessions.filter((s) =>
    `${s.user} ${s.email} ${s.device} ${s.location} ${s.status}`
      .toLowerCase()
      .includes(searchTerm.trim().toLowerCase())
  );

  const start = totalElements === 0 ? 0 : page * PAGE_SIZE + 1;
  const end = Math.min((page + 1) * PAGE_SIZE, totalElements);

  return (
    <div className="max-w-[1100px] bg-white rounded-xl shadow-sm border border-gray-100">
      <div className="p-6 border-b border-gray-100 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-xl font-bold text-gray-800">Active Sessions</h2>
          <p className="text-sm text-gray-500 mt-1">
            View and manage user sessions from IAM database
          </p>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className="relative w-full sm:w-72">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search size={18} className="text-gray-400" />
            </div>
            <input
              type="text"
              placeholder="Search sessions..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <button
            type="button"
            onClick={loadSessions}
            className="p-2 border border-gray-200 rounded-lg hover:bg-gray-50"
            title="Refresh"
          >
            <RefreshCw size={16} />
          </button>
        </div>
      </div>

      {error && (
        <div className="mx-6 mt-4 p-3 bg-red-50 text-red-700 rounded-lg text-sm flex items-center justify-between">
          <span>{error}</span>
          <button onClick={loadSessions} className="underline">Retry</button>
        </div>
      )}

      {notice && (
        <div className="mx-6 mt-4 p-3 bg-green-50 text-green-700 rounded-lg text-sm">
          {notice}
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-100">
              <th className="px-6 py-4 text-sm font-semibold text-gray-600">User</th>
              <th className="px-6 py-4 text-sm font-semibold text-gray-600">Device</th>
              <th className="px-6 py-4 text-sm font-semibold text-gray-600">Application</th>
              <th className="px-6 py-4 text-sm font-semibold text-gray-600">Login Time</th>
              <th className="px-6 py-4 text-sm font-semibold text-gray-600">Expiry</th>
              <th className="px-6 py-4 text-sm font-semibold text-gray-600">Status</th>
              <th className="px-6 py-4 text-sm font-semibold text-gray-600">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading ? (
              <tr>
                <td colSpan="7" className="px-6 py-8 text-center text-gray-500">
                  Loading sessions...
                </td>
              </tr>
            ) : filteredSessions.length > 0 ? (
              filteredSessions.map((session) => (
                <tr key={session.id} className="hover:bg-gray-50/50 transition-colors">
                  <td className="px-6 py-4 text-sm font-medium text-gray-800">
                    <div>{session.user}</div>
                    {session.email && (
                      <div className="text-xs text-gray-500">{session.email}</div>
                    )}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600 max-w-xs">
                    <div className="flex items-start gap-2">
                      <Monitor size={15} className="text-gray-400 mt-0.5 shrink-0" />
                      <span className="break-words text-xs">{session.device}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600">{session.location}</td>
                  <td className="px-6 py-4 text-sm text-gray-600 whitespace-nowrap">
                    {session.login}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600 whitespace-nowrap">
                    {session.expiry}
                  </td>
                  <td className="px-6 py-4">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${statusBadge(
                        session.status
                      )}`}
                    >
                      {session.active ? <CheckCircle2 size={13} /> : <Ban size={13} />}
                      {session.status}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <button
                      type="button"
                      disabled={!session.active || busyId === session.id}
                      onClick={() => revokeSession(session)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded border transition-colors ${
                        session.active
                          ? 'bg-red-50 text-red-600 border-red-100 hover:bg-red-100 disabled:opacity-50'
                          : 'bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed'
                      }`}
                    >
                      {busyId === session.id
                        ? 'Revoking...'
                        : session.active
                          ? 'Revoke'
                          : 'Revoked'}
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="7" className="px-6 py-8 text-center text-gray-500">
                  No sessions found matching "{searchTerm}"
                </td>
              </tr>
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
          onClick={() => setPage((p) => Math.max(0, p - 1))}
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
          onClick={() => setPage((p) => p + 1)}
          className="px-3 py-1 border border-gray-200 rounded text-sm text-gray-600 bg-white disabled:text-gray-300 disabled:cursor-not-allowed"
        >
          &gt;
        </button>
      </div>
    </div>
  );
}