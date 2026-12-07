import { useEffect, useState } from "react";
import { Download, Eye, FileText } from "lucide-react";
import { formatDate } from "../lib/formatters.js";
import {
  downloadAgreementDocument,
  listAllAgreementDocuments,
} from "../features/agreements/services/agreementDocumentService.js";

async function openOrDownload(agreementId, doc, mode) {
  const result = await downloadAgreementDocument(agreementId, doc.id);
  if (!result?.blob) return;
  const url = window.URL.createObjectURL(result.blob);
  if (mode === "view") {
    window.open(url, "_blank", "noopener,noreferrer");
    setTimeout(() => window.URL.revokeObjectURL(url), 60000);
    return;
  }
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = result.fileName || doc.fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.URL.revokeObjectURL(url);
}

export function DocumentStorePage() {
  const [items, setItems] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    (async () => {
      setIsLoading(true);
      const res = await listAllAgreementDocuments();
      if (mounted) setItems(res?.items || []);
      setIsLoading(false);
    })();
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <div className="flex flex-col gap-5">
      <motionTitle
        title="Document Store"
        subtitle="All agreement documents with their agreement reference."
      />
      <div className="overflow-hidden rounded-xl border border-line bg-surface shadow-sm">
        <table className="w-full text-left text-[13px]">
          <thead className="border-b border-line bg-surface-muted/60 text-[11px] font-semibold uppercase tracking-wider text-muted">
            <tr>
              <th className="px-4 py-3">Agreement</th>
              <th className="px-3 py-3">Agreement Title</th>
              <th className="px-3 py-3">Document</th>
              <th className="px-3 py-3">Uploaded</th>
              <th className="px-3 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line/60">
            {isLoading && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-muted">
                  Loading…
                </td>
              </tr>
            )}
            {!isLoading && items.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-muted">
                  No documents stored yet.
                </td>
              </tr>
            )}
            {!isLoading &&
              items.map((doc) => (
                <tr key={doc.id}>
                  <td className="px-4 py-3 font-bold text-navy">{doc.agreementNumber}</td>
                  <td className="px-3 py-3 text-ink-soft">{doc.agreementTitle || "—"}</td>
                  <td className="px-3 py-3">
                    <span className="inline-flex items-center gap-1.5">
                      <FileText size={14} className="text-red-600" aria-hidden="true" />
                      {doc.fileName}
                    </span>
                  </td>
                  <td className="px-3 py-3">{formatDate(doc.uploadedAt)}</td>
                  <td className="px-3 py-3 text-right">
                    <motion className="inline-flex gap-1">
                      <button
                        type="button"
                        onClick={() => openOrDownload(doc.agreementId, doc, "view")}
                        className="inline-flex items-center gap-1 rounded-md border border-line px-2 py-1 text-[11px] font-medium"
                      >
                        <Eye size={12} aria-hidden="true" />
                        View
                      </button>
                      <button
                        type="button"
                        onClick={() => openOrDownload(doc.agreementId, doc, "download")}
                        className="inline-flex items-center gap-1 rounded-md border border-line px-2 py-1 text-[11px] font-medium"
                      >
                        <Download size={12} aria-hidden="true" />
                        Download
                      </button>
                    </motion>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function motionTitle({ title, subtitle }) {
  return (
    <ul className="list-none">
      <li>
        <h2 className="text-[20px] font-bold text-ink">{title}</h2>
        <p className="mt-0.5 text-[12px] text-muted">{subtitle}</p>
      </li>
    </ul>
  );
}

function motion({ className, children }) {
  return <div className={className}>{children}</div>;
}