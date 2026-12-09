import { useState } from 'react';

export default function CreateIdentity({ setActiveTab }) {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    sendInvite: true,
    setPassword: false
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ type: '', text: '' });

    try {
      // 1. Create the Identity (Phase 1 API)
      const createRes = await fetch('http://localhost:8080/api/v1/identities', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          displayName: formData.name,
          email: formData.email,
          phoneNumber: formData.phone
        })
      });

      const createData = await createRes.json();

      if (!createData.success) {
        throw new Error(createData.message || 'Failed to create identity');
      }

      // 2. Send Invitation (Phase 2 API) - If checkbox is ticked
      if (formData.sendInvite) {
        const userId = createData.data.id;
        const inviteRes = await fetch(`http://localhost:8080/api/v1/identities/${userId}/invitations`, {
          method: 'POST'
        });
        const inviteData = await inviteRes.json();
        
        if (!inviteData.success) {
          console.warn("User created, but invitation failed:", inviteData.message);
        }
      }

      setMessage({ type: 'success', text: 'Identity created successfully!' });
      
      // Clear form
      setFormData({ name: '', email: '', phone: '', sendInvite: true, setPassword: false });

      // Wait 2 seconds, then go back to the Directory
      setTimeout(() => {
        setActiveTab('directory');
      }, 2000);

    } catch (error) {
      setMessage({ type: 'error', text: error.message });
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
        {/* Form */}
        <form onSubmit={handleSubmit} className="flex-1 bg-white rounded-xl border border-gray-200 shadow-sm p-8 space-y-6">
          
          {message.text && (
            <div className={`p-4 rounded-lg text-sm font-medium ${message.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
              {message.text}
            </div>
          )}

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

          <div className="space-y-2 pt-2">
            <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
              <input type="checkbox" name="sendInvite" checked={formData.sendInvite} onChange={handleChange} className="w-4 h-4 text-blue-600 rounded" />
              Send invitation email
            </label>
            <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
              <input type="checkbox" name="setPassword" checked={formData.setPassword} onChange={handleChange} className="w-4 h-4 text-blue-600 rounded" />
              Set initial password (optional)
            </label>
          </div>

          <div className="flex gap-3 pt-4">
            <button type="button" onClick={() => setActiveTab('directory')} className="px-6 py-2 border border-gray-300 rounded-lg text-sm font-medium hover:bg-gray-50">
              Cancel
            </button>
            <button type="submit" disabled={loading} className="px-6 py-2 bg-[#0F172A] text-white rounded-lg text-sm font-medium hover:bg-slate-800 disabled:opacity-50">
              {loading ? 'Creating...' : 'Invite User'}
            </button>
          </div>
        </form>

        {/* Right Side Info Box */}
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