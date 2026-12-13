const dbName = 'academix-post-attachments';
const storeName = 'pdfs';
const metadataKey = 'academix.postAttachments';

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(dbName, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(storeName)) {
        request.result.createObjectStore(storeName);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function savePdfBlob(postId: string, blob: Blob) {
  const database = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const transaction = database.transaction(storeName, 'readwrite');
    transaction.objectStore(storeName).put(blob, postId);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
  });
  database.close();
}

export async function loadPdfBlob(postId: string): Promise<Blob | null> {
  const database = await openDatabase();
  const blob = await new Promise<Blob | null>((resolve, reject) => {
    const transaction = database.transaction(storeName, 'readonly');
    const request = transaction.objectStore(storeName).get(postId);
    request.onsuccess = () => resolve((request.result as Blob | undefined) ?? null);
    request.onerror = () => reject(request.error);
  });
  database.close();
  return blob;
}

export function savePostAttachmentMetadata(postId: string, metadata: Record<string, unknown>) {
  try {
    const records = JSON.parse(localStorage.getItem(metadataKey) ?? '{}') as Record<string, Record<string, unknown>>;
    records[postId] = metadata;
    localStorage.setItem(metadataKey, JSON.stringify(records));
  } catch {
    // Attachment metadata is optional when browser storage is unavailable.
  }
}

export function loadPostAttachmentMetadata(postId: string): Record<string, unknown> | undefined {
  try {
    const records = JSON.parse(localStorage.getItem(metadataKey) ?? '{}') as Record<string, Record<string, unknown>>;
    return records[postId];
  } catch {
    return undefined;
  }
}
