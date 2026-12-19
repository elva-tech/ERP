import { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Ban,
  Calendar,
  Check,
  Edit2,
  Mail,
  Plus,
  Power,
  Save,
  Shield,
  X,
} from 'lucide-react';

const availableApplications = [
  { id: 'app-001', name: 'ELVA Finance Portal' },
  { id: 'app-002', name: 'ELVA People' },
  { id: 'app-003', name: 'Partner Workspace' },
];

const initialApplicationAccess = [
  {
    applicationId: 'app-001',
    name: 'ELVA Finance Portal',
    status: 'ACTIVE',
    assignedDate: '12 Dec 2026',
  },
  {
    applicationId: 'app-002',
    name: 'ELVA People',
    status: 'PENDING',
    assignedDate: '15 Dec 2026',
  },
];

const accessStatusStyles = {
  ACTIVE: 'bg-green-50 text-green-700',
  PENDING: 'bg-orange-50 text-orange-700',
  REVOKED: 'bg-gray-100 text-gray-600',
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

  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    displayName: identity.displayName || '',
    email: identity.email || '',
  });
  const displayedName = identity.isSample ? formData.displayName : identity.displayName;
  const displayedEmail = identity.isSample ? formData.email : identity.email;
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSave = async () => {
    setLoading(true);
    setError(null);
    try {
      if (identity.isSample) {
        setIsEditing(false);
        return;
      }

      const response = await fetch(`http://localhost:8080/api/v1/identities/${identity.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          displayName: formData.displayName,
          email: formData.email,
          phoneNumber: identity.phoneNumber || null
        }),
      });
      
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message);
      
      
      identity.displayName = result.data.displayName;
      identity.email = result.data.email;
      setIsEditing(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

 
  const formattedDate = new Date(identity.createdAt).toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });

  return (
    <div className="max-w-4xl space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button onClick={() => setActiveTab('directory')} className="p-2 border border-gray-200 rounded-lg hover:bg-gray-50">
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-[#0A192F]">Identity Details</h1>
            <p className="text-gray-500 mt-1">View and manage identity profile</p>
          </div>
        </div>
        
        {!isEditing ? (
          <button onClick={() => setIsEditing(true)} className="flex items-center gap-2 bg-[#0F172A] text-white px-4 py-2 rounded-lg text-sm font-medium hover:opacity-90">
            <Edit2 size={16} /> Edit Profile
          </button>
        ) : (
          <div className="flex gap-2">
            <button onClick={() => setIsEditing(false)} className="flex items-center gap-2 bg-gray-100 text-gray-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-200">
              <X size={16} /> Cancel
            </button>
            <button onClick={handleSave} disabled={loading} className="flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-green-700 disabled:opacity-50">
              <Save size={16} /> {loading ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        )}
      </div>

      {error && <div className="p-4 bg-red-50 text-red-700 rounded-lg">{error}</div>}

      {/* Main Card */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-8">
        <div className="flex items-center gap-6 mb-8">
          <div className="w-20 h-20 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center text-2xl font-bold">
            {displayedName ? displayedName.substring(0, 2).toUpperCase() : 'UN'}
          </div>
          <div>
            <h2 className="text-xl font-bold text-gray-800">{displayedName}</h2>
            <span className={`inline-flex px-3 py-1 rounded-full text-xs font-semibold mt-2 ${identity.status === 'ACTIVE' ? 'bg-green-50 text-green-700' : 'bg-orange-50 text-orange-700'}`}>
              {identity.status}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-8">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-gray-500 uppercase">Display Name</label>
            {isEditing ? (
              <input type="text" value={formData.displayName} onChange={(e) => setFormData({...formData, displayName: e.target.value})} className="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500" />
            ) : (
              <p className="text-gray-800 font-medium">{displayedName}</p>
            )}
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-gray-500 uppercase flex items-center gap-1"><Mail size={14}/> Email Address</label>
            {isEditing ? (
              <input type="email" value={formData.email} onChange={(e) => setFormData({...formData, email: e.target.value})} className="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500" />
            ) : (
              <p className="text-gray-800 font-medium">{displayedEmail}</p>
            )}
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-gray-500 uppercase flex items-center gap-1"><Shield size={14}/> MFA Status</label>
            <p className="text-gray-800 font-medium">{identity.mfaEnabled ? 'Enabled (TOTP)' : 'Not Set'}</p>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-gray-500 uppercase flex items-center gap-1"><Calendar size={14}/> Created On</label>
           
            <p className="text-gray-800 font-medium">{formattedDate}</p>
          </div>
        </div>
      </div>

      <ApplicationAccess
        key={identity.id}
        initialAccess={identity.isSample ? identity.applicationAccess : initialApplicationAccess}
      />
    </div>
  );
}

function ApplicationAccess({ initialAccess }) {
  const [accessRecords, setAccessRecords] = useState(initialAccess);
  const [isAssigning, setIsAssigning] = useState(false);
  const [selectedApplicationIds, setSelectedApplicationIds] = useState([]);
  const [applicationToRevoke, setApplicationToRevoke] = useState(null);
  const assignedApplicationIds = accessRecords.map((record) => record.applicationId);
  const unassignedApplications = availableApplications.filter(
    (application) => !assignedApplicationIds.includes(application.id)
  );

  const toggleApplicationSelection = (applicationId) => {
    setSelectedApplicationIds((current) =>
      current.includes(applicationId)
        ? current.filter((id) => id !== applicationId)
        : [...current, applicationId]
    );
  };

  const assignSelectedApplications = () => {
    const newAssignments = unassignedApplications
      .filter((application) => selectedApplicationIds.includes(application.id))
      .map((application) => ({
        applicationId: application.id,
        name: application.name,
        status: 'PENDING',
        assignedDate: new Date().toLocaleDateString('en-IN', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        }),
      }));

    if (newAssignments.length === 0) return;
    setAccessRecords((current) => [...current, ...newAssignments]);
    setSelectedApplicationIds([]);
    setIsAssigning(false);
  };

  const activateApplication = (applicationId) => {
    setAccessRecords((current) =>
      current.map((record) =>
        record.applicationId === applicationId
          ? { ...record, status: 'ACTIVE' }
          : record
      )
    );
  };

  const confirmRevoke = () => {
    if (!applicationToRevoke) return;
    setAccessRecords((current) =>
      current.map((record) =>
        record.applicationId === applicationToRevoke.applicationId
          ? { ...record, status: 'REVOKED' }
          : record
      )
    );
    setApplicationToRevoke(null);
  };

  return (
    <>
      <section className="bg-white rounded-xl border border-gray-200 shadow-sm p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-gray-800">Application Access</h2>
            <p className="text-sm text-gray-500 mt-1">
              Applications assigned to this identity
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setIsAssigning((current) => !current);
              setSelectedApplicationIds([]);
            }}
            className="flex items-center justify-center gap-2 bg-[#0F172A] text-white px-4 py-2 rounded-lg text-sm font-medium hover:opacity-90"
          >
            <Plus size={16} />
            {isAssigning ? 'Close' : 'Assign Application'}
          </button>
        </div>

        <div className="flex items-start gap-3 rounded-lg border border-blue-100 bg-blue-50/50 p-4 text-sm text-blue-900">
          <Shield size={18} className="mt-0.5 shrink-0 text-blue-600" />
          <p>
            UI demonstration only. Application access actions are local and do not change the identity status.
          </p>
        </div>

        {isAssigning && (
          <div className="rounded-lg border border-gray-200 p-5 space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-gray-800">Available Applications</h3>
              <p className="text-xs text-gray-500 mt-1">
                Select applications to assign. New assignments will start as pending in this demo.
              </p>
            </div>
            {unassignedApplications.length === 0 ? (
              <div className="rounded-lg border border-dashed border-gray-300 bg-gray-50 px-4 py-6 text-center">
                <p className="text-sm font-medium text-gray-700">No applications available</p>
                <p className="text-xs text-gray-500 mt-1">
                  All mock applications have already been assigned.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {unassignedApplications.map((application) => (
                  <label
                    key={application.id}
                    htmlFor={`assign-${application.id}`}
                    className={`flex items-center gap-3 rounded-lg border p-3 cursor-pointer transition-colors ${
                      selectedApplicationIds.includes(application.id)
                        ? 'border-blue-200 bg-blue-50/50'
                        : 'border-gray-200 hover:bg-gray-50'
                    }`}
                  >
                    <input
                      id={`assign-${application.id}`}
                      type="checkbox"
                      checked={selectedApplicationIds.includes(application.id)}
                      onChange={() => toggleApplicationSelection(application.id)}
                      className="h-4 w-4 rounded text-blue-600 focus:ring-blue-500"
                    />
                    <span className="text-sm font-medium text-gray-800">{application.name}</span>
                  </label>
                ))}
              </div>
            )}
            {unassignedApplications.length > 0 && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={assignSelectedApplications}
                  disabled={selectedApplicationIds.length === 0}
                  className="flex items-center gap-2 px-4 py-2 bg-[#0F172A] text-white rounded-lg text-sm font-medium hover:bg-slate-800 disabled:opacity-50"
                >
                  <Check size={16} />
                  Assign Selected
                </button>
              </div>
            )}
          </div>
        )}

        {accessRecords.length === 0 ? (
          <div className="rounded-lg border border-dashed border-gray-300 bg-gray-50 px-4 py-10 text-center">
            <p className="text-sm font-medium text-gray-700">No application access assigned</p>
            <p className="text-xs text-gray-500 mt-1">
              Assign an application to get started.
            </p>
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
                {accessRecords.map((record) => (
                  <tr key={record.applicationId} className="hover:bg-gray-50">
                    <td className="px-5 py-4 font-medium text-gray-800 whitespace-nowrap">
                      {record.name}
                    </td>
                    <td className="px-5 py-4">
                      <span className={`inline-flex px-3 py-1 rounded-full text-xs font-semibold ${accessStatusStyles[record.status]}`}>
                        {record.status}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-gray-600 whitespace-nowrap">
                      {record.assignedDate}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-center gap-2">
                        {record.status !== 'ACTIVE' && (
                          <button
                            type="button"
                            onClick={() => activateApplication(record.applicationId)}
                            className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-green-700 hover:bg-green-50"
                          >
                            <Power size={14} />
                            Activate
                          </button>
                        )}
                        {record.status !== 'REVOKED' && (
                          <button
                            type="button"
                            onClick={() => setApplicationToRevoke(record)}
                            className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                          >
                            <Ban size={14} />
                            Revoke
                          </button>
                        )}
                        {record.status === 'REVOKED' && (
                          <span className="text-xs text-gray-400">No actions</span>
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

      {applicationToRevoke && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="revoke-application-title"
            className="w-full max-w-md rounded-xl bg-white shadow-xl"
          >
            <div className="flex items-start justify-between border-b border-gray-100 p-6">
              <div className="flex items-start gap-3">
                <div className="rounded-full bg-orange-50 p-2 text-orange-600">
                  <AlertTriangle size={20} />
                </div>
                <div>
                  <h3 id="revoke-application-title" className="text-lg font-bold text-gray-800">
                    Revoke application access?
                  </h3>
                  <p className="mt-1 text-sm text-gray-500">
                    This demo changes only the application access status.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setApplicationToRevoke(null)}
                aria-label="Close dialog"
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
              >
                <X size={18} />
              </button>
            </div>
            <div className="p-6">
              <p className="text-sm text-gray-700">
                Revoke access to <span className="font-semibold">{applicationToRevoke.name}</span>?
              </p>
              <p className="mt-2 text-xs text-gray-500">
                The identity’s central status will not be changed.
              </p>
              <div className="mt-6 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setApplicationToRevoke(null)}
                  className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={confirmRevoke}
                  className="px-4 py-2 rounded-lg bg-red-600 text-sm font-medium text-white hover:bg-red-700"
                >
                  Revoke Access
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}