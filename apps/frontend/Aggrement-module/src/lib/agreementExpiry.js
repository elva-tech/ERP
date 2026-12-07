const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function daysUntilEndDate(endDate, asOf = new Date()) {
  if (!endDate) return null;
  const end = new Date(`${endDate}T00:00:00`);
  if (Number.isNaN(end.getTime())) return null;
  const today = new Date(`${asOf.toISOString().slice(0, 10)}T00:00:00`);
  return Math.ceil((end.getTime() - today.getTime()) / MS_PER_DAY);
}

/** PRD AGR-UI-08: within tenant warning window (default 60 days). */
export function matchesExpiringSoon(agreement, warningDays = 60) {
  if (!agreement) return false;
  if (agreement.status === "expiring_soon") return true;
  if (agreement.renewalAttention === true) return true;
  if (!["active", "expiring_soon"].includes(agreement.status)) return false;
  const days = daysUntilEndDate(agreement.endDate);
  if (days === null) return false;
  return days >= 0 && days <= warningDays;
}