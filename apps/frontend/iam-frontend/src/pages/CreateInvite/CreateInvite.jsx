import { useState, useEffect, useCallback } from 'react';
import { Info, Check, RefreshCw, AlertCircle, Shield } from 'lucide-react';
import { secureRequest } from '../../services/adminAuthApi';

const readJson = async (response) => {
  const text = await response.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    return { message: text };
  }
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function CreateInvite({ setActiveTab }) {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    sendInvite: true,
    userType: 'APPLICATION_USER', // 'APPLICATION_USER' | 'CENTRAL_ADMIN'
  });

  const [checking, setChecking] = useState(false);
  const [checkMessage, setCheckMessage] = useState('');
  const [checkError, setCheckError] = useState('');
  const [existingIdentity, setExistingIdentity] = useState(null);
  const [checkedEmail, setCheckedEmail] = useState('');

  const [applications, setApplications] = useState([]);
  const [appsLoading, setAppsLoading] = useState(true);
  const [appsError, setAppsError] = useState('');
  const [selectedAppIds, setSelectedAppIds] = useState([]);

  const [loading, setLoading] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [createdIdentityId, setCreatedIdentityId] = useState(null);
  const [applicationsAssigned, setApplicationsAssigned] = useState(false);
  const [invitationSent, setInvitationSent] = useState(false);
  const [roleAssigned, setRoleAssigned] = useState(false);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const loadApplications = useCallback(async () => {
    setAppsLoading(true);
    setAppsError('');
    try {
      const response = await secureRequest('/admin/applications?activeOnly=true', {
        method: 'GET',
      });
      const result = await readJson(response);
      if (!response.ok || !result.success) {
        throw new Error(result.message || `Failed to load applications (${response.status})`);
      }
      const raw = result.data;
      const list = Array.isArray(raw) ? raw : (raw?.content || []);
      setApplications(list);
    } catch (err) {
      setAppsError(err.message || 'Authentication required');
      setApplications([]);
    } finally {
      setAppsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadApplications();
  }, [loadApplications]);

  const toggleApp = (appId) => {
    setSelectedAppIds((current) =>
      current.includes(appId)
        ? current.filter((id) => id !== appId)
        : [...current, appId]
    );
  };

  const handleCheckNow = async () => {
    setCheckError('');
    setCheckMessage('');
    setExistingIdentity(null);

    const trimmed = formData.email.trim();
    if (!EMAIL_RE.test(trimmed)) {
      setCheckError('Enter a valid email address to check.');
      return;
    }

    setChecking(true);
    try {
      const response = await secureRequest(
        `/identities/search?query=${encodeURIComponent(trimmed)}`,
        { method: 'GET' }
      );
      const result = await readJson(response);
      if (!response.ok || !result.success) {
        throw new Error(result.message || `Identity search failed (${response.status})`);
      }
      const raw = result.data;
      const list = Array.isArray(raw) ? raw : (raw?.content || []);
      const match = list.find(
        (item) => (item.email || '').trim().toLowerCase() === trimmed.toLowerCase()
      );
      setCheckedEmail(trimmed.toLowerCase());
      if (match) {
        setExistingIdentity(match);
        setCheckMessage('This email address is already associated with an ELVA identity.');
      } else {
        setCheckMessage(
          'No existing ELVA identity found. You can proceed with creating a new identity.'
        );
      }
    } catch (err) {
      setCheckError(err.message || 'Unable to check identity.');
    } finally {
      setChecking(false);
    }
  };

  const isExistingBlocked =
    existingIdentity &&
    (existingIdentity.status === 'ACTIVE' ||
      existingIdentity.status === 'SUSPENDED' ||
      existingIdentity.status === 'DELETED');

  const assignRoleIfNeeded = async (userId) => {
    if (formData.userType !== 'CENTRAL_ADMIN' || roleAssigned) return;
    const roleRes = await secureRequest(`/admin/identities/${userId}/roles/central-admin`, {
      method: 'POST',
    });
    const roleJson = await readJson(roleRes);
    if (!roleRes.ok || !roleJson.success) {
      throw new Error(roleJson.message || `Failed to assign Central Admin role (${roleRes.status})`);
    }
    setRoleAssigned(true);
  };

  const assignAndInvite = async (userId, alreadyAssigned, alreadyInvited) => {
    // 0. Assign Central Admin role if selected
    await assignRoleIfNeeded(userId);

    // 1. Save selected applications
    if (selectedAppIds.length > 0 && !alreadyAssigned) {
      const assignRes = await secureRequest(`/identities/${userId}/applications`, {
        method: 'POST',
        body: JSON.stringify({ applicationIds: selectedAppIds }),
      });
      const assignJson = await readJson(assignRes);
      if (!assignRes.ok || !assignJson.success) {
        throw new Error(
          assignJson.message || `Application assignment failed (${assignRes.status})`
        );
      }
      setApplicationsAssigned(true);
    }

    // 2. Send invitation
    let invitationStatus = '';
    if (formData.sendInvite && !alreadyInvited) {
      const invRes = await secureRequest(`/identities/${userId}/invitations`, {
        method: 'POST',
        body: JSON.stringify({ deliveryMethod: 'EMAIL' }),
      });
      const invJson = await readJson(invRes);
      if (!invRes.ok || !invJson.success) {
        throw new Error(invJson.message || `Invitation failed (${invRes.status})`);
      }
      invitationStatus = invJson.data?.status || 'SENT';
      setInvitationSent(true);
    }

    return invitationStatus;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    setSuccessMessage('');

    const trimmedName = formData.name.trim();
    const trimmedEmail = formData.email.trim();
    const trimmedPhone = formData.phone.trim();

    if (!trimmedName) {
      setSubmitError('Please enter the full name.');
      return;
    }
    if (!EMAIL_RE.test(trimmedEmail)) {
      setSubmitError('Please enter a valid email address.');
      return;
    }
    if (formData.userType === 'APPLICATION_USER' && selectedAppIds.length === 0) {
      setSubmitError('Select at least one application for an Application User.');
      return;
    }

    setLoading(true);
    try {
      let userId = createdIdentityId;

      if (!userId) {
        if (existingIdentity && checkedEmail === trimmedEmail.toLowerCase()) {
          if (isExistingBlocked) {
            throw new Error(
              `An identity with status ${existingIdentity.status} already exists for this email.`
            );
          }
          userId = existingIdentity.id;
        } else {
          const createRes = await secureRequest('/identities', {
            method: 'POST',
            body: JSON.stringify({
              fullName: trimmedName,
              displayName: trimmedName,
              email: trimmedEmail,
              phoneNumber: trimmedPhone || null,
            }),
          });
          const createJson = await readJson(createRes);
          if (!createRes.ok || !createJson.success) {
            throw new Error(
              createJson.message || `Failed to create identity (${createRes.status})`
            );
          }
          userId = createJson.data?.id;
          if (!userId) {
            throw new Error('Identity created but no user ID was returned.');
          }
          setCreatedIdentityId(userId);
        }
      }

      const invitationStatus = await assignAndInvite(
        userId,
        applicationsAssigned,
        invitationSent
      );

      const roleNote = formData.userType === 'CENTRAL_ADMIN' ? ' [Central Admin]' : '';
      if (formData.sendInvite) {
        setSuccessMessage(
          `Identity ready${roleNote}. Invitation status: ${invitationStatus || 'SENT'}`
        );
      } else {
        setSuccessMessage(
          `Identity created successfully${roleNote}. Invitation email was not sent.`
        );
      }

      setFormData({
        name: '',
        email: '',
        phone: '',
        sendInvite: true,
        userType: 'APPLICATION_USER',
      });

      setTimeout(() => {
        setActiveTab('directory');
      }, 2000);
    } catch (err) {
      setSubmitError(err.message || 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };
  
  const handleRetry = async () => {
    if (!createdIdentityId) return;
    setSubmitError('');
    setSuccessMessage('');
    setLoading(true);
    try {
      const invitationStatus = await assignAndInvite(
        createdIdentityId,
        applicationsAssigned,
        invitationSent
      );
      if (formData.sendInvite) {
        setSuccessMessage(
          `Identity ready. Invitation status: ${invitationStatus || 'SENT'}`
        );
      } else {
        setSuccessMessage('Application access updated successfully.');
      }
    } catch (err) {
      setSubmitError(err.message || 'Retry failed.');
    } finally {
      setLoading(false);
    }
  };

  const selectedApps = applications.filter((app) =>
    selectedAppIds.includes(app.id)
  );

  return (
    <div className="max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0A192F]">Create / Invite Identity</h1>
        <p className="text-gray-500 mt-1">Add a new user or invite an existing user</p>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        <form
          onSubmit={handleSubmit}
          className="flex-1 bg-white rounded-xl border border-gray-200 shadow-sm p-8 space-y-6"
        >
          {submitError && (
            <div
              role="alert"
              className="p-4 rounded-lg bg-red-50 text-red-700 text-sm font-medium flex items-start gap-2"
            >
              <AlertCircle size={18} className="shrink-0 mt-0.5" />
              <div>
                <p>{submitError}</p>
                {createdIdentityId && (
                  <button
                    type="button"
                    onClick={handleRetry}
                    className="mt-2 inline-flex items-center gap-1 text-blue-600 underline font-medium"
                  >
                    <RefreshCw size={14} /> Retry role / application assignment / invitation
                  </button>
                )}
              </div>
            </div>
          )}

          {successMessage && (
            <div
              role="status"
              className="p-4 rounded-lg bg-green-50 text-green-700 text-sm font-medium flex items-center justify-between"
            >
              <span className="flex items-center gap-2">
                <Check size={16} /> {successMessage}
              </span>
              <button
                type="button"
                onClick={() => setActiveTab('directory')}
                className="underline font-medium text-green-800"
              >
                Go to Directory
              </button>
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="name"
                required
                value={formData.name}
                onChange={handleChange}
                placeholder="Enter full name"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Email <span className="text-red-500">*</span>
              </label>
              <input
                type="email"
                name="email"
                required
                value={formData.email}
                onChange={handleChange}
                placeholder="user@elva.com"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Phone (Optional)
              </label>
              <input
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                placeholder="+91 98765 43210"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>
          </div>

          {/* User Type selection (NEW per ELVA_IAM_Login_Flow.docx) */}
          <div className="pt-2 border-t border-gray-100 space-y-3">
            <div>
              <h3 className="text-base font-semibold text-gray-800">IAM User Type</h3>
              <p className="text-xs text-gray-500">
                Both types are maintained as identities in IAM. Central Admin can access the IAM Dashboard; Application Users can access only assigned applications.
              </p>
            </div>

            <div className="space-y-2">
              <label className={`flex items-start gap-3 rounded-lg border p-3 cursor-pointer ${
                formData.userType === 'APPLICATION_USER'
                  ? 'border-blue-200 bg-blue-50/50'
                  : 'border-gray-200 hover:bg-gray-50'
              }`}>
                <input
                  type="radio"
                  name="userType"
                  value="APPLICATION_USER"
                  checked={formData.userType === 'APPLICATION_USER'}
                  onChange={handleChange}
                  className="h-4 w-4 mt-1 text-blue-600"
                />
                <div>
                  <span className="text-sm font-medium text-gray-800">Application User</span>
                  <p className="text-xs text-gray-500">
                    Accesses ERP/PMS/CMS via OAuth2 SSO using assigned Application Access. Cannot access IAM administration screens.
                  </p>
                </div>
              </label>

              <label className={`flex items-start gap-3 rounded-lg border p-3 cursor-pointer ${
                formData.userType === 'CENTRAL_ADMIN'
                  ? 'border-blue-200 bg-blue-50/50'
                  : 'border-gray-200 hover:bg-gray-50'
              }`}>
                <input
                  type="radio"
                  name="userType"
                  value="CENTRAL_ADMIN"
                  checked={formData.userType === 'CENTRAL_ADMIN'}
                  onChange={handleChange}
                  className="h-4 w-4 mt-1 text-blue-600"
                />
                <div>
                  <span className="text-sm font-medium text-gray-800 flex items-center gap-1">
                    <Shield size={14} /> Central Admin
                  </span>
                  <p className="text-xs text-gray-500">
                    Assigns CENTRAL_ADMIN role. Can log into IAM administration dashboard and manage identities, applications and security policies.
                  </p>
                </div>
              </label>
            </div>

            {formData.userType === 'CENTRAL_ADMIN' && (
              <div className="rounded-lg border border-orange-200 bg-orange-50 p-3 text-xs text-orange-800">
                Central Admin role will be assigned after identity creation. Application Access below is optional for Central Admin.
              </div>
            )}
          </div>

          {/* Application Access */}
          <div className="pt-2 border-t border-gray-100 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-gray-800">Application Access</h3>
                <p className="text-xs text-gray-500">{selectedAppIds.length} selected</p>
              </div>
            </div>
            <p className="text-sm text-gray-600">Choose the applications this identity can use.</p>

            {appsLoading ? (
              <p className="text-sm text-gray-500">Loading applications...</p>
            ) : appsError ? (
              <div className="text-sm text-red-600 flex items-center gap-2">
                <span>{appsError}</span>
                <button
                  type="button"
                  onClick={loadApplications}
                  className="inline-flex items-center gap-1 text-blue-600 underline"
                >
                  <RefreshCw size={14} /> Retry
                </button>
              </div>
            ) : applications.length === 0 ? (
              <div className="rounded-lg border border-dashed border-gray-300 bg-gray-50 px-4 py-6 text-center text-sm text-gray-500">
                No active applications registered yet.
              </div>
            ) : (
              <div className="space-y-2">
                {applications.map((app) => (
                  <label
                    key={app.id}
                    className={`flex items-center gap-3 rounded-lg border p-3 cursor-pointer ${
                      selectedAppIds.includes(app.id)
                        ? 'border-blue-200 bg-blue-50/50'
                        : 'border-gray-200 hover:bg-gray-50'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={selectedAppIds.includes(app.id)}
                      onChange={() => toggleApp(app.id)}
                      className="h-4 w-4 rounded text-blue-600"
                    />
                    <span className="text-sm font-medium text-gray-800">{app.name}</span>
                    {app.code && <span className="text-xs text-gray-400">{app.code}</span>}
                  </label>
                ))}
              </div>
            )}

            <div className="rounded-lg bg-gray-50 border border-gray-200 p-4">
              <p className="text-xs font-semibold text-gray-500 uppercase mb-2">Selected Applications</p>
              {selectedApps.length === 0 ? (
                <p className="text-sm text-gray-500">No applications selected yet.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {selectedApps.map((app) => (
                    <span
                      key={app.id}
                      className="inline-flex items-center gap-2 rounded-full bg-white border border-gray-200 px-3 py-1 text-xs font-medium text-gray-700"
                    >
                      {app.name}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="space-y-2 pt-2">
            <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
              <input
                type="checkbox"
                name="sendInvite"
                checked={formData.sendInvite}
                onChange={handleChange}
                className="w-4 h-4 text-blue-600 rounded"
              />
              Send invitation email
            </label>
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={() => setActiveTab('directory')}
              className="px-6 py-2 border border-gray-300 rounded-lg text-sm font-medium hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || isExistingBlocked}
              className="px-6 py-2 bg-[#0F172A] text-white rounded-lg text-sm font-medium hover:bg-slate-800 disabled:opacity-50"
            >
              {loading ? 'Processing...' : 'Invite User'}
            </button>
          </div>
        </form>

        {/* Right Side Check Now panel */}
        <div className="w-full lg:w-80 bg-[#EFF6FF] rounded-xl p-6 border border-blue-100 h-fit space-y-4">
          <div className="flex items-start gap-2">
            <Info size={18} className="text-blue-600 mt-0.5 shrink-0" />
            <div>
              <h3 className="text-sm font-semibold text-gray-800">Before creating...</h3>
              <p className="text-xs text-gray-600 mt-1">
                We will check if the email already has an ELVA identity to avoid duplicates.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleCheckNow}
            disabled={checking}
            className="px-4 py-2 bg-white border border-gray-300 rounded-lg text-xs font-semibold text-gray-700 hover:bg-gray-50"
          >
            {checking ? 'Checking...' : 'Check Now'}
          </button>

          {checkError && <p className="text-xs text-red-600">{checkError}</p>}
          {checkMessage && <p className="text-xs text-gray-700">{checkMessage}</p>}

          {existingIdentity && (
            <div className="rounded-lg bg-white border border-gray-200 p-3 space-y-1 text-xs">
              <p className="font-semibold text-gray-800">
                {existingIdentity.displayName || existingIdentity.fullName}
              </p>
              <p className="text-gray-600">{existingIdentity.email}</p>
              <p className="text-gray-500">Status: {existingIdentity.status}</p>
              {existingIdentity.status === 'ACTIVE' && (
                <p className="text-orange-700 mt-2">
                  This identity is already ACTIVE. Do not create another identity.
                </p>
              )}
              {existingIdentity.status === 'PENDING_ACTIVATION' && (
                <p className="text-blue-700 mt-2">
                  Pending identity found. You can reuse this existing UUID to send/resend invitation.
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}