import { useState, useEffect } from 'react';
import { ShieldCheck, Lock, AlertCircle } from 'lucide-react';

export default function AcceptInvitation() {
  const token = new URLSearchParams(window.location.search).get('token');

  const [step, setStep] = useState(1); // 1 = Validate, 2 = Set Password, 3 = Success
  const [userData, setUserData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1';
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [mfaEnabled, setMfaEnabled] = useState(false);

  useEffect(() => {
    if (!token) {
      setError('Invalid invitation link. Token is missing.');
      return;
    }
    validateToken();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const validateToken = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE_URL}/invitations/validate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      });
      const data = await res.json().catch(() => null);
      const payload = data?.data ?? data;

      if (res.ok && data?.success !== false && payload) {
        setUserData(payload);
        setStep(2);
      } else {
        setError(data?.message || 'Invitation is invalid or expired.');
      }
    } catch (err) {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleAccept = async (e) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch(`${API_BASE_URL}/invitations/accept`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password, confirmPassword, mfaEnabled }),
      });
      const data = await res.json().catch(() => null);

      if (res.ok && data?.success !== false) {
        setStep(3);
      } else {
        setError(data?.message || 'Failed to accept invitation. The link may have expired.');
      }
    } catch (err) {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (loading && step === 1) {
    return <div className="p-10 text-center">Validating your invitation...</div>;
  }

  if (error && step !== 2) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="bg-white p-8 rounded-xl shadow-md max-w-md w-full text-center">
          <AlertCircle className="mx-auto text-red-500 mb-4" size={48} />
          <h2 className="text-xl font-bold text-gray-800 mb-2">Invalid Invitation</h2>
          <p className="text-gray-600">{error}</p>
        </div>
      </div>
    );
  }

  if (step === 3) {
    const isCentralAdmin =
      String(userData?.userType || '').toUpperCase() === 'CENTRAL_ADMIN';

    
    //const goToLogin = () => {
      //if (isCentralAdmin) {
        //window.location.href = '/';
      //} else {
        //window.location.href = '/erp-login';
      //}
    //};

    const goToLogin = async () => {
      try {
        await fetch(
          `${API_BASE_URL}/auth/clear-session`,
          {
            method: 'POST',
            credentials: 'include',
          }
        );
      } catch (err) {
        // ignore clear-session errors so navigation still works
      }

      if (isCentralAdmin) {
        window.location.href = '/';
      } else {
        window.location.href = '/erp-login';
      }
    };

    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="bg-white p-8 rounded-xl shadow-md max-w-md w-full text-center">
          <ShieldCheck className="mx-auto text-green-500 mb-4" size={48} />
          <h2 className="text-2xl font-bold text-gray-800 mb-2">Account Activated!</h2>
          <p className="text-gray-600 mb-2">
            Your password has been set successfully. You can now log in.
          </p>
          <p className="text-sm text-gray-500 mb-6">
            MFA Status:{' '}
            <span className="font-semibold text-gray-700">
              {mfaEnabled ? 'Enabled' : 'Not Set'}
            </span>
          </p>
          <button
            type="button"
            onClick={goToLogin}
            className="bg-[#0F172A] text-white px-6 py-2 rounded-lg font-medium hover:opacity-90"
          >
            Go to Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <div className="bg-white p-8 rounded-xl shadow-md max-w-md w-full">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-[#0A192F]">Welcome to ELVA IAM</h1>
          <p className="text-gray-500 mt-2">
            Hello {userData?.fullName}, please set your password to activate your account.
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-lg text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleAccept} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              New Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-3 text-gray-400" size={18} />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0F172A] outline-none"
                placeholder="Enter strong password"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Confirm Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-3 text-gray-400" size={18} />
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0F172A] outline-none"
                placeholder="Confirm your password"
              />
            </div>
          </div>

          <div className="flex items-center justify-between rounded-lg border border-gray-200 p-4 bg-gray-50/50">
            <div className="pr-3">
              <label
                htmlFor="mfaEnabled"
                className="block text-sm font-medium text-gray-700 cursor-pointer"
              >
                Enable Multi-Factor Authentication (MFA)
              </label>
              <p className="text-xs text-gray-500 mt-1">
                Use Microsoft Authenticator (TOTP) for additional security.
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer shrink-0">
              <input
                id="mfaEnabled"
                type="checkbox"
                checked={mfaEnabled}
                onChange={(e) => setMfaEnabled(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-200 rounded-full peer peer-focus-visible:ring-2 peer-focus-visible:ring-blue-500 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#0F172A]"></div>
            </label>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#0F172A] text-white py-2 rounded-lg font-medium hover:opacity-90 disabled:opacity-50 mt-4"
          >
            {loading ? 'Activating...' : 'Accept Invitation & Set Password'}
          </button>
        </form>
      </div>
    </div>
  );
}