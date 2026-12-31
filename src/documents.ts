const DATABASE_NAME = 'trustlayer-local-documents';
const DATABASE_VERSION = 1;
const DOCUMENT_STORE = 'documents';

function openDocumentDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(DOCUMENT_STORE)) {
        request.result.createObjectStore(DOCUMENT_STORE);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Could not open local document storage.'));
    request.onblocked = () => reject(new Error('Local document storage is blocked by another open tab.'));
  });
}

export async function saveLocalDocument(key: string, file: File): Promise<void> {
  const database = await openDocumentDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(DOCUMENT_STORE, 'readwrite');
      transaction.objectStore(DOCUMENT_STORE).put(file, key);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error ?? new Error('Could not save the document locally.'));
      transaction.onabort = () => reject(transaction.error ?? new Error('Document save was cancelled.'));
    });
  } finally {
    database.close();
  }
}

export async function readLocalDocument(key: string): Promise<Blob | null> {
  const database = await openDocumentDatabase();
  try {
    return await new Promise<Blob | null>((resolve, reject) => {
      const request = database.transaction(DOCUMENT_STORE, 'readonly').objectStore(DOCUMENT_STORE).get(key);
      request.onsuccess = () => resolve(request.result instanceof Blob ? request.result : null);
      request.onerror = () => reject(request.error ?? new Error('Could not read the local document.'));
    });
  } finally {
    database.close();
  }
}

export async function removeLocalDocument(key: string): Promise<void> {
  const database = await openDocumentDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(DOCUMENT_STORE, 'readwrite');
      transaction.objectStore(DOCUMENT_STORE).delete(key);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error ?? new Error('Could not delete the local document.'));
      transaction.onabort = () => reject(transaction.error ?? new Error('Document deletion was cancelled.'));
    });
  } finally {
    database.close();
  }
}
