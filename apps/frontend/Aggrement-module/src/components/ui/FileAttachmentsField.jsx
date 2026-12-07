export function FileAttachmentsField({ id, label, files = [], onChange, required = false, error }) {
  return (
    <div className="sm:col-span-2">
      <label htmlFor={id} className="mb-1 block text-[12px] font-semibold text-ink">
        {label}
        {required && <span className="text-brand"> *</span>}
      </label>
      <input
        id={id}
        type="file"
        multiple
        onChange={(e) => onChange(Array.from(e.target.files || []))}
        className="block w-full cursor-pointer rounded-lg border border-line bg-surface px-3 py-2 text-[12px] file:mr-3 file:rounded-md file:border-0 file:bg-navy-dark file:px-3 file:py-1.5 file:text-[11px] file:font-semibold file:text-white"
      />
      {files.length > 0 && (
        <ul className="mt-2 space-y-1 text-[11px] text-muted">
          {files.map((f) => (
            <li key={`${f.name}-${f.size}`}>{f.name}</li>
          ))}
        </ul>
      )}
      {error && <p className="mt-1 text-[11px] text-rose-600">{error}</p>}
    </div>
  );
}