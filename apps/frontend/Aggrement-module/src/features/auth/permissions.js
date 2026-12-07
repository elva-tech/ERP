import { useSession } from "./sessionContext.js";

export function sessionHasPermission(session, code) {
  if (!code) return true;
  const list = session?.permissions;
  if (!Array.isArray(list)) return true;
  return list.includes(code);
}

export function useAgreementPermission(code) {
  const { session } = useSession();
  return sessionHasPermission(session, code);
}