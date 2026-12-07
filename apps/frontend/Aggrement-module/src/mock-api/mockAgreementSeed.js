/**
 * Keeps demo agreements aligned with the expiring-soon window relative to "today".
 */
export function enrichMockAgreementsForDemo(agreements) {
  const toDateStr = (date) => date.toISOString().slice(0, 10);
  const addDays = (days) => {
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() + days);
    return toDateStr(d);
  };

  return agreements.map((a) => {
    if (a.id === "agr-001") {
      return {
        ...a,
        status: "expiring_soon",
        endDate: addDays(22),
        renewalAttention: true,
      };
    }
    if (a.id === "agr-002") {
      return {
        ...a,
        status: "active",
        endDate: addDays(48),
        renewalAttention: true,
      };
    }
    return a;
  });
}