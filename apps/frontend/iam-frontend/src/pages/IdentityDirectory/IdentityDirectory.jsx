import { useState, useEffect, useCallback } from 'react';
import { Search, Plus, ChevronLeft, ChevronRight, UserCheck, UserX, Ban, Trash2, Eye } from 'lucide-react';
import { secureRequest } from '../../services/adminAuthApi';

const statusStyles = {
  Active: 'bg-green-50 text-green-700',
  Pending: 'bg-orange-50 text-orange-700',
  Suspended: 'bg-red-50 text-red-700'
};

const pageSize = 10;

const readJson = async (response) => {
  const text = await response.text();
  if (!text) return {};
  try { return JSON.parse(text); } catch { return { message: text }; }
};

export default function IdentityDirectory({ setActiveTab, setSelectedIdentity }) {
  const [identities, setIdentities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [mfaFilter, setMfaFilter] = useState('All');
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);

  const fetchIdentities = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      let endpoint = `/identities?page=${page - 1}&size=${pageSize}`;
      if (search.trim()) {
        endpoint = `/identities/search?query=${encodeURIComponent(search.trim())}&page=${page - 1}&size=${pageSize}`;
      } else if (statusFilter !== 'All') {
        const backendStatus = statusFilter === 'Pending' ? 'PENDING_ACTIVATION' : statusFilter.toUpperCase();
        endpoint += `&status=${backendStatus}`;
      }

      const response = await secureRequest(endpoint, { method: 'GET' });
      const result = await readJson(response);

      if (!response.ok || !result.success) {
        setError(result.message || `Request failed (${response.status})`);
        setIdentities([]);
        setTotalPages(1);
        return;
      }

      const mappedData = (result.data?.content || []).map(user => ({
        id: user.id,
        name: user.displayName || 'Unknown',
        email: user.email,
        centralId: `CEN-${user.id.substring(0, 5).toUpperCase()}`,
        status: user.status === 'ACTIVE' ? 'Active' :
                user.status === 'PENDING_ACTIVATION' ? 'Pending' : 'Suspended',
        mfa: !!user.mfaEnabled,
        createdOn: user.createdAt
          ? new Date(user.createdAt).toLocaleDateString('en-GB', {
              day: '2-digit', month: 'short', year: 'numeric'
            })
          : '—',
        applications: user.applications || user.applicationCodes || [],
        rawData: user
      }));

      setIdentities(mappedData);
      setTotalPages(result.data?.pagination?.totalPages || 1);
    } catch (err) {
      setError('Network error connecting to backend.');
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter, reloadKey]);

  useEffect(() => {
    const timer = setTimeout(fetchIdentities, 300);
    return () => clearTimeout(timer);
  }, [fetchIdentities]);

  const handleSearchChange = (e) => { setSearch(e.target.value); setPage(1); };
  const handleStatusChange = (e) => { setStatusFilter(e.target.value); setPage(1); };
  const handleMfaChange = (e) => { setMfaFilter(e.target.value); setPage(1); };

  const visibleIdentities = identities.filter(identity => {
    if (mfaFilter === 'All') return true;
    return mfaFilter === 'Enabled' ? identity.mfa : !identity.mfa;
  });

  const handleViewDetails = (identity) => {
    if (setSelectedIdentity) setSelectedIdentity(identity.rawData);
    setActiveTab('details');
  };

  const toggleStatus = async (id, currentStatus, name) => {
    const isActivating = currentStatus === 'Suspended' || currentStatus === 'Pending';
    const newStatus = isActivating ? 'ACTIVE' : 'SUSPENDED';
    const actionText = isActivating ? 'activate' : 'suspend';
    const confirmed = window.confirm(`Are you sure you want to ${actionText} ${name}?`);
    if (!confirmed) return;

    try {
      const response = await secureRequest(`/identities/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: newStatus,
          reason: `Admin manually ${actionText}d the user via Identity Directory`
        })
      });
      const result = await readJson(response);
      if (!response.ok || !result.success) {
        throw new Error(result.message || `Failed to ${actionText} user (${response.status})`);
      }
      setReloadKey(k => k + 1);
    } catch (err) {
      alert(err.message);
    }
  };

  const deleteIdentity = (identity) => {
    const confirmed = window.confirm(`Are you sure you want to delete ${identity.name}?`);
    if (!confirmed) return;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0A192F]">Identity Directory</h1>
          <p className="text-gray-500 mt-1">Search and manage all identities</p>
        </div>
        <button
          type="button"
          onClick={() => setActiveTab('create')}
          className="flex items-center justify-center gap-2 bg-[#0F172A] text-white px-5 py-3 rounded-lg text-sm font-semibold hover:opacity-90"
        >
          <Plus size={18} /> Invite Identity
        </button>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="p-5 flex flex-col lg:flex-row gap-3">
          <div className="relative flex-1">
            <Search size={19} className="absolute left-3 top-3 text-gray-400" />
            <input
              type="search"
              value={search}
              onChange={handleSearchChange}
              placeholder="Search by name, email or Central ID..."
              className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-[#0F172A]"
            />
          </div>
          <select
            value={statusFilter}
            onChange={handleStatusChange}
            className="px-4 py-2.5 border border-gray-200 rounded-lg text-sm bg-white text-gray-700 outline-none focus:ring-2 focus:ring-[#0F172A]"
          >
            <option value="All">All Status</option>
            <option value="Active">Active</option>
            <option value="Pending">Pending</option>
            <option value="Suspended">Suspended</option>
          </select>
          <select
            value={mfaFilter}
            onChange={handleMfaChange}
            className="px-4 py-2.5 border border-gray-200 rounded-lg text-sm bg-white text-gray-700 outline-none focus:ring-2 focus:ring-[#0F172A]"
          >
            <option value="All">All MFA</option>
            <option value="Enabled">MFA Enabled</option>
            <option value="Disabled">MFA Disabled</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#F8FAFC] text-gray-600 border-y border-gray-200">
              <tr>
                <th className="px-5 py-4 font-semibold">Name</th>
                <th className="px-5 py-4 font-semibold">Email</th>
                <th className="px-5 py-4 font-semibold">Central ID</th>
                <th className="px-5 py-4 font-semibold">Status</th>
                <th className="px-5 py-4 font-semibold">MFA</th>
                <th className="px-5 py-4 font-semibold">Created On</th>
                <th className="px-5 py-4 font-semibold">Access Model</th>
                <th className="px-5 py-4 font-semibold text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-5 py-12 text-center text-gray-500">
                    Loading identities...
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={8} className="px-5 py-12 text-center text-red-600 font-medium">
                    {error}
                  </td>
                </tr>
              ) : visibleIdentities.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-5 py-12 text-center text-gray-500">
                    No identities found matching your search or filters.
                  </td>
                </tr>
              ) : (
                visibleIdentities.map((identity) => (
                  <tr key={identity.id} className="hover:bg-gray-50">
                    <td className="px-5 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 bg-slate-100 text-[#0F172A] rounded-full flex items-center justify-center font-semibold text-xs">
                          {identity.name.split(' ').map((part) => part[0]).slice(0, 2).join('')}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleViewDetails(identity)}
                          className="text-left font-medium text-gray-800 hover:text-blue-600"
                        >
                          {identity.name}
                        </button>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-gray-600">{identity.email}</td>
                    <td className="px-5 py-4 text-gray-600 whitespace-nowrap">{identity.centralId}</td>
                    <td className="px-5 py-4">
                      <span className={`inline-flex px-3 py-1 rounded-full text-xs font-semibold ${statusStyles[identity.status]}`}>
                        {identity.status}
                      </span>
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap">
                      <span className={`flex items-center gap-1 text-xs font-medium ${identity.mfa ? 'text-green-600' : 'text-gray-500'}`}>
                        {identity.mfa ? <UserCheck size={15} /> : <UserX size={15} />}
                        {identity.mfa ? 'Enabled' : 'Not Set'}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-gray-600 whitespace-nowrap">{identity.createdOn}</td>
                    <td className="px-5 py-4">
                      {identity.applications && identity.applications.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">
                          {identity.applications.map((app) => {
                            const code = typeof app === 'string'
                              ? app
                              : (app.code || app.applicationCode || app.name);
                            return (
                              <span
                                key={code}
                                className="inline-flex px-2 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700 border border-blue-100"
                              >
                                {code}
                              </span>
                            );
                          })}
                        </div>
                      ) : (
                        <span className="text-xs text-gray-400">—</span>
                      )}
                    </td>
                    <td className="px-5 py-4 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleViewDetails(identity)}
                          className="p-2 rounded-lg text-[#0F172A] hover:bg-slate-100 transition-colors"
                        >
                          <Eye size={18} />
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleStatus(identity.id, identity.status, identity.name)}
                          className={`p-2 rounded-lg transition-colors ${
                            identity.status === 'Suspended' || identity.status === 'Pending'
                              ? 'text-green-600 hover:bg-green-50'
                              : 'text-orange-600 hover:bg-orange-50'
                          }`}
                          title={
                            identity.status === 'Suspended' || identity.status === 'Pending'
                              ? 'Activate'
                              : 'Suspend'
                          }
                        >
                          {identity.status === 'Suspended' || identity.status === 'Pending'
                            ? <UserCheck size={18} />
                            : <Ban size={18} />}
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteIdentity(identity)}
                          className="p-2 rounded-lg text-red-600 hover:bg-red-50 transition-colors"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-5 py-4 border-t border-gray-200">
          <p className="text-sm text-gray-500">Page {page} of {totalPages}</p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page === 1}
              onClick={() => setPage(page - 1)}
              className="p-2 border border-gray-200 rounded-lg disabled:opacity-40 hover:bg-gray-50"
            >
              <ChevronLeft size={17} />
            </button>
            <span className="px-3 py-2 bg-[#0F172A] text-white rounded-lg text-xs font-semibold">
              {page}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage(page + 1)}
              className="p-2 border border-gray-200 rounded-lg disabled:opacity-40 hover:bg-gray-50"
            >
              <ChevronRight size={17} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}