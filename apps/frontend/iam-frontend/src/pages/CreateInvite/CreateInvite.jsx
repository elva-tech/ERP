import { useState } from 'react';

const availableApplications = [
  {
    id: 'app-001',
    name: 'ELVA Finance Portal',
    description: 'Finance operations and reporting portal.',
    status: 'Active',
  },
  {
    id: 'app-002',
    name: 'ELVA People',
    description: 'Employee services and people operations.',
    status: 'Active',
  },
  {
    id: 'app-003',
    name: 'Partner Workspace',
    description: 'Workspace for approved external partners.',
    status: 'Inactive',
  },
];

export default function CreateInvite({ setActiveTab }) {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
  });
  const [selectedApplicationIds, setSelectedApplicationIds] = useState([]);
  
  const [sendInvite, setSendInvite] = useState(true);
  const [setPassword, setSetPassword] = useState(false);
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleApplicationSelection = (applicationId) => {
    setSelectedApplicationIds((current) =>
      current.includes(applicationId)
        ? current.filter((id) => id !== applicationId)
        : [...current, applicationId]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      // 1. Create the identity (Phase 1 API)
      const response = await fetch('http://localhost:8080/api/v1/identities', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          displayName: formData.name,
          email: formData.email,
          phoneNumber: formData.phone || null,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Failed to create identity');
      }

      const newUserId = result.data.id;

      // 2. If "Send invitation email" is checked, call the Phase 2 API
      if (sendInvite) {
        const inviteResponse = await fetch(`http://localhost:8080/api/v1/identities/${newUserId}/invitations`, {
          method: 'POST',
        });
        
        if (!inviteResponse.ok) {
          console.warn("User created, but invitation failed to send.");
          // We don't throw an error here because the user was successfully created
        }
      }

      setSuccess(true);
      
      // Redirect back to directory after 1.5 seconds
      setTimeout(() => {
        setActiveTab('directory');
      }, 1500);

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0A192F]">Create / Invite Identity</h1>
        <p className="text-gray-500 mt-1">Add a new user or invite an existing user</p>
      </div>

      <div className="flex gap-6">
        <form onSubmit={handleSubmit} className="flex-1 bg-white rounded-xl border border-gray-200 shadow-sm p-8 space-y-6">
          
          {error && <div className="p-4 bg-red-50 text-red-700 rounded-lg text-sm font-medium">{error}</div>}
          {success && <div className="p-4 bg-green-50 text-green-700 rounded-lg text-sm font-medium">Identity created successfully! Redirecting...</div>}

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Name <span className="text-red-500">*</span></label>
              <input type="text" name="name" required value={formData.name} onChange={handleChange} placeholder="Enter full name" className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email <span className="text-red-500">*</span></label>
              <input type="email" name="email" required value={formData.email} onChange={handleChange} placeholder="user@elva.com" className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Phone (Optional)</label>
              <input type="tel" name="phone" value={formData.phone} onChange={handleChange} placeholder="+91 98765 43210" className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
            </div>
          </div>

          <section aria-labelledby="application-access-heading" className="space-y-4 border-t border-gray-100 pt-5">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 id="application-access-heading" className="text-base font-semibold text-gray-800">
                  Application Access
                </h2>
                <span className="text-xs font-medium text-gray-500">
                  {selectedApplicationIds.length} selected
                </span>
              </div>
              <p className="text-sm text-gray-500 mt-1">
                Choose applications for this identity. This selection is a UI demonstration only.
              </p>
            </div>

            {availableApplications.length === 0 ? (
              <div className="rounded-lg border border-dashed border-gray-300 bg-gray-50 px-4 py-6 text-center">
                <p className="text-sm font-medium text-gray-700">No applications available</p>
                <p className="text-xs text-gray-500 mt-1">
                  Registered applications will appear here when available.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {availableApplications.map((application) => {
                  const isSelected = selectedApplicationIds.includes(application.id);
                  return (
                    <label
                      key={application.id}
                      htmlFor={`application-access-${application.id}`}
                      className={`flex items-start gap-3 rounded-lg border p-4 cursor-pointer transition-colors ${
                        isSelected
                          ? 'border-blue-200 bg-blue-50/50'
                          : 'border-gray-200 hover:bg-gray-50'
                      }`}
                    >
                      <input
                        id={`application-access-${application.id}`}
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => handleApplicationSelection(application.id)}
                        className="mt-0.5 h-4 w-4 rounded text-blue-600 focus:ring-blue-500"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-medium text-gray-800">{application.name}</span>
                          <span
                            className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${
                              application.status === 'Active'
                                ? 'bg-green-50 text-green-700'
                                : 'bg-gray-100 text-gray-600'
                            }`}
                          >
                            {application.status}
                          </span>
                        </span>
                        <span className="mt-1 block text-xs text-gray-500">
                          {application.description}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
            )}

            <div className="rounded-lg bg-gray-50 px-4 py-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                Selected applications
              </p>
              {selectedApplicationIds.length > 0 ? (
                <ul className="mt-2 flex flex-wrap gap-2">
                  {availableApplications
                    .filter((application) => selectedApplicationIds.includes(application.id))
                    .map((application) => (
                      <li
                        key={application.id}
                        className="rounded-full border border-blue-100 bg-white px-3 py-1 text-xs font-medium text-blue-800"
                      >
                        {application.name}
                      </li>
                    ))}
                </ul>
              ) : (
                <p className="mt-1 text-sm text-gray-500">No applications selected yet.</p>
              )}
            </div>
          </section>

          {/* CHECKBOXES */}
          <div className="space-y-2 pt-2">
            <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
              <input type="checkbox" checked={sendInvite} onChange={(e) => setSendInvite(e.target.checked)} className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500" />
              Send invitation email
            </label>
            <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
              <input type="checkbox" checked={setPassword} onChange={(e) => setSetPassword(e.target.checked)} className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500" />
              Set initial password (optional)
            </label>
          </div>

          {/* BUTTONS */}
          <div className="flex gap-3 pt-4 border-t border-gray-100">
            <button type="button" onClick={() => setActiveTab('directory')} className="px-6 py-2 border border-gray-300 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors">
              Cancel
            </button>
            {/* THIS IS THE BUTTON THAT TRIGGERS THE CODE */}
            <button type="submit" disabled={loading} className="px-6 py-2 bg-[#0F172A] text-white rounded-lg text-sm font-medium hover:bg-slate-800 disabled:opacity-50 transition-colors">
              {loading ? 'Creating...' : 'Invite User'}
            </button>
          </div>
        </form>

        {/* Right Info Box */}
        <div className="w-80 bg-blue-50/50 rounded-xl p-6 border border-blue-100 h-fit">
          <h3 className="text-sm font-semibold text-gray-800 flex items-center gap-2 mb-2">
            <span className="w-5 h-5 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-xs">i</span>
            Before creating...
          </h3>
          <p className="text-xs text-gray-600 mb-4">We will check if the email already has an ELVA identity to avoid duplicates.</p>
          <button type="button" className="px-4 py-2 bg-white border border-gray-300 rounded-lg text-xs font-semibold text-gray-700 hover:bg-gray-50">
            Check Now
          </button>
        </div>
      </div>
    </div>
  );
}