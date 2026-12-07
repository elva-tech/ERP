/**
 * PRD §16 Phase 3+ screens — placeholder until PO/Figma sign-off (not custom product flows).
 */
export function PrdDeferredScreen({ title, prdSection, phase = 3 }) {
  return (
    <div className="mx-auto max-w-lg rounded-xl border border-line bg-surface p-8 text-center shadow-sm">
      <p className="text-[11px] font-bold uppercase tracking-wide text-muted">PRD Phase {phase}</p>
      <h2 className="mt-2 text-[18px] font-bold text-ink">{title}</h2>
      <p className="mt-3 text-[13px] leading-6 text-muted">
        {prdSection} is deferred in ELVA-PRD-PROC-AGR-UI-001 §19 until design and business rules are confirmed.
        Use the agreement register and detail drawer for v1 workflows.
      </p>
    </div>
  );
}