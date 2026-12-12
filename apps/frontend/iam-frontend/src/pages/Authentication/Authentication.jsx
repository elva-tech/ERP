import { useEffect, useState, useRef } from 'react';
import { ShieldCheck } from 'lucide-react';
import {
  getPasswordPolicy,
  updatePasswordPolicy,
  getMfaPolicy,
  updateMfaPolicy,
  getSessionPolicy,
  updateSessionPolicy,
} from '../../services/authenticationApi';
const MFA_POLICY_OPTIONS = [
  { value: 'OPTIONAL', label: 'Optional' },
  { value: 'MANDATORY', label: 'Mandatory' },
  { value: 'DISABLED', label: 'Disabled' },
];
const MFA_POLICY_MESSAGES = {
  OPTIONAL: 'MFA is available but not mandatory.',
  MANDATORY: 'MFA is required for all users.',
  DISABLED: 'MFA is currently disabled.',
};
export default function Authentication() {
  const [activeTab, setActiveTab] = useState('password');
  const [passwordRetry, setPasswordRetry] = useState(0);
  const [mfaRetry, setMfaRetry] = useState(0);
  const [sessionRetry, setSessionRetry] = useState(0);
  const [passwordPolicy, setPasswordPolicy] = useState(null);
  const [savedPasswordPolicy, setSavedPasswordPolicy] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [mfaPolicy, setMfaPolicy] = useState(null);
  const [savedMfaPolicy, setSavedMfaPolicy] = useState(null);
  const [mfaLoading, setMfaLoading] = useState(true);
  const [mfaSaving, setMfaSaving] = useState(false);
  const [mfaError, setMfaError] = useState('');
  const [mfaSuccess, setMfaSuccess] = useState('');
  const [mfaLoadFailed, setMfaLoadFailed] = useState(false);
  const [sessionPolicy, setSessionPolicy] = useState(null);
  const [sessionLoading, setSessionLoading] = useState(true);
  const [sessionError, setSessionError] = useState('');
  const [savedSessionPolicy, setSavedSessionPolicy] = useState(null);
  const [sessionSaving, setSessionSaving] = useState(false);
  const [sessionSuccess, setSessionSuccess] = useState('');
  const passwordSaveLock = useRef(false);
  const sessionSaveLock = useRef(false);
  const mfaSaveLock = useRef(false);
  useEffect(() => {
    const controller = new AbortController();
    async function loadPasswordPolicy() {
      try {
        setLoading(true);
        setErrorMessage('');
        const data = await getPasswordPolicy(controller.signal);
        if (!controller.signal.aborted) {
          setPasswordPolicy({ ...data });
          setSavedPasswordPolicy({ ...data });
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setErrorMessage(error.message || 'Failed to load password policy.');
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }
    loadPasswordPolicy();
    return () => controller.abort();
  }, [passwordRetry]);
  useEffect(() => {
    const controller = new AbortController();
    async function loadMfaPolicy() {
      try {
        setMfaLoading(true);
        setMfaError('');
        setMfaLoadFailed(false);
        const data = await getMfaPolicy(controller.signal);
        if (!Array.isArray(data.allowedMethods)) {
          throw new Error('Invalid MFA methods received.');
        }
        if (!controller.signal.aborted) {
          setMfaPolicy({
            ...data,
            allowedMethods: [...data.allowedMethods],
          });
          setSavedMfaPolicy({
            ...data,
            allowedMethods: [...data.allowedMethods],
          });
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setMfaLoadFailed(true);
          setMfaError(error.message || 'Failed to load MFA policy.');
        }
      } finally {
        if (!controller.signal.aborted) {
          setMfaLoading(false);
        }
      }
    }
    loadMfaPolicy();
    return () => controller.abort();
  }, [mfaRetry]);
  useEffect(() => {
    if (activeTab !== 'session') {
      return;
    }
    const controller = new AbortController();
    async function loadSessionPolicy() {
      try {
        setSessionLoading(true);
        setSessionError('');
        const data = await getSessionPolicy(controller.signal);
        if (!controller.signal.aborted) {
          setSessionPolicy({ ...data });
          setSavedSessionPolicy({ ...data });
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setSessionPolicy(null);
          setSavedSessionPolicy(null);
          setSessionError(error.message || 'Failed to load session policy.');
        }
      } finally {
        if (!controller.signal.aborted) {
          setSessionLoading(false);
        }
      }
    }
    loadSessionPolicy();
    return () => controller.abort();
  }, [activeTab, sessionRetry]);
  function handlePolicyChange(field, value) {
    setPasswordPolicy((previous) => ({
      ...previous,
      [field]: value,
    }));
    setSuccessMessage('');
    setErrorMessage('');
  }
  function handleMfaPolicyChange(field, value) {
    setMfaPolicy((previous) => ({
      ...previous,
      [field]: value,
    }));
    setMfaError('');
    setMfaSuccess('');
  }
  function isSessionNumberValid(value) {
    return Number.isInteger(value) && value >= 1 && value <= 2147483647;
  }
  function handleSessionPolicyChange(field, value) {
    setSessionError('');
    setSessionSuccess('');
    setSessionPolicy((previous) => ({
      ...previous,
      [field]: value,
    }));
  }
  const sessionFields = ['idleTimeoutMinutes', 'absoluteTimeoutHours', 'maximumConcurrentSessions', 'allowConcurrentSessions', 'rememberMeEnabled'];
  const sessionValid = sessionPolicy !== null &&
    sessionFields.slice(0, 3).every((field) => isSessionNumberValid(sessionPolicy[field])) &&
    sessionFields.slice(3).every((field) => typeof sessionPolicy[field] === 'boolean');
  const sessionHasChanges = sessionPolicy !== null && savedSessionPolicy !== null &&
    sessionFields.some((field) => sessionPolicy[field] !== savedSessionPolicy[field]);
  async function handleSaveSessionPolicy(event) {
    event.preventDefault();
    if (!sessionValid || !sessionHasChanges || sessionLoading || sessionSaving || sessionSaveLock.current) {
      return;
    }
    sessionSaveLock.current = true;
    try {
      setSessionSaving(true);
      setSessionError('');
      setSessionSuccess('');
      const updatedPolicy = await updateSessionPolicy(sessionPolicy);
      setSessionPolicy({ ...updatedPolicy });
      setSavedSessionPolicy({ ...updatedPolicy });
      setSessionSuccess('Session policy updated successfully.');
    } catch (error) {
      setSessionError(error.message || 'Failed to update session policy.');
    } finally {
      sessionSaveLock.current = false;
      setSessionSaving(false);
    }
  }
  function handleReset() {
    if (!savedPasswordPolicy || saving) {
      return;
    }
    setPasswordPolicy({ ...savedPasswordPolicy });
    setErrorMessage('');
    setSuccessMessage('');
  }
  function handleTabChange(tab) {
    if (saving || mfaSaving || sessionSaving || activeTab === tab) {
      return;
    }
    if (tab === 'mfa' && savedMfaPolicy) {
      setMfaPolicy({
        ...savedMfaPolicy,
        allowedMethods: [...savedMfaPolicy.allowedMethods],
      });
      setMfaError('');
      setMfaSuccess('');
    }
    if (tab === 'session') {
      setSessionSuccess('');
      setSessionLoading(true);
      setSessionError('');
    }
    setActiveTab(tab);
  }
  const minimumLengthValid =
    passwordPolicy !== null &&
    Number.isInteger(passwordPolicy.minimumLength) &&
    passwordPolicy.minimumLength >= 1 &&
    passwordPolicy.minimumLength <= 72;
  const expiryValid =
    passwordPolicy !== null &&
    Number.isInteger(passwordPolicy.passwordExpiryDays) &&
    passwordPolicy.passwordExpiryDays >= 0 &&
    passwordPolicy.passwordExpiryDays <= 2147483647;
  const passwordFieldsValid = passwordPolicy !== null &&
    ['requireUppercase', 'requireLowercase', 'requireNumber', 'requireSpecialCharacter'].every((field) => typeof passwordPolicy[field] === 'boolean') &&
    Number.isInteger(passwordPolicy.passwordHistoryCount) &&
    passwordPolicy.passwordHistoryCount >= 0 &&
    passwordPolicy.passwordHistoryCount <= 2147483647;
  const hasChanges =
    passwordPolicy !== null &&
    savedPasswordPolicy !== null &&
    (
      passwordPolicy.minimumLength !== savedPasswordPolicy.minimumLength ||
      passwordPolicy.requireSpecialCharacter !== savedPasswordPolicy.requireSpecialCharacter ||
      passwordPolicy.passwordExpiryDays !== savedPasswordPolicy.passwordExpiryDays
    );
  const mfaPolicyValid =
    mfaPolicy !== null &&
    MFA_POLICY_OPTIONS.some((option) => option.value === mfaPolicy.mfaPolicy);
  const gracePeriodValid =
    mfaPolicy !== null &&
    Number.isInteger(mfaPolicy.enrollmentGracePeriodDays) &&
    mfaPolicy.enrollmentGracePeriodDays >= 0 &&
    mfaPolicy.enrollmentGracePeriodDays <= 2147483647;
  const mfaMethodValid =
    mfaPolicy !== null &&
    Array.isArray(mfaPolicy.allowedMethods) &&
    mfaPolicy.allowedMethods.length === 1 &&
    mfaPolicy.allowedMethods[0] === 'TOTP' &&
    mfaPolicy.provider === 'MICROSOFT_AUTHENTICATOR';
  const mfaHasChanges =
    mfaPolicy !== null &&
    savedMfaPolicy !== null &&
    (
      mfaPolicy.mfaPolicy !== savedMfaPolicy.mfaPolicy ||
      mfaPolicy.enrollmentGracePeriodDays !== savedMfaPolicy.enrollmentGracePeriodDays
    );
  const globalMfaMessage = mfaLoading
    ? 'Loading global MFA policy...'
    : mfaLoadFailed
      ? 'Unable to retrieve global MFA policy.'
      : MFA_POLICY_MESSAGES[savedMfaPolicy?.mfaPolicy] || 'Global MFA policy is unavailable.';
  const globalMfaActive =
    savedMfaPolicy?.mfaPolicy === 'OPTIONAL' ||
    savedMfaPolicy?.mfaPolicy === 'MANDATORY';
  const expiryOptions = [...new Set([
    0, 30, 60, 90, 180, 365,
    ...(passwordPolicy && expiryValid ? [passwordPolicy.passwordExpiryDays] : []),
    ...(savedPasswordPolicy ? [savedPasswordPolicy.passwordExpiryDays] : []),
  ])].filter((days) => Number.isInteger(days) && days >= 0 && days <= 2147483647).sort((a, b) => a - b);
  async function handleSaveChanges(event) {
    event.preventDefault();
    if (!minimumLengthValid || !expiryValid || !passwordFieldsValid || !hasChanges || loading || saving || passwordSaveLock.current) {
      return;
    }
    passwordSaveLock.current = true;
    try {
      setSaving(true);
      setErrorMessage('');
      setSuccessMessage('');
      const updatedPolicy = await updatePasswordPolicy(passwordPolicy);
      setPasswordPolicy({ ...updatedPolicy });
      setSavedPasswordPolicy({ ...updatedPolicy });
      setSuccessMessage('Password policy updated successfully.');
    } catch (error) {
      setErrorMessage(error.message || 'Failed to update password policy.');
    } finally {
      passwordSaveLock.current = false;
      setSaving(false);
    }
  }
  async function handleUpdateMfaSettings(event) {
    event.preventDefault();
    if (
      !mfaPolicyValid ||
      !gracePeriodValid ||
      !mfaMethodValid ||
      !mfaHasChanges ||
      mfaLoading ||
      mfaLoadFailed ||
      mfaSaving ||
      mfaSaveLock.current
    ) {
      return;
    }
    mfaSaveLock.current = true;
    try {
      setMfaSaving(true);
      setMfaError('');
      setMfaSuccess('');
      const updatedPolicy = await updateMfaPolicy(mfaPolicy);
      if (!Array.isArray(updatedPolicy.allowedMethods)) {
        throw new Error('Invalid MFA methods received after saving. Reload to verify the saved policy.');
      }
      setMfaPolicy({
        ...updatedPolicy,
        allowedMethods: [...updatedPolicy.allowedMethods],
      });
      setSavedMfaPolicy({
        ...updatedPolicy,
        allowedMethods: [...updatedPolicy.allowedMethods],
      });
      setMfaSuccess('MFA policy updated successfully.');
    } catch (error) {
      setMfaError(error.message || 'Failed to update MFA policy.');
    } finally {
      mfaSaveLock.current = false;
      setMfaSaving(false);
    }
  }
  function getTabClass(tab) {
    return `px-6 py-3 text-sm ${
      activeTab === tab
        ? 'font-semibold text-[#0F172A] border-b-2 border-[#0F172A]'
        : 'font-medium text-gray-500 hover:text-[#0F172A]'
    }`;
  }
  return (
    <div className="max-w-[1100px]">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-800">
          Authentication & Security
        </h1>
        <p className="text-sm text-gray-500 mt-1">
          Configure global security policies
        </p>
      </div>
      <div className="flex border-b border-gray-200 mb-8">
        <button
          type="button"
          onClick={() => handleTabChange('password')}
          disabled={saving || mfaSaving || sessionSaving}
          className={getTabClass('password')}
        >
          Password Policy
        </button>
        <button
          type="button"
          onClick={() => handleTabChange('mfa')}
          disabled={saving || mfaSaving || sessionSaving}
          className={getTabClass('mfa')}
        >
          MFA Settings
        </button>
        <button
          type="button"
          onClick={() => handleTabChange('session')}
          disabled={saving || mfaSaving || sessionSaving}
          className={getTabClass('session')}
        >
          Session Policy
        </button>
      </div>
      <div className="flex flex-col lg:flex-row gap-6">
        <div className="flex-1 bg-white rounded-xl shadow-sm border border-gray-100 p-8">
          {activeTab === 'password' && (
            <>
              {loading && (
                <p className="text-sm text-gray-500">
                  Loading password policy...
                </p>
              )}
              {errorMessage && (
                <div role="alert" className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
                  {errorMessage}
                </div>
              )}
              {successMessage && (
                <div role="status" className="mb-4 p-3 bg-green-50 border border-green-200 text-green-700 rounded-lg text-sm">
                  {successMessage}
                </div>
              )}
              {!loading && !passwordPolicy && errorMessage && (
                <button type="button" onClick={() => setPasswordRetry((value) => value + 1)} className="mb-4 px-4 py-2 border rounded-lg text-sm">Retry loading</button>
              )}
              {!loading && passwordPolicy && (
                <form className="space-y-8" onSubmit={handleSaveChanges}>
                  <div>
                    <div className="flex items-center">
                      <label htmlFor="minimumLength" className="w-64 text-sm font-medium text-gray-700">
                        Minimum Length
                      </label>
                      <input
                        id="minimumLength"
                        type="number"
                        min={1}
                        max={72}
                        step={1}
                        required
                        disabled={saving}
                        value={passwordPolicy.minimumLength}
                        onChange={(event) =>
                          handlePolicyChange(
                            'minimumLength',
                            event.target.value === '' ? '' : Number(event.target.value)
                          )
                        }
                        aria-invalid={!minimumLengthValid}
                        aria-describedby={!minimumLengthValid ? 'minimumLengthError' : undefined}
                        className={`w-32 px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                          minimumLengthValid ? 'border-gray-300' : 'border-red-500'
                        }`}
                      />
                    </div>
                    {!minimumLengthValid && (
                      <p id="minimumLengthError" className="mt-2 text-sm text-red-600">
                        Minimum length must be a whole number between 1 and 72.
                      </p>
                    )}
                  </div>
                  <div className="flex items-center">
                    <label htmlFor="requireSpecialCharacter" className="w-64 text-sm font-medium text-gray-700">
                      Require Special Character
                    </label>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        id="requireSpecialCharacter"
                        type="checkbox"
                        checked={passwordPolicy.requireSpecialCharacter}
                        disabled={saving}
                        onChange={(event) =>
                          handlePolicyChange('requireSpecialCharacter', event.target.checked)
                        }
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-200 rounded-full peer peer-focus-visible:ring-2 peer-focus-visible:ring-blue-500 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#0F172A]"></div>
                    </label>
                  </div>
                  <div className="flex items-center">
                    <label htmlFor="passwordExpiryDays" className="w-64 text-sm font-medium text-gray-700">
                      Password Expiry
                    </label>
                    <select
                      id="passwordExpiryDays"
                      value={expiryValid ? passwordPolicy.passwordExpiryDays : ''}
                      aria-invalid={!expiryValid}
                      aria-describedby={!expiryValid ? 'expiryError' : undefined}
                      disabled={saving}
                      onChange={(event) =>
                        handlePolicyChange('passwordExpiryDays', Number(event.target.value))
                      }
                      className="w-48 px-4 py-2 border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                    >
                      {!expiryValid && <option value="" disabled>Select a valid expiry</option>}
                      {expiryOptions.map((days) => (
                        <option key={days} value={days}>
                          {days === 0 ? 'Never' : `${days} Days`}
                        </option>
                      ))}
                    </select>
                  </div>
                  {!expiryValid && <p id="expiryError" className="text-sm text-red-600">Select a valid password expiry.</p>}
                  {!passwordFieldsValid && <p role="alert" className="text-sm text-red-600">Password policy contains invalid required settings. Reload or contact an administrator.</p>}
                  <div className="pt-4 flex gap-4">
                    <button
                      type="submit"
                      disabled={!hasChanges || !minimumLengthValid || !expiryValid || !passwordFieldsValid || loading || saving}
                      className="px-6 py-2.5 bg-[#0F172A] text-white rounded-lg text-sm font-medium hover:bg-[#1E293B] disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {saving ? 'Saving...' : 'Save Changes'}
                    </button>
                    <button
                      type="button"
                      onClick={handleReset}
                      disabled={!hasChanges || saving}
                      className="px-6 py-2.5 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Reset
                    </button>
                  </div>
                </form>
              )}
            </>
          )}
          {activeTab === 'mfa' && (
            <>
              {(mfaLoading || (!mfaPolicy && !mfaError)) && (
                <p className="text-sm text-gray-500">
                  Loading MFA policy...
                </p>
              )}
              {mfaError && (
                <div role="alert" className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
                  {mfaError}
                </div>
              )}
              {mfaSuccess && (
                <div role="status" className="mb-4 p-3 bg-green-50 border border-green-200 text-green-700 rounded-lg text-sm">
                  {mfaSuccess}
                </div>
              )}
              {!mfaLoading && mfaLoadFailed && (
                <button type="button" onClick={() => setMfaRetry((value) => value + 1)} className="mb-4 px-4 py-2 border rounded-lg text-sm">Retry loading</button>
              )}
              {!mfaLoading && !mfaLoadFailed && mfaPolicy && (
                <form className="space-y-8" onSubmit={handleUpdateMfaSettings}>
                  <div>
                    <div className="flex items-center">
                      <label htmlFor="mfaPolicy" className="w-64 text-sm font-medium text-gray-700">
                        MFA Policy
                      </label>
                      <select
                        id="mfaPolicy"
                        value={mfaPolicy.mfaPolicy}
                        disabled={mfaSaving}
                        onChange={(event) =>
                          handleMfaPolicyChange('mfaPolicy', event.target.value)
                        }
                        aria-invalid={!mfaPolicyValid}
                        aria-describedby={!mfaPolicyValid ? 'mfaPolicyError' : undefined}
                        className="w-48 px-4 py-2 border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                      >
                        {!mfaPolicyValid && (
                          <option value={mfaPolicy.mfaPolicy} disabled>
                            {mfaPolicy.mfaPolicy}
                          </option>
                        )}
                        {MFA_POLICY_OPTIONS.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    {!mfaPolicyValid && (
                      <p id="mfaPolicyError" className="mt-2 text-sm text-red-600">
                        Select a supported MFA policy.
                      </p>
                    )}
                  </div>
                  <div className="flex items-center">
                    <label htmlFor="allowedMethods" className="w-64 text-sm font-medium text-gray-700">
                      Allowed Methods
                    </label>
                    <input
                      id="allowedMethods"
                      type="text"
                      value={mfaPolicy.allowedMethods.join(', ')}
                      readOnly
                      className="w-56 px-4 py-2 border border-gray-300 rounded-lg bg-gray-50 text-sm"
                    />
                  </div>
                  <div>
                    <div className="flex items-center">
                      <label htmlFor="mfaProvider" className="w-64 text-sm font-medium text-gray-700">
                        MFA Provider
                      </label>
                      <input
                        id="mfaProvider"
                        type="text"
                        value={mfaPolicy.provider === 'MICROSOFT_AUTHENTICATOR'
                          ? 'Microsoft Authenticator'
                          : mfaPolicy.provider}
                        readOnly
                        className="w-56 px-4 py-2 border border-gray-300 rounded-lg bg-gray-50 text-sm"
                      />
                    </div>
                    {!mfaMethodValid && (
                      <p className="mt-2 text-sm text-red-600">
                        Only Microsoft Authenticator using TOTP is supported.
                      </p>
                    )}
                  </div>
                  <div>
                    <div className="flex items-center">
                      <label htmlFor="enrollmentGracePeriodDays" className="w-64 text-sm font-medium text-gray-700">
                        Enrollment Grace Period
                      </label>
                      <div className="flex items-center gap-3">
                        <input
                          id="enrollmentGracePeriodDays"
                          type="number"
                          min={0}
                          max={2147483647}
                          step={1}
                          required
                          disabled={mfaSaving}
                          value={mfaPolicy.enrollmentGracePeriodDays}
                          onChange={(event) =>
                            handleMfaPolicyChange(
                              'enrollmentGracePeriodDays',
                              event.target.value === '' ? '' : Number(event.target.value)
                            )
                          }
                          aria-invalid={!gracePeriodValid}
                          aria-describedby={!gracePeriodValid ? 'gracePeriodError' : undefined}
                          className={`w-24 px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                            gracePeriodValid ? 'border-gray-300' : 'border-red-500'
                          }`}
                        />
                        <span className="text-sm text-gray-500">Days</span>
                      </div>
                    </div>
                    {!gracePeriodValid && (
                      <p id="gracePeriodError" className="mt-2 text-sm text-red-600">
                        Grace period must be a non-negative whole number within the supported integer range.
                      </p>
                    )}
                  </div>
                  <div className="pt-4">
                    <button
                      type="submit"
                      disabled={
                        !mfaHasChanges ||
                        !mfaPolicyValid ||
                        !gracePeriodValid ||
                        !mfaMethodValid ||
                        mfaSaving ||
                        mfaLoading ||
                        mfaLoadFailed
                      }
                      className="px-6 py-2.5 bg-[#0F172A] text-white rounded-lg text-sm font-medium hover:bg-[#1E293B] disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {mfaSaving ? 'Updating...' : 'Update Settings'}
                    </button>
                  </div>
                </form>
              )}
            </>
          )}
          {activeTab === 'session' && (
            <>
              {sessionLoading && (
                <p className="text-sm text-gray-500">
                  Loading session policy...
                </p>
              )}
              {sessionError && (
                <div role="alert" className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
                  {sessionError}
                </div>
              )}
              {sessionSuccess && (
                <div role="status" className="mb-4 p-3 bg-green-50 border border-green-200 text-green-700 rounded-lg text-sm">
                  {sessionSuccess}
                </div>
              )}
              {!sessionLoading && !sessionPolicy && sessionError && (
                <button type="button" onClick={() => setSessionRetry((value) => value + 1)} className="mb-4 px-4 py-2 border rounded-lg text-sm">Retry loading</button>
              )}
              {!sessionLoading && sessionPolicy && (
                <form className="space-y-8" onSubmit={handleSaveSessionPolicy}>
                  <div className="flex items-center">
                    <label htmlFor="idleTimeoutMinutes" className="w-64 text-sm font-medium text-gray-700">
                      Idle Timeout
                    </label>
                    <div className="flex items-center gap-3">
                      <input
                        id="idleTimeoutMinutes"
                        type="number"
                        value={sessionPolicy.idleTimeoutMinutes}
                        min={1}
                        max={2147483647}
                        step={1}
                        required
                        disabled={sessionSaving}
                        onChange={(event) => handleSessionPolicyChange('idleTimeoutMinutes', event.target.value === '' ? '' : Number(event.target.value))}
                        aria-invalid={!isSessionNumberValid(sessionPolicy.idleTimeoutMinutes)}
                        aria-describedby={!isSessionNumberValid(sessionPolicy.idleTimeoutMinutes) ? 'idleTimeoutMinutesError' : undefined}
                        className={`w-24 px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${isSessionNumberValid(sessionPolicy.idleTimeoutMinutes) ? 'border-gray-300' : 'border-red-500'}`}
                      />
                        {!isSessionNumberValid(sessionPolicy.idleTimeoutMinutes) && (
                          <span id="idleTimeoutMinutesError" className="text-sm text-red-600">Enter a positive whole number within the integer range.</span>
                        )}
                      <span className="text-sm text-gray-500">Minutes</span>
                    </div>
                  </div>
                  <div className="flex items-center">
                    <label htmlFor="absoluteTimeoutHours" className="w-64 text-sm font-medium text-gray-700">
                      Absolute Timeout
                    </label>
                    <div className="flex items-center gap-3">
                      <input
                        id="absoluteTimeoutHours"
                        type="number"
                        value={sessionPolicy.absoluteTimeoutHours}
                        min={1}
                        max={2147483647}
                        step={1}
                        required
                        disabled={sessionSaving}
                        onChange={(event) => handleSessionPolicyChange('absoluteTimeoutHours', event.target.value === '' ? '' : Number(event.target.value))}
                        aria-invalid={!isSessionNumberValid(sessionPolicy.absoluteTimeoutHours)}
                        aria-describedby={!isSessionNumberValid(sessionPolicy.absoluteTimeoutHours) ? 'absoluteTimeoutHoursError' : undefined}
                        className={`w-24 px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${isSessionNumberValid(sessionPolicy.absoluteTimeoutHours) ? 'border-gray-300' : 'border-red-500'}`}
                      />
                        {!isSessionNumberValid(sessionPolicy.absoluteTimeoutHours) && (
                          <span id="absoluteTimeoutHoursError" className="text-sm text-red-600">Enter a positive whole number within the integer range.</span>
                        )}
                      <span className="text-sm text-gray-500">Hours</span>
                    </div>
                  </div>
                  <div className="flex items-center">
                    <label htmlFor="maximumConcurrentSessions" className="w-64 text-sm font-medium text-gray-700">
                      Maximum Concurrent Sessions
                    </label>
                    <input
                      id="maximumConcurrentSessions"
                      type="number"
                      value={sessionPolicy.maximumConcurrentSessions}
                      min={1}
                      max={2147483647}
                      step={1}
                      required
                      disabled={sessionSaving}
                      onChange={(event) => handleSessionPolicyChange('maximumConcurrentSessions', event.target.value === '' ? '' : Number(event.target.value))}
                      aria-invalid={!isSessionNumberValid(sessionPolicy.maximumConcurrentSessions)}
                      aria-describedby={!isSessionNumberValid(sessionPolicy.maximumConcurrentSessions) ? 'maximumConcurrentSessionsError' : undefined}
                      className={`w-24 px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${isSessionNumberValid(sessionPolicy.maximumConcurrentSessions) ? 'border-gray-300' : 'border-red-500'}`}
                    />
                      {!isSessionNumberValid(sessionPolicy.maximumConcurrentSessions) && (
                        <span id="maximumConcurrentSessionsError" className="text-sm text-red-600">Enter a positive whole number within the integer range.</span>
                      )}
                  </div>
                  <div className="flex items-center">
                    <label htmlFor="allowConcurrentSessions" className="w-64 text-sm font-medium text-gray-700">
                      Allow Concurrent Sessions
                    </label>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        id="allowConcurrentSessions"
                        type="checkbox"
                        checked={sessionPolicy.allowConcurrentSessions}
                        disabled={sessionSaving}
                        onChange={(event) => handleSessionPolicyChange('allowConcurrentSessions', event.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-200 rounded-full peer-focus-visible:ring-2 peer-focus-visible:ring-blue-500 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#0F172A]"></div>
                    </label>
                  </div>
                  <div className="flex items-center">
                    <label htmlFor="rememberMeEnabled" className="w-64 text-sm font-medium text-gray-700">
                      Remember Me Enabled
                    </label>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        id="rememberMeEnabled"
                        type="checkbox"
                        checked={sessionPolicy.rememberMeEnabled}
                        disabled={sessionSaving}
                        onChange={(event) => handleSessionPolicyChange('rememberMeEnabled', event.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-200 rounded-full peer-focus-visible:ring-2 peer-focus-visible:ring-blue-500 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#0F172A]"></div>
                    </label>
                  </div>
                  <div className="pt-4">
                    <button
                      type="submit"
                      disabled={!sessionValid || !sessionHasChanges || sessionSaving || sessionLoading}
                      className="px-6 py-2.5 bg-[#0F172A] text-white rounded-lg text-sm font-medium hover:bg-[#1E293B] disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {sessionSaving ? 'Saving...' : 'Save Changes'}
                    </button>
                  </div>
                </form>
              )}
            </>
          )}
        </div>
        <div className="w-full lg:w-80 bg-[#EFF6FF] rounded-xl p-8 h-fit border border-blue-100 shadow-sm flex flex-col items-center text-center">
          <ShieldCheck
            className={`mb-4 ${
              globalMfaActive ? 'text-green-500' : 'text-gray-400'
            }`}
            size={48}
          />
          <h3 className="font-semibold text-gray-800 text-sm">
            Global MFA Settings
          </h3>
          <p
            role="status"
            className="mt-3 text-sm text-gray-600"
          >
            {globalMfaMessage}
          </p>
          <button
            type="button"
            onClick={() => handleTabChange('mfa')}
            disabled={saving || mfaSaving || sessionSaving || activeTab === 'mfa'}
            className="mt-6 px-6 py-2 bg-white border border-[#0F172A] text-[#0F172A] rounded-lg text-sm font-medium w-full hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Update Settings
          </button>
        </div>
      </div>
    </div>
  );
}
