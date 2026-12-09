import { useState } from 'react';

export default function CreateInvite({ setActiveTab }) {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
  });
  
  const [sendInvite, setSendInvite] = useState(true);
  const [setPassword, setSetPassword] = useState(false);
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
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