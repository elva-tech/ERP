import { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Edit2,
  ExternalLink,
  Info,
  Plus,
  Power,
  Search,
  X,
} from 'lucide-react';

const initialApplications = [
  {
    id: 'APP-001',
    name: 'ELVA Finance Portal',
    description: 'Finance operations and reporting portal.',
    applicationUrl: 'https://finance.elva.example',
    redirectUri: 'https://finance.elva.example/callback',
    status: 'Active',
    createdOn: '12 Dec 2026',
  },
  {
    id: 'APP-002',
    name: 'ELVA People',
    description: 'Employee services and people operations.',
    applicationUrl: 'https://people.elva.example',
    redirectUri: 'https://people.elva.example/auth/callback',
    status: 'Active',
    createdOn: '08 Dec 2026',
  },
  {
    id: 'APP-003',
    name: 'Partner Workspace',
    description: 'Workspace for approved external partners.',
    applicationUrl: 'https://partners.elva.example',
    redirectUri: 'https://partners.elva.example/sign-in',
    status: 'Inactive',
    createdOn: '02 Dec 2026',
  },
];

const statusStyles = {
  Active: 'bg-green-50 text-green-700',
  Inactive: 'bg-gray-100 text-gray-600',
};

const emptyForm = {
  name: '',
  description: '',
  applicationUrl: '',
  redirectUri: '',
};

function StatusBadge({ status }) {
  return (
    <span className={`inline-flex px-3 py-1 rounded-full text-xs font-semibold ${statusStyles[status]}`}>
      {status}
    </span>
  );
}

function ApplicationForm({ application, onCancel, onSave }) {
  const [formData, setFormData] = useState(application || emptyForm);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    onSave(formData);
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={onCancel}
          aria-label="Back to applications"
          className="p-2 border border-gray-200 rounded-lg hover:bg-gray-50"
        >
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
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="md:col-span-2">
            <label htmlFor="application-name" className="block text-sm font-medium text-gray-700 mb-1">
              Application Name <span className="text-red-500">*</span>
            </label>
            <input
              id="application-name"
              name="name"
              type="text"
              required
              value={formData.name}
              onChange={handleChange}
              placeholder="Enter application name"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="application-description" className="block text-sm font-medium text-gray-700 mb-1">
              Description
            </label>
            <textarea
              id="application-description"
              name="description"
              rows={3}
              value={formData.description}
              onChange={handleChange}
              placeholder="Briefly describe this application"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none resize-y"
            />
          </div>

          <div>
            <label htmlFor="application-url" className="block text-sm font-medium text-gray-700 mb-1">
              Application URL
            </label>
            <input
              id="application-url"
              name="applicationUrl"
              type="url"
              value={formData.applicationUrl}
              onChange={handleChange}
              placeholder="https://app.example.com"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>

          <div>
            <label htmlFor="application-redirect-uri" className="block text-sm font-medium text-gray-700 mb-1">
              Redirect URI
            </label>
            <input
              id="application-redirect-uri"
              name="redirectUri"
              type="url"
              value={formData.redirectUri}
              onChange={handleChange}
              placeholder="https://app.example.com/callback"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-4 border-t border-gray-100">
          <button
            type="button"
            onClick={onCancel}
            className="px-6 py-2 border border-gray-300 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="flex items-center justify-center gap-2 px-6 py-2 bg-[#0F172A] text-white rounded-lg text-sm font-medium hover:bg-slate-800 transition-colors"
          >
            <Check size={16} />
            {application ? 'Save Changes' : 'Register Application'}
          </button>
        </div>
      </form>
    </div>
  );
}

export default function Applications() {
  const [applications, setApplications] = useState(initialApplications);
  const [activeView, setActiveView] = useState('list');
  const [selectedApplicationId, setSelectedApplicationId] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [applicationToDeactivate, setApplicationToDeactivate] = useState(null);
  const [notice, setNotice] = useState('');

  const selectedApplication = applications.find(
    (application) => application.id === selectedApplicationId
  );

  const visibleApplications = applications.filter((application) => {
    const matchesSearch = `${application.name} ${application.id} ${application.description}`
      .toLowerCase()
      .includes(searchTerm.trim().toLowerCase());
    const matchesStatus = statusFilter === 'All' || application.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const openNewApplication = () => {
    setSelectedApplicationId(null);
    setActiveView('register');
  };

  const openApplication = (application, view) => {
    setSelectedApplicationId(application.id);
    setActiveView(view);
  };

  const saveApplication = (formData) => {
    if (selectedApplication) {
      setApplications((current) =>
        current.map((application) =>
          application.id === selectedApplication.id
            ? { ...application, ...formData }
            : application
        )
      );
      setNotice('Application changes saved in this UI demo.');
    } else {
      const nextId = `APP-${String(applications.length + 1).padStart(3, '0')}`;
      setApplications((current) => [
        {
          ...formData,
          id: nextId,
          status: 'Active',
          createdOn: new Date().toLocaleDateString('en-GB', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
          }),
        },
        ...current,
      ]);
      setNotice('Application registered in this UI demo.');
    }
    setActiveView('list');
  };

  const confirmDeactivation = () => {
    if (!applicationToDeactivate) return;
    setApplications((current) =>
      current.map((application) =>
        application.id === applicationToDeactivate.id
          ? { ...application, status: 'Inactive' }
          : application
      )
    );
    setNotice('Application deactivated in this UI demo only; no backend operation was made.');
    setApplicationToDeactivate(null);
  };

  const toggleApplicationStatus = (application) => {
    if (application.status === 'Active') {
      setApplicationToDeactivate(application);
      return;
    }
    setApplications((current) =>
      current.map((item) =>
        item.id === application.id ? { ...item, status: 'Active' } : item
      )
    );
    setNotice('Application activated in this UI demo only; no backend operation was made.');
  };

  if (activeView === 'register' || activeView === 'edit') {
    return (
      <ApplicationForm
        key={`${activeView}-${selectedApplicationId || 'new'}`}
        application={activeView === 'edit' ? selectedApplication : null}
        onCancel={() => setActiveView(selectedApplication ? 'details' : 'list')}
        onSave={saveApplication}
      />
    );
  }

  if (activeView === 'details' && selectedApplication) {
    return (
      <div className="max-w-4xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setActiveView('list')}
              aria-label="Back to applications"
              className="p-2 border border-gray-200 rounded-lg hover:bg-gray-50"
            >
              <ArrowLeft size={20} />
            </button>
            <div>
              <h1 className="text-2xl font-bold text-[#0A192F]">Application Details</h1>
              <p className="text-gray-500 mt-1">View and manage registered application information</p>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setActiveView('edit')}
              className="flex items-center gap-2 bg-[#0F172A] text-white px-4 py-2 rounded-lg text-sm font-medium hover:opacity-90"
            >
              <Edit2 size={16} /> Edit
            </button>
            <button
              type="button"
              onClick={() => toggleApplicationStatus(selectedApplication)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                selectedApplication.status === 'Active'
                  ? 'bg-red-50 text-red-600 hover:bg-red-100'
                  : 'bg-green-50 text-green-700 hover:bg-green-100'
              }`}
            >
              <Power size={16} />
              {selectedApplication.status === 'Active' ? 'Deactivate' : 'Activate'}
            </button>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-8">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Application</p>
              <h2 className="text-xl font-bold text-gray-800 mt-1">{selectedApplication.name}</h2>
              <p className="text-sm text-gray-500 mt-1">{selectedApplication.id}</p>
            </div>
            <StatusBadge status={selectedApplication.status} />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
            <div className="md:col-span-2 space-y-1">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Description</p>
              <p className="text-gray-800">{selectedApplication.description || 'No description provided.'}</p>
            </div>
            <div className="space-y-1">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Application URL</p>
              {selectedApplication.applicationUrl ? (
                <a
                  href={selectedApplication.applicationUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-blue-600 hover:text-blue-700 break-all"
                >
                  {selectedApplication.applicationUrl} <ExternalLink size={14} />
                </a>
              ) : (
                <p className="text-gray-500">Not provided</p>
              )}
            </div>
            <div className="space-y-1">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Redirect URI</p>
              <p className="text-gray-800 break-all">{selectedApplication.redirectUri || 'Not provided'}</p>
            </div>
            <div className="space-y-1">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Application ID</p>
              <p className="text-gray-800 font-medium">{selectedApplication.id}</p>
            </div>
            <div className="space-y-1">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Registered On</p>
              <p className="text-gray-800">{selectedApplication.createdOn}</p>
            </div>
          </div>
        </div>

        <DemoNotice />
        {notice && <NoticeMessage message={notice} />}
        {applicationToDeactivate && (
          <DeactivateDialog
            application={applicationToDeactivate}
            onCancel={() => setApplicationToDeactivate(null)}
            onConfirm={confirmDeactivation}
          />
        )}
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
          type="button"
          onClick={openNewApplication}
          className="flex items-center justify-center gap-2 bg-[#0F172A] text-white px-5 py-3 rounded-lg text-sm font-semibold hover:opacity-90"
        >
          <Plus size={18} /> Register Application
        </button>
      </div>

      <DemoNotice />
      {notice && <NoticeMessage message={notice} />}

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="p-5 flex flex-col lg:flex-row gap-3">
          <div className="relative flex-1">
            <Search size={19} className="absolute left-3 top-3 text-gray-400" />
            <input
              type="search"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Search by application name or ID..."
              aria-label="Search applications"
              className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            aria-label="Filter by application status"
            className="px-4 py-2.5 border border-gray-200 rounded-lg text-sm bg-white text-gray-700 outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="All">All Status</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#F8FAFC] text-gray-600 border-y border-gray-200">
              <tr>
                <th scope="col" className="px-5 py-4 font-semibold">Application</th>
                <th scope="col" className="px-5 py-4 font-semibold">Application ID</th>
                <th scope="col" className="px-5 py-4 font-semibold">Application URL</th>
                <th scope="col" className="px-5 py-4 font-semibold">Registered On</th>
                <th scope="col" className="px-5 py-4 font-semibold">Status</th>
                <th scope="col" className="px-5 py-4 font-semibold text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {visibleApplications.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-gray-500">
                    No applications found matching your search or filters.
                  </td>
                </tr>
              ) : (
                visibleApplications.map((application) => (
                  <tr key={application.id} className="hover:bg-gray-50">
                    <td className="px-5 py-4 min-w-56">
                      <button
                        type="button"
                        onClick={() => openApplication(application, 'details')}
                        className="text-left font-medium text-gray-800 hover:text-blue-600"
                      >
                        {application.name}
                      </button>
                      <p className="text-xs text-gray-500 mt-1">{application.description}</p>
                    </td>
                    <td className="px-5 py-4 text-gray-600 whitespace-nowrap">{application.id}</td>
                    <td className="px-5 py-4 text-gray-600 min-w-48">
                      {application.applicationUrl || '—'}
                    </td>
                    <td className="px-5 py-4 text-gray-600 whitespace-nowrap">{application.createdOn}</td>
                    <td className="px-5 py-4"><StatusBadge status={application.status} /></td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          type="button"
                          onClick={() => openApplication(application, 'details')}
                          aria-label={`View ${application.name}`}
                          title="View details"
                          className="p-2 rounded-lg text-blue-600 hover:bg-blue-50 transition-colors"
                        >
                          <Info size={18} />
                        </button>
                        <button
                          type="button"
                          onClick={() => openApplication(application, 'edit')}
                          aria-label={`Edit ${application.name}`}
                          title="Edit application"
                          className="p-2 rounded-lg text-gray-600 hover:bg-gray-100 transition-colors"
                        >
                          <Edit2 size={18} />
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleApplicationStatus(application)}
                          aria-label={`${application.status === 'Active' ? 'Deactivate' : 'Activate'} ${application.name}`}
                          title={application.status === 'Active' ? 'Deactivate application' : 'Activate application'}
                          className={`p-2 rounded-lg transition-colors ${
                            application.status === 'Active'
                              ? 'text-orange-600 hover:bg-orange-50'
                              : 'text-green-600 hover:bg-green-50'
                          }`}
                        >
                          <Power size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between px-5 py-4 border-t border-gray-200">
          <p className="text-sm text-gray-500">
            Showing {visibleApplications.length} of {applications.length} applications
          </p>
        </div>
      </div>

      {applicationToDeactivate && (
        <DeactivateDialog
          application={applicationToDeactivate}
          onCancel={() => setApplicationToDeactivate(null)}
          onConfirm={confirmDeactivation}
        />
      )}
    </div>
  );
}

function DemoNotice() {
  return (
    <div className="flex items-start gap-3 rounded-lg border border-blue-100 bg-blue-50/50 p-4 text-sm text-blue-900">
      <Info size={18} className="mt-0.5 shrink-0 text-blue-600" />
      <p>
        UI demonstration only. Changes are held in page state and are not sent to or saved by a backend.
      </p>
    </div>
  );
}

function NoticeMessage({ message }) {
  return (
    <div role="status" className="flex items-start gap-3 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-800">
      <Check size={18} className="mt-0.5 shrink-0" />
      <p>{message}</p>
    </div>
  );
}

function DeactivateDialog({ application, onCancel, onConfirm }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="deactivate-application-title"
        className="w-full max-w-md rounded-xl bg-white shadow-xl"
      >
        <div className="flex items-start justify-between border-b border-gray-100 p-6">
          <div className="flex items-start gap-3">
            <div className="rounded-full bg-orange-50 p-2 text-orange-600">
              <AlertTriangle size={20} />
            </div>
            <div>
              <h2 id="deactivate-application-title" className="text-lg font-bold text-gray-800">
                Deactivate application?
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                This is a UI demonstration and will not update a backend.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close dialog"
            className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
          >
            <X size={18} />
          </button>
        </div>
        <div className="p-6">
          <p className="text-sm text-gray-700">
            Deactivate <span className="font-semibold">{application.name}</span>?
          </p>
          <p className="mt-2 text-xs text-gray-500">
            Its status will change only in this page’s temporary UI state.
          </p>
          <div className="mt-6 flex justify-end gap-3">
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={onConfirm}
              className="px-4 py-2 rounded-lg bg-red-600 text-sm font-medium text-white hover:bg-red-700"
            >
              Deactivate
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
