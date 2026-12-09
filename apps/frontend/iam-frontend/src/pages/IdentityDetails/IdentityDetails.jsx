import { useState } from 'react';
import { ArrowLeft, Edit2, Save, X, Shield, Mail, Calendar } from 'lucide-react';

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
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSave = async () => {
    setLoading(true);
    setError(null);
    try {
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
            {identity.displayName ? identity.displayName.substring(0, 2).toUpperCase() : 'UN'}
          </div>
          <div>
            <h2 className="text-xl font-bold text-gray-800">{identity.displayName}</h2>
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
              <p className="text-gray-800 font-medium">{identity.displayName}</p>
            )}
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-gray-500 uppercase flex items-center gap-1"><Mail size={14}/> Email Address</label>
            {isEditing ? (
              <input type="email" value={formData.email} onChange={(e) => setFormData({...formData, email: e.target.value})} className="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500" />
            ) : (
              <p className="text-gray-800 font-medium">{identity.email}</p>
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
    </div>
  );
}