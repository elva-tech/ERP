import { useState, useEffect, useCallback } from 'react';
import {
  AlertTriangle, ArrowLeft, Ban, Calendar, Check, Edit2, Mail, Plus, Power, Save, Shield, X,
} from 'lucide-react';
import { secureRequest } from '../../services/adminAuthApi';

const readJson = async (response) => {
  const text = await response.text();
  if (!text) return {};
  try { return JSON.parse(text); } catch { return { message: text }; }
};

const accessStatusStyles = {
  ACTIVE: 'bg-green-50 text-green-700',
  PENDING: 'bg-orange-50 text-orange-700',
  REVOKED: 'bg-gray-100 text-gray-600',
};

const formatDate = (value, withTime = false) => {
  if (!value) return '-';
  return new Date(value).toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: withTime ? '2-digit' : 'short',
    year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit', hour12: true } : {}),
  });
};

export default function IdentityDetails({ identity, setActiveTab }) {
  if (!identity) {
    return (
      <div className="p-8 text-center text-gray-500">
        No identity selected.
        <button onClick={() => setActiveTab('directory')} className="text-blue-600 underline ml-2">Go back</button>
      </div>
    );
  }
  return <IdentityProfile identity={identity} setActiveTab={setActiveTab} />;
}

function IdentityProfile({ identity, setActiveTab }) {
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    displayName: identity.displayName || '',
    email: identity.email || '',
    phoneNumber: identity.phoneNumber || '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    setFormData({
      displayName: identity.displayName || '',
      email: identity.email || '',
      phoneNumber: identity.phoneNumber || '',
    });
  }, [identity]);

  const handleSave = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await secureRequest(`/identities/${identity.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          displayName: formData.displayName,
          email: formData.email,
          phoneNumber: formData.phoneNumber || null,
        }),
      });
      const result = await readJson(response);
      if (!response.ok || !result.success) {
        throw new Error(result.message || `Failed to save (${response.status})`);
      }
      identity.displayName = result.data.displayName;
      identity.email = result.data.email;
      identity.phoneNumber = result.data.phoneNumber ?? formData.phoneNumber ?? null;
      setFormData({
        displayName: result.data.displayName,
        email: result.data.email,
        phoneNumber: result.data.phoneNumber || '',
      });
      setIsEditing(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const displayedName = identity.displayName;
  const displayedEmail = identity.email;
  const displayedPhone = identity.phoneNumber || '—';

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={() => setActiveTab('directory')}
            className="p-2 border border-gray-200 rounded-lg hover:bg-gray-50"
          >
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-[#0A192F]">Identity Details</h1>
            <p className="text-gray-500 mt-1">View and manage identity profile</p>
          </div>
        </div>

        {!isEditing ? (
          <button
            onClick={() => setIsEditing(true)}
            className="flex items-center gap-2 bg-[#0F172A] text-white px-4 py-2 rounded-lg text-sm font-medium hover:opacity-90"
          >
            <Edit2 size={16} /> Edit Profile
          </button>
        ) : (
          <div className="flex gap-2">
            <button
              onClick={() => {
                setIsEditing(false);
                setFormData({
                  displayName: identity.displayName || '',
                  email: identity.email || '',
                  phoneNumber: identity.phoneNumber || '',
                });
              }}
              className="flex items-center gap-2 bg-gray-100 text-gray-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-200"
            >
              <X size={16} /> Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={loading}
              className="flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-green-700 disabled:opacity-50"
            >
              <Save size={16} /> {loading ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        )}
      </div>

      {error && <div className="p-4 bg-red-50 text-red-700 rounded-lg">{error}</div>}

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-8">
        <div className="flex items-center gap-6 mb-8">
          <div className="w-20 h-20 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center text-2xl font-bold">
            {displayedName ? displayedName.substring(0, 2).toUpperCase() : 'UN'}
          </div>
          <div>
            <h2 className="text-xl font-bold text-gray-800">{displayedName}</h2>
            <span
              className={`inline-flex px-3 py-1 rounded-full text-xs font-semibold mt-2 ${
                identity.status === 'ACTIVE'
                  ? 'bg-green-50 text-green-700'
                  : 'bg-orange-50 text-orange-700'
              }`}
            >
              {identity.status}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-gray-500 uppercase">Display Name</label>
            {isEditing ? (
              <input
                type="text"
                value={formData.displayName}
                onChange={(e) => setFormData({ ...formData, displayName: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
              />
            ) : (
              <p className="text-gray-800 font-medium">{displayedName}</p>
            )}
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-gray-500 uppercase flex items-center gap-1">
              <Mail size={14} /> Email Address
            </label>
            {isEditing ? (
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
              />
            ) : (
              <p className="text-gray-800 font-medium">{displayedEmail}</p>
            )}
          </div>

          {/* NEW: Phone Number field */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-gray-500 uppercase flex items-center gap-1">
              Phone Number
            </label>
            {isEditing ? (
              <input
                type="tel"
                value={formData.phoneNumber}
                onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
                placeholder="+91 98765 43210"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
              />
            ) : (
              <p className="text-gray-800 font-medium">{displayedPhone}</p>
            )}
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-gray-500 uppercase flex items-center gap-1">
              <Shield size={14} /> MFA Status
            </label>
            <p className="text-gray-800 font-medium">
              {identity.mfaEnabled ? 'Enabled (TOTP)' : 'Not Set'}
            </p>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-gray-500 uppercase flex items-center gap-1">
              <Calendar size={14} /> Created On
            </label>
            <p className="text-gray-800 font-medium">{formatDate(identity.createdAt, true)}</p>
          </div>
        </div>
      </div>

      <ApplicationAccess key={identity.id} userId={identity.id} />
    </div>
  );
}

function ApplicationAccess({ userId }) {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const [isAssigning, setIsAssigning] = useState(false);
  const [available, setAvailable] = useState([]);
  const [availableLoading, setAvailableLoading] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [assignError, setAssignError] = useState(null);
  const [assigning, setAssigning] = useState(false);

  const [toRevoke, setToRevoke] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await secureRequest(`/identities/${userId}/applications`, { method: 'GET' });
      const result = await readJson(response);
      if (!response.ok || !result.success) {
        throw new Error(result.message || `Failed to load application access (${response.status})`);
      }
      setRecords(result.data || []);
    } catch (err) {
      setError(err.message);
      setRecords([]);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => { load(); }, [load]);

  const changeStatus = async (record, status) => {
    setBusyId(record.applicationId);
    setError(null);
    try {
      const response = await secureRequest(`/identities/${userId}/applications/${record.applicationId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      const result = await readJson(response);
      if (!response.ok || !result.success) {
        throw new Error(result.message || `Failed to update access (${response.status})`);
      }
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const confirmRevoke = async () => {
    if (!toRevoke) return;
    const record = toRevoke;
    setToRevoke(null);
    await changeStatus(record, 'REVOKED');
  };

  const openAssign = async () => {
    if (isAssigning) {
      setIsAssigning(false);
      return;
    }
    setIsAssigning(true);
    setSelectedIds([]);
    setAssignError(null);
    setAvailableLoading(true);
    try {
      const response = await secureRequest('/admin/applications?activeOnly=true', { method: 'GET' });
      const result = await readJson(response);
      if (!response.ok || !result.success) {
        throw new Error(result.message || `Failed to load applications (${response.status})`);
      }
      const have = new Set(records.map((r) => r.applicationId));
      setAvailable((result.data || []).filter((a) => !have.has(a.id)));
    } catch (err) {
      setAssignError(err.message);
      setAvailable([]);
    } finally {
      setAvailableLoading(false);
    }
  };

  const toggleSelected = (id) =>
    setSelectedIds((current) => (current.includes(id) ? current.filter((x) => x !== id) : [...current, id]));

  const assignSelected = async () => {
    if (selectedIds.length === 0) return;
    setAssigning(true);
    setAssignError(null);
    try {
      const response = await secureRequest(`/identities/${userId}/applications`, {
        method: 'POST',
        body: JSON.stringify({ applicationIds: selectedIds }),
      });
      const result = await readJson(response);
      if (!response.ok || !result.success) {
        throw new Error(result.message || `Failed to assign applications (${response.status})`);
      }
      setIsAssigning(false);
      setSelectedIds([]);
      await load();
    } catch (err) {
      setAssignError(err.message);
    } finally {
      setAssigning(false);
    }
  };

  return (
    <>
      <section className="bg-white rounded-xl border border-gray-200 shadow-sm p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-gray-800">Application Access</h2>
            <p className="text-sm text-gray-500 mt-1">Applications assigned to this identity</p>
          </div>
          <button type="button" onClick={openAssign} className="flex items-center justify-center gap-2 bg-[#0F172A] text-white px-4 py-2 rounded-lg text-sm font-medium hover:opacity-90">
            <Plus size={16} />
            {isAssigning ? 'Close' : 'Assign Application'}
          </button>
        </div>

        <div className="flex items-start gap-3 rounded-lg border border-blue-100 bg-blue-50/50 p-4 text-sm text-blue-900">
          <Shield size={18} className="mt-0.5 shrink-0 text-blue-600" />
          <p>Application access actions do not change the identity's central status.</p>
        </div>

        {error && <div role="alert" className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>}

        {isAssigning && (
          <div className="rounded-lg border border-gray-200 p-5 space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-gray-800">Available Applications</h3>
              <p className="text-xs text-gray-500 mt-1">Select active applications to assign.</p>
            </div>
            {assignError && <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">{assignError}</div>}
            {availableLoading ? (
              <p className="text-sm text-gray-500">Loading...</p>
            ) : available.length === 0 ? (
              <div className="rounded-lg border border-dashed border-gray-300 bg-gray-50 px-4 py-6 text-center">
                <p className="text-sm font-medium text-gray-700">No applications available</p>
                <p className="text-xs text-gray-500 mt-1">All active applications are already assigned.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {available.map((application) => (
                  <label
                    key={application.id}
                    htmlFor={`assign-${application.id}`}
                    className={`flex items-center gap-3 rounded-lg border p-3 cursor-pointer transition-colors ${
                      selectedIds.includes(application.id) ? 'border-blue-200 bg-blue-50/50' : 'border-gray-200 hover:bg-gray-50'
                    }`}
                  >
                    <input id={`assign-${application.id}`} type="checkbox" checked={selectedIds.includes(application.id)} onChange={() => toggleSelected(application.id)} className="h-4 w-4 rounded text-blue-600 focus:ring-blue-500" />
                    <span className="text-sm font-medium text-gray-800">{application.name}</span>
                    <span className="text-xs text-gray-400">{application.code}</span>
                  </label>
                ))}
              </div>
            )}
            {available.length > 0 && (
              <div className="flex justify-end">
                <button type="button" onClick={assignSelected} disabled={selectedIds.length === 0 || assigning} className="flex items-center gap-2 px-4 py-2 bg-[#0F172A] text-white rounded-lg text-sm font-medium hover:bg-slate-800 disabled:opacity-50">
                  <Check size={16} />
                  {assigning ? 'Assigning...' : 'Assign Selected'}
                </button>
              </div>
            )}
          </div>
        )}

        {loading ? (
          <p className="text-sm text-gray-500">Loading application access...</p>
        ) : records.length === 0 ? (
          <div className="rounded-lg border border-dashed border-gray-300 bg-gray-50 px-4 py-10 text-center">
            <p className="text-sm font-medium text-gray-700">No application access assigned</p>
            <p className="text-xs text-gray-500 mt-1">Assign an application to get started.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#F8FAFC] text-gray-600 border-y border-gray-200">
                <tr>
                  <th scope="col" className="px-5 py-4 font-semibold">Application</th>
                  <th scope="col" className="px-5 py-4 font-semibold">Access Status</th>
                  <th scope="col" className="px-5 py-4 font-semibold">Assigned Date</th>
                  <th scope="col" className="px-5 py-4 font-semibold text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {records.map((record) => (
                  <tr key={record.applicationId} className="hover:bg-gray-50">
                    <td className="px-5 py-4 font-medium text-gray-800 whitespace-nowrap">
                      {record.applicationName || 'Unknown application'}
                      {record.applicationCode && <span className="ml-2 text-xs text-gray-400">{record.applicationCode}</span>}
                    </td>
                    <td className="px-5 py-4">
                      <span className={`inline-flex px-3 py-1 rounded-full text-xs font-semibold ${accessStatusStyles[record.status] || 'bg-gray-100 text-gray-600'}`}>
                        {record.status}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-gray-600 whitespace-nowrap">{formatDate(record.assignedAt)}</td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-center gap-2">
                        {record.status !== 'ACTIVE' && (
                          <button type="button" disabled={busyId === record.applicationId} onClick={() => changeStatus(record, 'ACTIVE')} className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-green-700 hover:bg-green-50 disabled:opacity-50">
                            <Power size={14} />
                            Activate
                          </button>
                        )}
                        {record.status !== 'REVOKED' && (
                          <button type="button" disabled={busyId === record.applicationId} onClick={() => setToRevoke(record)} className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50">
                            <Ban size={14} />
                            Revoke
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {toRevoke && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div role="dialog" aria-modal="true" aria-labelledby="revoke-application-title" className="w-full max-w-md rounded-xl bg-white shadow-xl">
            <div className="flex items-start justify-between border-b border-gray-100 p-6">
              <div className="flex items-start gap-3">
                <div className="rounded-full bg-orange-50 p-2 text-orange-600"><AlertTriangle size={20} /></div>
                <div>
                  <h3 id="revoke-application-title" className="text-lg font-bold text-gray-800">Revoke application access?</h3>
                  <p className="mt-1 text-sm text-gray-500">This changes only the application access status.</p>
                </div>
              </div>
              <button type="button" onClick={() => setToRevoke(null)} aria-label="Close dialog" className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"><X size={18} /></button>
            </div>
            <div className="p-6">
              <p className="text-sm text-gray-700">Revoke access to <span className="font-semibold">{toRevoke.applicationName}</span>?</p>
              <p className="mt-2 text-xs text-gray-500">The identity's central status will not be changed.</p>
              <div className="mt-6 flex justify-end gap-3">
                <button type="button" onClick={() => setToRevoke(null)} className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50">Cancel</button>
                <button type="button" onClick={confirmRevoke} className="px-4 py-2 rounded-lg bg-red-600 text-sm font-medium text-white hover:bg-red-700">Revoke Access</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}