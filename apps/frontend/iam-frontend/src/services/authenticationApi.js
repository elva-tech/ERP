
import { secureRequest } from './adminAuthApi';
const API_BASE_URL = '/admin/security';
// Temporarily disabled. Retained for future full-flow integration.
/*
const USE_DUMMY_DATA = false;
let dummyPasswordPolicy = {
  minimumLength: 12,
  requireUppercase: true,
  requireLowercase: true,
  requireNumber: true,
  requireSpecialCharacter: true,
  passwordExpiryDays: 90,
  passwordHistoryCount: 5,
  updatedAt: null,
};
let dummyMfaPolicy = {
  id: 1,
  mfaPolicy: 'OPTIONAL',
  allowedMethods: ['TOTP'],
  provider: 'MICROSOFT_AUTHENTICATOR',
  enrollmentGracePeriodDays: 0,
  updatedBy: null,
  createdAt: null,
  updatedAt: null,
};
let dummySessionPolicy = {
  id: 1,
  idleTimeoutMinutes: 30,
  absoluteTimeoutHours: 12,
  maximumConcurrentSessions: 5,
  allowConcurrentSessions: true,
  rememberMeEnabled: false,
  updatedBy: null,
  createdAt: null,
  updatedAt: null,
};
*/
async function fetchSecurityPolicy(endpoint, signal) {
  const response = await secureRequest(`${API_BASE_URL}${endpoint}`, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
    },
    credentials: 'include',
    signal,
  });
  if (response.status === 401) {
    window.dispatchEvent(new Event('iam-session-expired'));
    throw new Error('Session expired. Please sign in again.');
  }
  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`);
  }
  const result = await response.json();
  if (!result.success || result.data == null) {
    throw new Error(result.message || 'Failed to retrieve security policy');
  }
  return result.data;
}
async function saveSecurityPolicy(endpoint, payload) {
  const response = await secureRequest(`${API_BASE_URL}${endpoint}`, {
    method: 'PUT',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    credentials: 'include',
    body: JSON.stringify(payload),
  });
  const result = await response.json().catch(() => null);
  if (response.status === 401) {
    window.dispatchEvent(new Event('iam-session-expired'));
    throw new Error('Session expired. Please sign in again.');
  }
  if (!response.ok) {
    throw new Error(result?.message || `Request failed with status ${response.status}`);
  }
  if (!result?.success || result.data == null) {
    throw new Error(result?.message || 'Failed to update security policy');
  }
  return result.data;
}
export async function getPasswordPolicy(signal) {
  /*
  if (USE_DUMMY_DATA) {
    return { ...dummyPasswordPolicy };
  }
  */
  return fetchSecurityPolicy('/password-policy', signal);
}
export async function updatePasswordPolicy(policy) {
  const payload = {
    minimumLength: policy.minimumLength,
    requireUppercase: policy.requireUppercase,
    requireLowercase: policy.requireLowercase,
    requireNumber: policy.requireNumber,
    requireSpecialCharacter: policy.requireSpecialCharacter,
    passwordExpiryDays: policy.passwordExpiryDays,
    passwordHistoryCount: policy.passwordHistoryCount,
  };
  if (!Number.isInteger(payload.minimumLength) || payload.minimumLength < 1 || payload.minimumLength > 72) {
    throw new Error('Minimum length must be a whole number between 1 and 72.');
  }
  if (!Number.isInteger(payload.passwordExpiryDays) || payload.passwordExpiryDays < 0) {
    throw new Error('Password expiry must be a non-negative whole number.');
  }
  /*
  if (USE_DUMMY_DATA) {
    dummyPasswordPolicy = {
      ...payload,
      updatedAt: new Date().toISOString(),
    };
    return { ...dummyPasswordPolicy };
  }
  */
  return saveSecurityPolicy('/password-policy', payload);
}
export async function getMfaPolicy(signal) {
  /*
  if (USE_DUMMY_DATA) {
    return {
      ...dummyMfaPolicy,
      allowedMethods: [...dummyMfaPolicy.allowedMethods],
    };
  }
  */
  return fetchSecurityPolicy('/mfa-policy', signal);
}
export async function updateMfaPolicy(policy) {
  const payload = {
    mfaPolicy: policy.mfaPolicy,
    allowedMethods: policy.allowedMethods,
    provider: policy.provider,
    enrollmentGracePeriodDays: policy.enrollmentGracePeriodDays,
  };
  if (!['OPTIONAL', 'MANDATORY', 'DISABLED'].includes(payload.mfaPolicy)) {
    throw new Error('Select a supported MFA policy.');
  }
  if (
    !Array.isArray(payload.allowedMethods) ||
    payload.allowedMethods.length !== 1 ||
    payload.allowedMethods[0] !== 'TOTP' ||
    payload.provider !== 'MICROSOFT_AUTHENTICATOR'
  ) {
    throw new Error('Only Microsoft Authenticator using TOTP is supported.');
  }
  if (
    !Number.isInteger(payload.enrollmentGracePeriodDays) ||
    payload.enrollmentGracePeriodDays < 0 ||
    payload.enrollmentGracePeriodDays > 2147483647
  ) {
    throw new Error('Grace period must be a non-negative whole number within the supported integer range.');
  }
  /*
  if (USE_DUMMY_DATA) {
    dummyMfaPolicy = {
      ...dummyMfaPolicy,
      ...payload,
      allowedMethods: [...payload.allowedMethods],
      updatedAt: new Date().toISOString(),
    };
    return {
      ...dummyMfaPolicy,
      allowedMethods: [...dummyMfaPolicy.allowedMethods],
    };
  }
  */
  return saveSecurityPolicy('/mfa-policy', payload);
}
export async function getSessionPolicy(signal) {
  /*
  if (USE_DUMMY_DATA) {
    return { ...dummySessionPolicy };
  }
  */
  return fetchSecurityPolicy('/session-policy', signal);
}
export async function updateSessionPolicy(policy) {
  const payload = {
    idleTimeoutMinutes: policy.idleTimeoutMinutes,
    absoluteTimeoutHours: policy.absoluteTimeoutHours,
    maximumConcurrentSessions: policy.maximumConcurrentSessions,
    allowConcurrentSessions: policy.allowConcurrentSessions,
    rememberMeEnabled: policy.rememberMeEnabled,
  };
  if (
    !Number.isInteger(payload.idleTimeoutMinutes) ||
    payload.idleTimeoutMinutes < 1 ||
    payload.idleTimeoutMinutes > 2147483647
  ) {
    throw new Error('Idle timeout must be a positive whole number within the supported integer range.');
  }
  if (
    !Number.isInteger(payload.absoluteTimeoutHours) ||
    payload.absoluteTimeoutHours < 1 ||
    payload.absoluteTimeoutHours > 2147483647
  ) {
    throw new Error('Absolute timeout must be a positive whole number within the supported integer range.');
  }
  if (
    !Number.isInteger(payload.maximumConcurrentSessions) ||
    payload.maximumConcurrentSessions < 1 ||
    payload.maximumConcurrentSessions > 2147483647
  ) {
    throw new Error('Maximum concurrent sessions must be a positive whole number within the supported integer range.');
  }
  if (typeof payload.allowConcurrentSessions !== 'boolean') {
    throw new Error('Allow concurrent sessions must be true or false.');
  }
  if (typeof payload.rememberMeEnabled !== 'boolean') {
    throw new Error('Remember me enabled must be true or false.');
  }
  /*
  if (USE_DUMMY_DATA) {
    dummySessionPolicy = {
      ...dummySessionPolicy,
      ...payload,
      updatedAt: new Date().toISOString(),
    };
    return { ...dummySessionPolicy };
  }
  */
  return saveSecurityPolicy('/session-policy', payload);
}
