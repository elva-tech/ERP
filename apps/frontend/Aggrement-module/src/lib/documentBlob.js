export function blobFromStoredDocument(doc) {
  const mime = doc.mimeType || "application/octet-stream";
  if (doc.encoding === "base64" && typeof doc.body === "string") {
    const binary = atob(doc.body);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new Blob([bytes], { type: mime });
  }
  return new Blob([doc.body || ""], { type: mime });
}