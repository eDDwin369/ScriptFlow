export interface LocalScriptDraft {
  scriptId: string;
  content: Record<string, unknown>;
  baseRevision: number;
  dirty: boolean;
  updatedAt: number;
}

const DB_NAME = 'scriptflow-autosave';
const DB_VERSION = 1;
const STORE_NAME = 'drafts';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'scriptId' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open IndexedDB'));
  });
}

export async function saveLocalDraft(draft: LocalScriptDraft): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(draft);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Graceful no-op in environments without IndexedDB
  }
}

export async function getLocalDraft(
  scriptId: string,
): Promise<LocalScriptDraft | null> {
  try {
    const db = await openDb();
    const result = await new Promise<LocalScriptDraft | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(scriptId);
      req.onsuccess = () =>
        resolve((req.result as LocalScriptDraft | undefined) ?? null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return result;
  } catch {
    return null;
  }
}

export async function markDraftSynced(
  scriptId: string,
  revision: number,
  content: Record<string, unknown>,
): Promise<void> {
  await saveLocalDraft({
    scriptId,
    content,
    baseRevision: revision,
    dirty: false,
    updatedAt: Date.now(),
  });
}
