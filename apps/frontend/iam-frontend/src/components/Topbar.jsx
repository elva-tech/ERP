import { useState } from 'react';
import { Bell, ChevronDown, LogOut } from 'lucide-react';
export default function Topbar({ activeTab, onLogout, loggingOut }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const getTitle = () => {
    switch (activeTab) {
      case 'dashboard': return 'Dashboard';
      case 'auth': return 'Authentication & Security';
      case 'create': return 'Create / Invite';
      case 'directory': return 'Identity Directory';
      case 'applications': return 'Applications';
      case 'sessions': return 'Sessions';
      case 'audit': return 'Security Audit';
      case 'details': return 'Identity Details';
      default: return 'Identity & Access Management';
    }
  };
  return (
    <header className="h-[72px] bg-white border-b border-gray-200 flex items-center justify-between px-8 shadow-sm">
      <div>
        <h2 className="text-xl font-bold text-gray-800">{getTitle()}</h2>
      </div>
      <div className="flex items-center gap-6">
        <button type="button" aria-label="Notifications" className="text-gray-400 hover:text-gray-600 transition-colors">
          <Bell size={22} />
        </button>
        <div className="relative">
          <button type="button" onClick={() => setMenuOpen(!menuOpen)} aria-expanded={menuOpen} className="flex items-center gap-3 cursor-pointer">
            <div className="w-9 h-9 rounded-full bg-[#0F172A] text-white flex items-center justify-center font-bold text-sm shadow-sm">
              CA
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-semibold text-gray-700 leading-tight">Central Admin</span>
            </div>
            <ChevronDown size={16} className="text-gray-400" />
          </button>
          {menuOpen && (
            <div className="absolute right-0 top-full mt-3 w-44 bg-white border border-gray-200 rounded-lg shadow-lg z-50">
              <button type="button" onClick={onLogout} disabled={loggingOut} className="w-full flex items-center gap-3 px-4 py-3 text-sm text-red-600 hover:bg-gray-50 rounded-lg disabled:opacity-50">
                <LogOut size={17} />
                {loggingOut ? 'Signing out...' : 'Sign Out'}
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}