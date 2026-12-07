function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export async function filesToAttachmentPayload(files) {
  const items = [];
  for (const file of files) {
    const buffer = await file.arrayBuffer();
    items.push({
      name: file.name,
      mimeType: file.type || "application/octet-stream",
      encoding: "base64",
      content: arrayBufferToBase64(buffer),
      category: "attachment",
    });
  }
  return items;
}