import { useState, useEffect, useCallback } from 'react';
import {
  AlertTriangle, ArrowLeft, Ban, Check, Copy, Edit2, ExternalLink,
  Eye, Plus, Search, X, RefreshCw,
} from 'lucide-react';
import { secureRequest } from '../../services/adminAuthApi';

const readJson = async (response) => {
  const text = await response.text();
  if (!text) return {};
  try { return JSON.parse(text); } catch { return { message: text }; }
};

const emptyForm = {
  clientName: '',
  applicationCode: '',
  description: '',
  applicationUrl: '',
  applicationType: 'CONFIDENTIAL',
  redirectUris: '',
  postLogoutRedirectUris: '',
  scopes: 'openid,profile,email',
  authorizationGrantTypes: 'authorization_code,refresh_token',
  requireProofKey: true,
  clientAuthenticationMethod: 'client_secret_basic',
  accessTokenValidityMinutes: 15,
  refreshTokenValidityDays: 7,
  enabled: true,
};

const APP_CODE_RE = /^[A-Za-z][A-Za-z0-9_]{1,49}$/;

function isValidRedirectUri(uri) {
  if (!uri) return false;
  try {
    const u = new URL(uri);
    if (u.protocol === 'https:') return true;
    if (u.protocol === 'http:' && (u.hostname === 'localhost' || u.hostname === '127.0.0.1')) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

function isApplicationActive(app) {
  if (!app) return false;
  if (typeof app.enabled === 'boolean') return app.enabled;
  const raw = app.status ?? app.clientStatus ?? app.applicationStatus;
  if (typeof raw === 'string' && raw.trim() !== '') {
    return raw.trim().toUpperCase() === 'ACTIVE';
  }
  return true;
}

function formatDate(value) {
  if (!value) return '—';
  try {
    return new Date(value).toLocaleDateString('en-GB', {
      day: '2-digit', month: 'short', year: 'numeric',
    });
  } catch {
    return '—';
  }
}

function StatusBadge({ status }) {
  const active = String(status || '').toUpperCase() === 'ACTIVE';
  return (
    <span className={`inline-flex px-3 py-1 rounded-full text-xs font-semibold ${
      active ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-600'
    }`}>
      {active ? 'Active' : 'Inactive'}
    </span>
  );
}

function ApplicationForm({ application, onCancel, onSave }) {
  const [formData, setFormData] = useState(() => {
    if (!application) return emptyForm;
    return {
      clientName: application.clientName || application.name || '',
      applicationCode: application.applicationCode || application.code || '',
      description: application.description || '',
      applicationUrl: application.applicationUrl || '',
      applicationType: application.clientType || application.applicationType || 'CONFIDENTIAL',
      redirectUris: Array.isArray(application.redirectUris)
        ? application.redirectUris.join(', ')
        : (application.redirectUri || ''),
      postLogoutRedirectUris: Array.isArray(application.postLogoutRedirectUris)
        ? application.postLogoutRedirectUris.join(', ')
        : '',
      scopes: Array.isArray(application.allowedScopes)
        ? application.allowedScopes.join(',')
        : Array.isArray(application.scopes)
          ? application.scopes.join(',')
          : (application.scope || 'openid,profile,email'),
      authorizationGrantTypes: Array.isArray(application.authorizationGrantTypes)
        ? application.authorizationGrantTypes.join(',')
        : 'authorization_code,refresh_token',
      requireProofKey: application.requirePkce ?? application.requireProofKey ?? true,
      clientAuthenticationMethod: application.clientAuthenticationMethod ||
        (application.applicationType === 'PUBLIC' || application.clientType === 'PUBLIC'
          ? 'none' : 'client_secret_basic'),
      accessTokenValidityMinutes: application.accessTokenValidityMinutes || 15,
      refreshTokenValidityDays: application.refreshTokenValidityDays || 7,
      enabled: application.enabled ?? true,
    };
  });

  const [formError, setFormError] = useState('');

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormError('');
    setFormData((current) => ({
      ...current,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setFormError('');

    if (!APP_CODE_RE.test(formData.applicationCode.trim())) {
      setFormError('Application code must be 2-50 characters: letters, digits and underscores, starting with a letter.');
      return;
    }

    const redirects = formData.redirectUris.split(',').map((s) => s.trim()).filter(Boolean);
    if (redirects.length === 0) {
      setFormError('At least one Redirect URI is required.');
      return;
    }
    const invalid = redirects.find((uri) => !isValidRedirectUri(uri));
    if (invalid) {
      setFormError(`Invalid Redirect URI: "${invalid}". Use https://... or http://localhost / http://127.0.0.1.`);
      return;
    }

    const accessMin = Number(formData.accessTokenValidityMinutes);
    const refreshDays = Number(formData.refreshTokenValidityDays);
    if (!Number.isInteger(accessMin) || accessMin <= 0) {
      setFormError('Access Token Validity Minutes must be a positive whole number.');
      return;
    }
    if (!Number.isInteger(refreshDays) || refreshDays <= 0) {
      setFormError('Refresh Token Validity Days must be a positive whole number.');
      return;
    }
    if (!formData.applicationUrl.trim()) {
      setFormError('Application URL is required.');
      return;
    }

    onSave(formData);
  };

  const authMethod = formData.applicationType === 'PUBLIC' ? 'none' : 'client_secret_basic';

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex items-center gap-4">
        <button type="button" onClick={onCancel} aria-label="Back to applications"
          className="p-2 border border-gray-200 rounded-lg hover:bg-gray-50">
          <ArrowLeft size={20} />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-[#0A192F]">
            {application ? 'Edit Application' : 'Register Application'}
          </h1>
          <p className="text-gray-500 mt-1">
            {application ? 'Update the application information' : 'Add an application to ELVA IAM'}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-gray-200 shadow-sm p-8 space-y-6">
        {formError && (
          <div role="alert" className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">
            {formError}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Application Name <span className="text-red-500">*</span>
            </label>
            <input name="clientName" required value={formData.clientName} onChange={handleChange}
              placeholder="ELVA ERP"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Application Code <span className="text-red-500">*</span>
            </label>
            <input name="applicationCode" required value={formData.applicationCode} onChange={handleChange}
              placeholder="ELVA_ERP"
              pattern="[A-Za-z][A-Za-z0-9_]{1,49}"
              title="2-50 characters: letters, digits and underscores, starting with a letter"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea name="description" rows={2} value={formData.description} onChange={handleChange}
              placeholder="Briefly describe this application"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Application URL <span className="text-red-500">*</span>
            </label>
            <input name="applicationUrl"type="url" required value={formData.applicationUrl} onChange={handleChange} placeholder="https://erp.elva.com"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Application Type</label>
            <select name="applicationType" value={formData.applicationType} onChange={handleChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-white">
              <option value="CONFIDENTIAL">Confidential</option>
              <option value="PUBLIC">Public</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Redirect URI(s) <span className="text-red-500">*</span>
            </label>
            <input name="redirectUris" required value={formData.redirectUris} onChange={handleChange}
              placeholder={`${import.meta.env.VITE_FRONTEND_URL || 'http://localhost:5173'}/ or https://erp.elva.com/callback (comma separated)`}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Post Logout Redirect URI(s)</label>
            <input name="postLogoutRedirectUris" value={formData.postLogoutRedirectUris} onChange={handleChange}
              placeholder="https://erp.elva.com/logout"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Allowed Scopes</label>
            <input name="scopes" value={formData.scopes} onChange={handleChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Authorization Grant Types</label>
            <input name="authorizationGrantTypes" value={formData.authorizationGrantTypes} onChange={handleChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
          </div>

          {/* NEW: token configuration inputs per spec */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Access Token Validity (Minutes)</label>
            <input name="accessTokenValidityMinutes" type="number" min={1} required
              value={formData.accessTokenValidityMinutes} onChange={handleChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Refresh Token Validity (Days)</label>
            <input name="refreshTokenValidityDays" type="number" min={1} required
              value={formData.refreshTokenValidityDays} onChange={handleChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Client Authentication Method</label>
            <input type="text" readOnly value={authMethod}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-50 text-sm text-gray-600" />
          </div>

          <div className="flex items-center gap-3 pt-6">
            <input id="pkce" name="requireProofKey" type="checkbox" checked={formData.requireProofKey}
              onChange={handleChange} className="h-4 w-4 rounded text-blue-600" />
            <label htmlFor="pkce" className="text-sm text-gray-700">Require PKCE (S256)</label>
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
          <button type="button" onClick={onCancel}
            className="px-6 py-2 border border-gray-300 rounded-lg text-sm font-medium hover:bg-gray-50">
            Cancel
          </button>
          <button type="submit"
            className="px-6 py-2 bg-[#0F172A] text-white rounded-lg text-sm font-medium hover:bg-slate-800">
            {application ? 'Save Changes' : 'Register Application'}
          </button>
        </div>
      </form>
    </div>
  );
}

export default function Applications() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeView, setActiveView] = useState('list');
  const [selectedClientId, setSelectedClientId] = useState(null);
  const [selectedApplication, setSelectedApplication] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [applicationToDeactivate, setApplicationToDeactivate] = useState(null);
  const [notice, setNotice] = useState('');
  const [successDetails, setSuccessDetails] = useState(null);
  const [copiedField, setCopiedField] = useState('');

  const loadApplications = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await secureRequest('/admin/clients', { method: 'GET' });
      const result = await readJson(response);
      if (!response.ok || !result.success) {
        throw new Error(result.message || `Failed to load applications (${response.status})`);
      }
      const raw = result.data;
      const list = Array.isArray(raw) ? raw : (raw?.content || raw?.clients || []);
      setApplications(list);
    } catch (err) {
      setError(err.message || 'Unable to load applications.');
      setApplications([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadApplications(); }, [loadApplications]);

  const openDetails = async (application) => {
    const clientId = application.clientId || application.id;
    setSelectedClientId(clientId);
    setSelectedApplication(application);
    setActiveView('details');
    try {
      const response = await secureRequest(`/admin/clients/${encodeURIComponent(clientId)}`, { method: 'GET' });
      const result = await readJson(response);
      if (response.ok && result.success && result.data) {
        setSelectedApplication(result.data);
      }
    } catch {
      // keep list item
    }
  };

  const buildPayload = (formData) => {
    const scopes = formData.scopes.split(',').map((s) => s.trim()).filter(Boolean);
    const allowedScopes = scopes.length > 0 ? scopes : ['openid', 'profile', 'email'];

    return {
      clientName: formData.clientName.trim(),
      clientType: formData.applicationType,
      redirectUris: formData.redirectUris.split(',').map((s) => s.trim()).filter(Boolean),
      allowedScopes,
      accessTokenValidityMinutes: Number(formData.accessTokenValidityMinutes) || 15,
      refreshTokenValidityDays: Number(formData.refreshTokenValidityDays) || 7,
      requirePkce: true,
      enabled: true,
      applicationCode: formData.applicationCode.trim(),
      description: formData.description.trim() || null,
      applicationUrl: formData.applicationUrl.trim() || null,
      postLogoutRedirectUris: formData.postLogoutRedirectUris.split(',').map((s) => s.trim()).filter(Boolean),
    };
  };

  const saveApplication = async (formData) => {
    setError('');
    setNotice('');
    setSuccessDetails(null);

    try {
      const isEdit = Boolean(selectedClientId);
      const payload = buildPayload(formData);
      let response;

      if (isEdit) {
        response = await secureRequest(`/admin/clients/${encodeURIComponent(selectedClientId)}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        response = await secureRequest('/admin/clients', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }

      const result = await readJson(response);
      if (!response.ok || !result.success) {
        throw new Error(result.message || `Save failed (${response.status})`);
      }

      const saved = result.data || {};
      setSuccessDetails({
        message: isEdit ? 'Application saved successfully.' : 'Application registered successfully.',
        clientId: saved.clientId || selectedClientId || null,
        clientSecret: isEdit ? null : (saved.clientSecret || null),
      });

      await loadApplications();
      setActiveView('list');
    } catch (err) {
      setError(err.message || 'Unable to save application.');
    }
  };

  const confirmDeactivation = async () => {
    if (!applicationToDeactivate) return;
    const clientId = applicationToDeactivate.clientId || applicationToDeactivate.id;
    setApplicationToDeactivate(null);
    setError('');
    setNotice('');
    try {
      const response = await secureRequest(`/admin/clients/${encodeURIComponent(clientId)}`, {
        method: 'DELETE',
      });
      const result = await readJson(response);
      if (!response.ok || (result.success === false)) {
        throw new Error(result.message || `Deactivation failed (${response.status})`);
      }
      setNotice('Application deactivated successfully.');
      await loadApplications();
    } catch (err) {
      setError(err.message || 'Unable to deactivate application.');
    }
  };

  const copyToClipboard = async (label, value) => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(label);
      setTimeout(() => setCopiedField(''), 2000);
    } catch { /* ignore */ }
  };

  const visibleApplications = applications.filter((app) => {
    const name = app.clientName || app.name || '';
    const code = app.applicationCode || app.clientId || app.id || '';
    const desc = app.description || '';
    const matchesSearch = `${name} ${code} ${desc}`.toLowerCase().includes(searchTerm.trim().toLowerCase());
    const active = isApplicationActive(app);
    const statusLabel = active ? 'Active' : 'Inactive';
    const matchesStatus = statusFilter === 'All' || statusFilter === statusLabel;
    return matchesSearch && matchesStatus;
  });

  if (activeView === 'register' || activeView === 'edit') {
    return (
      <ApplicationForm
        key={`${activeView}-${selectedClientId || 'new'}`}
        application={activeView === 'edit' ? selectedApplication : null}
        onCancel={() => setActiveView(selectedApplication ? 'details' : 'list')}
        onSave={saveApplication}
      />
    );
  }

  if (activeView === 'details' && selectedApplication) {
    const clientId = selectedApplication.clientId || selectedApplication.id;
    const clientType = selectedApplication.clientType || selectedApplication.applicationType || 'CONFIDENTIAL';
    const authMethod = clientType === 'PUBLIC' ? 'none' : 'client_secret_basic';
    const active = isApplicationActive(selectedApplication);

    return (
      <div className="max-w-4xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-4">
            <button onClick={() => setActiveView('list')} aria-label="Back to applications"
              className="p-2 border border-gray-200 rounded-lg hover:bg-gray-50">
              <ArrowLeft size={20} />
            </button>
            <div>
              <h1 className="text-2xl font-bold text-[#0A192F]">Application Details</h1>
              <p className="text-gray-500 mt-1">View and manage registered application information</p>
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={() => setActiveView('edit')}
              className="flex items-center gap-2 bg-[#0F172A] text-white px-4 py-2 rounded-lg text-sm font-medium">
              <Edit2 size={16} /> Edit
            </button>
            <button onClick={() => setApplicationToDeactivate(selectedApplication)}
              className="flex items-center gap-2 bg-[#0F172A] text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-slate-800">
              <Ban size={16} /> Deactivate
            </button>
          </div>
        </div>

        {error && <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>}
        {notice && <div className="p-3 bg-green-50 text-green-700 rounded-lg text-sm">{notice}</div>}

        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-8 space-y-4">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase">Application</p>
              <h2 className="text-xl font-bold text-gray-800 mt-1">
                {selectedApplication.clientName || selectedApplication.name}
              </h2>
              <p className="text-sm text-gray-500 mt-1">{clientId}</p>
            </div>
            <StatusBadge status={active ? 'ACTIVE' : 'INACTIVE'} />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase">Application Code</p>
              <p className="text-gray-800 mt-1">{selectedApplication.applicationCode || '—'}</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase">Application URL</p>
              <p className="text-gray-800 mt-1 break-all">{selectedApplication.applicationUrl || '—'}</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase">Client Type</p>
              <p className="text-gray-800 mt-1">{clientType}</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase">Authentication Method</p>
              <p className="text-gray-800 mt-1">{authMethod}</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase">Redirect URIs</p>
              <p className="text-gray-800 mt-1 break-all">
                {Array.isArray(selectedApplication.redirectUris)
                  ? selectedApplication.redirectUris.join(', ')
                  : (selectedApplication.redirectUri || '—')}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase">Post Logout Redirect URIs</p>
              <p className="text-gray-800 mt-1 break-all">
                {Array.isArray(selectedApplication.postLogoutRedirectUris)
                  ? selectedApplication.postLogoutRedirectUris.join(', ')
                  : '—'}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase">Scopes</p>
              <p className="text-gray-800 mt-1">
                {Array.isArray(selectedApplication.allowedScopes)
                  ? selectedApplication.allowedScopes.join(', ')
                  : Array.isArray(selectedApplication.scopes)
                    ? selectedApplication.scopes.join(', ')
                    : (selectedApplication.scope || '—')}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase">Grant Types</p>
              <p className="text-gray-800 mt-1">
                {Array.isArray(selectedApplication.authorizationGrantTypes)
                  ? selectedApplication.authorizationGrantTypes.join(', ')
                  : '—'}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase">Access Token Validity</p>
              <p className="text-gray-800 mt-1">
                {selectedApplication.accessTokenValidityMinutes
                  ? `${selectedApplication.accessTokenValidityMinutes} minutes`
                  : '—'}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase">Refresh Token Validity</p>
              <p className="text-gray-800 mt-1">
                {selectedApplication.refreshTokenValidityDays
                  ? `${selectedApplication.refreshTokenValidityDays} days`
                  : '—'}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase">PKCE Required</p>
              <p className="text-gray-800 mt-1">
                {(selectedApplication.requirePkce ?? selectedApplication.requireProofKey) ? 'Yes' : 'No'}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase">Created On</p>
              <p className="text-gray-800 mt-1">{formatDate(selectedApplication.createdAt)}</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase">Updated On</p>
              <p className="text-gray-800 mt-1">{formatDate(selectedApplication.updatedAt)}</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0A192F]">Applications</h1>
          <p className="text-gray-500 mt-1">Register and manage applications connected to ELVA IAM</p>
        </div>
        <button
          onClick={() => {
            setSelectedClientId(null);
            setSelectedApplication(null);
            setError('');
            setSuccessDetails(null);
            setActiveView('register');
          }}
          className="flex items-center justify-center gap-2 bg-[#0F172A] text-white px-5 py-3 rounded-lg text-sm font-semibold hover:opacity-90"
        >
          <Plus size={18} /> Register Application
        </button>
      </div>

      {successDetails && (
        <div className="rounded-xl border border-green-200 bg-green-50 p-5 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="rounded-full bg-green-100 p-2 text-green-700"><Check size={20} /></div>
              <div>
                <h3 className="text-base font-bold text-green-800">{successDetails.message}</h3>
                {successDetails.clientId && (
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-green-900">
                    <span className="font-medium">Client ID:</span>
                    <code className="rounded bg-white border border-green-200 px-2 py-1 text-xs">{successDetails.clientId}</code>
                    <button type="button" onClick={() => copyToClipboard('clientId', successDetails.clientId)}
                      className="inline-flex items-center gap-1 rounded border border-green-300 bg-white px-2 py-1 text-xs font-medium text-green-800 hover:bg-green-100">
                      <Copy size={12} /> {copiedField === 'clientId' ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                )}
                {successDetails.clientSecret && (
                  <div className="mt-2 rounded-lg border border-orange-200 bg-orange-50 p-3 text-sm text-orange-900">
                    <p className="font-semibold">Client Secret (shown once — copy and store securely):</p>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <code className="rounded bg-white border border-orange-200 px-2 py-1 text-xs break-all">{successDetails.clientSecret}</code>
                      <button type="button" onClick={() => copyToClipboard('clientSecret', successDetails.clientSecret)}
                        className="inline-flex items-center gap-1 rounded border border-orange-300 bg-white px-2 py-1 text-xs font-medium text-orange-800 hover:bg-orange-100">
                        <Copy size={12} /> {copiedField === 'clientSecret' ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
            <button type="button" onClick={() => setSuccessDetails(null)} aria-label="Dismiss"
              className="rounded-lg p-1 text-green-700 hover:bg-green-100"><X size={18} /></button>
          </div>
        </div>
      )}

      {error && (
        <div className="p-4 bg-red-50 text-red-700 rounded-lg text-sm flex items-center gap-3">
          <span>{error}</span>
          <button onClick={loadApplications} className="inline-flex items-center gap-1 underline">
            <RefreshCw size={14} /> Retry
          </button>
        </div>
      )}
      {notice && <div className="p-4 bg-green-50 text-green-700 rounded-lg text-sm">{notice}</div>}

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="p-5 flex flex-col lg:flex-row gap-3">
          <div className="relative flex-1">
            <Search size={19} className="absolute left-3 top-3 text-gray-400" />
            <input type="search" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by application name or ID..."
              className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-2.5 border border-gray-200 rounded-lg text-sm bg-white text-gray-700">
            <option value="All">All Status</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#F8FAFC] text-gray-600 border-y border-gray-200">
              <tr>
                <th className="px-5 py-4 font-semibold">Application</th>
                <th className="px-5 py-4 font-semibold">Client ID</th>
                <th className="px-5 py-4 font-semibold">Client Type</th>
                <th className="px-5 py-4 font-semibold">Auth Method</th>
                <th className="px-5 py-4 font-semibold">Application URL</th>
                <th className="px-5 py-4 font-semibold">Status</th>
                <th className="px-5 py-4 font-semibold">Created On</th>
                <th className="px-5 py-4 font-semibold text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr><td colSpan={8} className="px-5 py-12 text-center text-gray-500">Loading applications...</td></tr>
              ) : visibleApplications.length === 0 ? (
                <tr><td colSpan={8} className="px-5 py-12 text-center text-gray-500">No applications have been registered yet.</td></tr>
              ) : (
                visibleApplications.map((app) => {
                  const clientId = app.clientId || app.id;
                  const active = isApplicationActive(app);
                  const clientType = app.clientType || 'CONFIDENTIAL';
                  const authMethod = clientType === 'PUBLIC' ? 'none' : 'client_secret_basic';

                  return (
                    <tr key={clientId} className="hover:bg-gray-50">
                      <td className="px-5 py-4">
                        <button onClick={() => openDetails(app)} className="text-left font-medium text-gray-800 hover:text-blue-600">
                          {app.clientName || app.name}
                        </button>
                        <p className="text-xs text-gray-500 mt-1">
                          {app.applicationCode || ''} {app.description ? `— ${app.description}` : ''}
                        </p>
                      </td>
                      <td className="px-5 py-4 text-gray-600 whitespace-nowrap">{clientId}</td>
                      <td className="px-5 py-4 text-gray-600 whitespace-nowrap">{clientType}</td>
                      <td className="px-5 py-4 text-gray-600 whitespace-nowrap">{authMethod}</td>
                      <td className="px-5 py-4 text-gray-600">
                        {app.applicationUrl ? (
                          <a href={app.applicationUrl} target="_blank" rel="noreferrer"
                            className="text-blue-600 hover:underline inline-flex items-center gap-1">
                            {app.applicationUrl} <ExternalLink size={13} />
                          </a>
                        ) : '—'}
                      </td>
                      <td className="px-5 py-4"><StatusBadge status={active ? 'ACTIVE' : 'INACTIVE'} /></td>
                      <td className="px-5 py-4 text-gray-600 whitespace-nowrap">{formatDate(app.createdAt)}</td>
                      <td className="px-5 py-4">
                        <div className="flex items-center justify-center gap-2">
                          <button type="button" onClick={() => openDetails(app)} title="View details"
                            className="p-2 rounded-lg text-[#0F172A] hover:bg-slate-100 transition-colors">
                            <Eye size={18} />
                          </button>
                          <button type="button"
                            onClick={() => {
                              setSelectedClientId(clientId);
                              setSelectedApplication(app);
                              setError('');
                              setSuccessDetails(null);
                              setActiveView('edit');
                            }}
                            title="Edit application"
                            className="p-2 rounded-lg text-gray-600 hover:bg-gray-100 transition-colors">
                            <Edit2 size={18} />
                          </button>
                          <button type="button" onClick={() => setApplicationToDeactivate(app)}
                            title="Deactivate application"
                            className={`p-2 rounded-lg transition-colors ${
                              active ? 'text-orange-600 hover:bg-orange-50' : 'text-gray-300 cursor-not-allowed'
                            }`}
                            disabled={!active}>
                            <Ban size={18} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {applicationToDeactivate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-xl bg-white shadow-xl">
            <div className="flex items-start justify-between border-b border-gray-100 p-6">
              <div className="flex items-start gap-3">
                <div className="rounded-full bg-orange-50 p-2 text-orange-600"><AlertTriangle size={20} /></div>
                <div>
                  <h2 className="text-lg font-bold text-gray-800">Deactivate application?</h2>
                  <p className="mt-1 text-sm text-gray-500">
                    The application will no longer be allowed to initiate new authentication flows.
                  </p>
                </div>
              </div>
              <button onClick={() => setApplicationToDeactivate(null)} aria-label="Close dialog"
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600">
                <X size={18} />
              </button>
            </div>
            <div className="p-6">
              <p className="text-sm text-gray-700">
                Deactivate <span className="font-semibold">{applicationToDeactivate.clientName || applicationToDeactivate.name}</span>?
              </p>
              <p className="mt-2 text-xs text-gray-500">
                Existing tokens/consents handling follows the existing client lifecycle behavior.
              </p>
              <div className="mt-6 flex justify-end gap-3">
                <button onClick={() => setApplicationToDeactivate(null)}
                  className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50">
                  Cancel
                </button>
                <button onClick={confirmDeactivation}
                  className="px-4 py-2 rounded-lg bg-[#0F172A] text-sm font-medium text-white hover:bg-slate-800">
                  Deactivate
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}