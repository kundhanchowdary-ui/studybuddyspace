import { clearLocalCryptoKeys, decryptLocalJson, encryptLocalJson } from "./crypto.ts";

const DB_NAME = "studybuddy-offline";
const DB_VERSION = 1;
const STORES = ["kv", "outbox"] as const;

export type OutboxItem = {
  id: string;
  label: string;
  kind: "note" | "focus" | "flashcard" | "planner";
  payload: Record<string, unknown>;
  createdAt: string;
};

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB unavailable"));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      for (const s of STORES) {
        if (!db.objectStoreNames.contains(s)) {
          db.createObjectStore(s, { keyPath: "id" });
        }
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function idbGet<T>(key: string): Promise<T | null> {
  try {
    const db = await openDb();
    const raw = await new Promise<unknown>((resolve, reject) => {
      const tx = db.transaction("kv", "readonly");
      const req = tx.objectStore("kv").get(key);
      req.onsuccess = () => resolve(req.result?.value ?? null);
      req.onerror = () => reject(req.error);
    });
    return await decryptLocalJson<T>(raw);
  } catch {
    return null;
  }
}

export async function idbSet<T>(key: string, value: T): Promise<void> {
  try {
    const encrypted = await encryptLocalJson(value);
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("kv", "readwrite");
      tx.objectStore("kv").put({ id: key, value: encrypted, updatedAt: Date.now() });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export async function enqueueOutbox(item: OutboxItem): Promise<void> {
  try {
    const encryptedPayload = await encryptLocalJson(item.payload);
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("outbox", "readwrite");
      tx.objectStore("outbox").put({ ...item, payload: encryptedPayload });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore
  }
}

export async function getOutbox(): Promise<OutboxItem[]> {
  try {
    const db = await openDb();
    const rows = await new Promise<Array<OutboxItem & { payload: unknown }>>((resolve, reject) => {
      const tx = db.transaction("outbox", "readonly");
      const req = tx.objectStore("outbox").getAll();
      req.onsuccess = () => resolve((req.result as OutboxItem[]) || []);
      req.onerror = () => reject(req.error);
    });
    return await Promise.all(
      rows.map(async (row) => ({
        ...row,
        payload: (await decryptLocalJson<Record<string, unknown>>(row.payload)) || {},
      })),
    );
  } catch {
    return [];
  }
}

export async function removeOutboxItem(id: string): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("outbox", "readwrite");
      tx.objectStore("outbox").delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore
  }
}

export async function idbClearAll(): Promise<void> {
  try {
    const db = await openDb();
    await Promise.all(
      STORES.map(
        (store) =>
          new Promise<void>((resolve) => {
            const tx = db.transaction(store, "readwrite");
            tx.objectStore(store).clear();
            tx.oncomplete = () => resolve();
            tx.onerror = () => resolve();
          }),
      ),
    );
  } catch {
    // Ignore
  }
  await clearLocalCryptoKeys();
}

export const clearOfflineStore = idbClearAll;
