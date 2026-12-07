import { useEffect, useState } from "react";
import { Download, Eye, FileText, AlertCircle } from "lucide-react";
import { formatDate } from "../../../lib/formatters.js";
import {
  downloadAgreementDocument,
  listAgreementDocuments,
} from "../services/agreementDocumentService.js";

export function AgreementDocumentsPanel({ agreementId, emptyMessage }) {
  const [items, setItems] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [downloadingId, setDownloadingId] = useState(null);

  useEffect(() => {
    if (!agreementId) return undefined;
    let mounted = true;
    async function load() {
      setIsLoading(true);
      setError(null);
      try {
        const res = await listAgreementDocuments(agreementId);
        if (mounted) setItems(res?.items || []);
      } catch (err) {
        if (mounted) setError(err?.message || "Failed to load documents.");
      } finally {
        if (mounted) setIsLoading(false);
      }
    }
    load();
    return () => {
      mounted = false;
    };
  }, [agreementId]);

  async function handleOpen(doc, mode) {
    setDownloadingId(doc.id);
    try {
      const result = await downloadAgreementDocument(agreementId, doc.id);
      if (result?.blob) {
        const url = window.URL.createObjectURL(result.blob);
        if (mode === "view") {
          window.open(url, "_blank", "noopener,noreferrer");
          setTimeout(() => window.URL.revokeObjectURL(url), 60000);
        } else {
          const anchor = document.createElement("a");
          anchor.href = url;
          anchor.download = result.fileName || doc.fileName;
          document.body.appendChild(anchor);
          anchor.click();
          anchor.remove();
          window.URL.revokeObjectURL(url);
        }
      }
    } finally {
      setDownloadingId(null);
    }
  }

  if (isLoading) {
    return <p className="text-[13px] text-muted">Loading documents…</p>;
  }

  if (error) {
    return (
      <div className="flex items-start gap-2 text-rose-700">
        <AlertCircle size={16} className="shrink-0" />
        <span className="text-[13px]">{error}</span>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-line bg-surface-muted/40 p-4 text-[13px] text-muted">
        {emptyMessage ||
          "No documents on file. Executed contracts are attached after approval (AGR-UI-09)."}
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {items.map((doc) => (
        <div
          key={doc.id}
          className="flex items-center justify-between rounded-lg border border-line p-3.5"
        >
          <div className="flex items-center gap-3">
            <div className="grid size-9 place-items-center rounded bg-red-50 text-red-600">
              <FileText size={18} aria-hidden="true" />
            </div>
            <div>
              <p className="font-semibold text-ink">{doc.fileName}</p>
              <p className="text-[11px] text-muted">
                Version {doc.version} • {formatDate(doc.uploadedAt)} • {doc.uploadedBy}
              </p>
            </div>
          </div>
          <p className="flex gap-1.5">
            <button
              type="button"
              disabled={downloadingId === doc.id}
              onClick={() => handleOpen(doc, "view")}
              className="inline-flex items-center gap-1 rounded-md border border-line px-2.5 py-1 text-[12px] font-medium text-ink hover:bg-white disabled:opacity-60"
            >
              <Eye size={13} aria-hidden="true" />
              View
            </button>
            <button
              type="button"
              disabled={downloadingId === doc.id}
              onClick={() => handleOpen(doc, "download")}
              className="inline-flex items-center gap-1 rounded-md border border-line px-2.5 py-1 text-[12px] font-medium text-ink hover:bg-white disabled:opacity-60"
            >
              <Download size={13} aria-hidden="true" />
              Download
            </button>
          </p>
        </div>
      ))}
    </div>
  );
}