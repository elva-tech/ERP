import { useState, useEffect } from 'react';
import { Search, Plus, ChevronLeft, ChevronRight, UserCheck, UserX, Ban, Trash2, Eye, Info } from 'lucide-react';

const statusStyles = {
  Active: 'bg-green-50 text-green-700',
  Pending: 'bg-orange-50 text-orange-700',
  Suspended: 'bg-red-50 text-red-700'
};

const pageSize = 10;

const sampleIdentities = [
  {
    id: 'sample-identity-001',
    centralId: 'CEN-20481',
    displayName: 'Rahul Sharma',
    email: 'rahul.sharma@example.com',
    status: 'ACTIVE',
    mfaEnabled: true,
    createdAt: '2026-11-18T04:30:00.000Z',
    isSample: true,
    applicationAccess: [
      {
        applicationId: 'app-001',
        name: 'ELVA Finance Portal',
        status: 'ACTIVE',
        assignedDate: '20 Nov 2026',
      },
      {
        applicationId: 'app-002',
        name: 'ELVA People',
        status: 'PENDING',
        assignedDate: '22 Nov 2026',
      },
    ],
  },
  {
    id: 'sample-identity-002',
    centralId: 'CEN-31706',
    displayName: 'Priya Reddy',
    email: 'priya.reddy@example.com',
    status: 'ACTIVE',
    mfaEnabled: true,
    createdAt: '2026-11-12T08:15:00.000Z',
    isSample: true,
    applicationAccess: [
      {
        applicationId: 'app-003',
        name: 'Partner Workspace',
        status: 'ACTIVE',
        assignedDate: '14 Nov 2026',
      },
      {
        applicationId: 'app-001',
        name: 'ELVA Finance Portal',
        status: 'REVOKED',
        assignedDate: '18 Nov 2026',
      },
    ],
  },
  {
    id: 'sample-identity-003',
    centralId: 'CEN-42893',
    displayName: 'Arjun Kumar',
    email: 'arjun.kumar@example.com',
    status: 'PENDING_ACTIVATION',
    mfaEnabled: false,
    createdAt: '2026-12-02T10:45:00.000Z',
    isSample: true,
    applicationAccess: [
      {
        applicationId: 'app-002',
        name: 'ELVA People',
        status: 'PENDING',
        assignedDate: '04 Dec 2026',
      },
    ],
  },
];

function mapIdentity(user) {
  return {
    id: user.id,
    name: user.displayName || 'Unknown',
    email: user.email,
    centralId: user.centralId || `CEN-${user.id.substring(0, 5).toUpperCase()}`,
    status: user.status === 'ACTIVE' ? 'Active' : user.status === 'PENDING_ACTIVATION' ? 'Pending' : 'Suspended',
    mfa: user.mfaEnabled,
    createdOn: new Date(user.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
    isSample: user.isSample === true,
    rawData: user,
  };
}

export default function IdentityDirectory({ setActiveTab, setSelectedIdentity }) {
  const [identities, setIdentities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [totalPages, setTotalPages] = useState(1);
  
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [mfaFilter, setMfaFilter] = useState('All');
  const [page, setPage] = useState(1);

  // Fetch data from Spring Boot Backend
  useEffect(() => {
    const fetchIdentities = async () => {
      setLoading(true);
      try {
        let url = `http://localhost:8080/api/v1/identities?page=${page - 1}&size=${pageSize}`;
        
        if (search.trim()) {
          url = `http://localhost:8080/api/v1/identities/search?query=${search}&page=${page - 1}&size=${pageSize}`;
        } else if (statusFilter !== 'All') {
          const backendStatus = statusFilter === 'Pending' ? 'PENDING_ACTIVATION' : statusFilter.toUpperCase();
          url += `&status=${backendStatus}`;
        }

        const showSampleIdentities = () => {
          setIdentities(sampleIdentities.map(mapIdentity));
          setTotalPages(1);
          if (page !== 1) setPage(1);
        };

        let response;
        try {
          response = await fetch(url);
        } catch (error) {
          showSampleIdentities();
          console.error("Failed to fetch identities", error);
          return;
        }

        if (response.status === 403) {
          showSampleIdentities();
          return;
        }
        if (!response.ok) {
          throw new Error(`Request failed with status ${response.status}`);
        }
        const result = await response.json();

        if (result.success) {
          const mappedData = result.data.content.map(mapIdentity);
          const canShowSamples = mappedData.length === 0 &&
            !search.trim() &&
            statusFilter === 'All' &&
            page === 1;
          const displayedIdentities = canShowSamples
            ? sampleIdentities.map(mapIdentity)
            : mappedData;
          
          setIdentities(displayedIdentities);
          setTotalPages(canShowSamples ? 1 : result.data.pagination?.totalPages || 1);
        } else {
          setIdentities((current) =>
            current.some((identity) => identity.isSample) ? [] : current
          );
        }
      } catch (error) {
        setIdentities((current) =>
          current.some((identity) => identity.isSample) ? [] : current
        );
        console.error("Failed to fetch identities", error);
      } finally {
        setLoading(false);
      }
    };

    const delayDebounceFn = setTimeout(() => {
      fetchIdentities();
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [page, search, statusFilter]);

  const handleSearchChange = (event) => { setSearch(event.target.value); setPage(1); };
  const handleStatusChange = (event) => { setStatusFilter(event.target.value); setPage(1); };
  const handleMfaChange = (event) => { setMfaFilter(event.target.value); setPage(1); };

  const isShowingSamples = identities.some((identity) => identity.isSample);
  const filteredIdentities = isShowingSamples
    ? identities.filter((identity) => {
        const searchText = `${identity.name} ${identity.email} ${identity.centralId}`.toLowerCase();
        const matchesSearch = searchText.includes(search.trim().toLowerCase());
        const matchesStatus = statusFilter === 'All' || identity.status === statusFilter;
        return matchesSearch && matchesStatus;
      })
    : identities;

  // Filter MFA on the frontend for the current page
  const visibleIdentities = filteredIdentities.filter(identity => {
    if (mfaFilter === 'All') return true;
    return mfaFilter === 'Enabled' ? identity.mfa : !identity.mfa;
  });

  const handleViewDetails = (identity) => {
    // This connects to your IdentityDetails page!
    if (setSelectedIdentity) setSelectedIdentity(identity.rawData);
    setActiveTab('details');
  };

  // ✅ CHANGED 1: Real API Call for Activate/Suspend
  const toggleStatus = async (id, currentStatus, name) => {
    const isActivating = currentStatus === 'Suspended' || currentStatus === 'Pending';
    const newStatus = isActivating ? 'ACTIVE' : 'SUSPENDED';
    
    const actionText = isActivating ? 'activate' : 'suspend';
    const confirmed = window.confirm(`Are you sure you want to ${actionText} ${name}?`);
    if (!confirmed) return;

    const sampleIdentity = identities.find((identity) => identity.id === id && identity.isSample);
    if (sampleIdentity) {
      setIdentities((current) =>
        current.map((identity) =>
          identity.id === id
            ? {
                ...identity,
                status: isActivating ? 'Active' : 'Suspended',
                rawData: { ...identity.rawData, status: newStatus },
              }
            : identity
        )
      );
      return;
    }

    try {
      const response = await fetch(`http://localhost:8080/api/v1/identities/${id}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          status: newStatus,
          reason: `Admin manually ${actionText}d the user via Identity Directory`
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || `Failed to ${actionText} user`);
      }

      // Instantly refresh the table to show the new status
      const currentPage = page;
      setPage(0); 
      setTimeout(() => setPage(currentPage), 10);

    } catch (error) {
      alert(error.message);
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
            <input type="search" value={search} onChange={handleSearchChange} placeholder="Search by name, email or Central ID..." className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <select value={statusFilter} onChange={handleStatusChange} className="px-4 py-2.5 border border-gray-200 rounded-lg text-sm bg-white text-gray-700 outline-none focus:ring-2 focus:ring-blue-500">
            <option value="All">All Status</option>
            <option value="Active">Active</option>
            <option value="Pending">Pending</option>
            <option value="Suspended">Suspended</option>
          </select>
          <select value={mfaFilter} onChange={handleMfaChange} className="px-4 py-2.5 border border-gray-200 rounded-lg text-sm bg-white text-gray-700 outline-none focus:ring-2 focus:ring-blue-500">
            <option value="All">All MFA</option>
            <option value="Enabled">MFA Enabled</option>
            <option value="Disabled">MFA Disabled</option>
          </select>
        </div>

        {identities.some((identity) => identity.isSample) && (
          <div className="mx-5 mb-4 flex items-start gap-3 rounded-lg border border-blue-100 bg-blue-50/50 p-4 text-sm text-blue-900">
            <Info size={18} className="mt-0.5 shrink-0 text-blue-600" />
            <p>
              <span className="font-semibold">Temporary demonstration records.</span>{' '}
              These sample identities are not real backend identities; their actions are local to this UI.
            </p>
          </div>
        )}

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
                <th className="px-5 py-4 font-semibold text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr><td colSpan={7} className="px-5 py-12 text-center text-gray-500">Loading identities...</td></tr>
              ) : visibleIdentities.length === 0 ? (
                <tr><td colSpan={7} className="px-5 py-12 text-center text-gray-500">No identities found matching your search or filters.</td></tr>
              ) : (
                visibleIdentities.map((identity) => (
                  <tr key={identity.id} className="hover:bg-gray-50">
                    <td className="px-5 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center font-semibold text-xs">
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
                    <td className="px-5 py-4 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <button type="button" onClick={() => handleViewDetails(identity)} className="p-2 rounded-lg text-blue-600 hover:bg-blue-50 transition-colors">
                          <Eye size={18} />
                        </button>
                        
                        {/* ✅ CHANGED 2: Passing identity.name to the toggle function */}
                        <button 
                          type="button" 
                          onClick={() => toggleStatus(identity.id, identity.status, identity.name)} 
                          className={`p-2 rounded-lg transition-colors ${identity.status === 'Suspended' || identity.status === 'Pending' ? 'text-green-600 hover:bg-green-50' : 'text-orange-600 hover:bg-orange-50'}`}
                          title={identity.status === 'Suspended' || identity.status === 'Pending' ? 'Activate' : 'Suspend'}
                        >
                          {identity.status === 'Suspended' || identity.status === 'Pending' ? <UserCheck size={18} /> : <Ban size={18} />}
                        </button>
                        
                        <button type="button" onClick={() => deleteIdentity(identity)} className="p-2 rounded-lg text-red-600 hover:bg-red-50 transition-colors">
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
          <p className="text-sm text-gray-500">
            Page {page} of {totalPages}
          </p>
          <div className="flex items-center gap-2">
            <button type="button" disabled={page === 1} onClick={() => setPage(page - 1)} className="p-2 border border-gray-200 rounded-lg disabled:opacity-40 hover:bg-gray-50">
              <ChevronLeft size={17} />
            </button>
            <span className="px-3 py-2 bg-[#0F172A] text-white rounded-lg text-xs font-semibold">{page}</span>
            <button type="button" disabled={page === totalPages} onClick={() => setPage(page + 1)} className="p-2 border border-gray-200 rounded-lg disabled:opacity-40 hover:bg-gray-50">
              <ChevronRight size={17} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}