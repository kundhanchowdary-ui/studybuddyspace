// Client-side Web Crypto AES-256-GCM encryption for local IndexedDB study workspaces.
// Protects locally cached notes, flashcards, planner schedules, and offline outbox queues at rest.

const KEYSTORE_DB = "studybuddy-keystore";
const KEYSTORE_STORE = "keys";
const MASTER_KEY_ID = "local-aes-gcm-v1";

export interface EncryptedEnvelope {
  __sb_enc: 1;
  alg: "AES-GCM";
  iv: string;
  ct: string;
}

export function isEncryptedEnvelope(val: unknown): val is EncryptedEnvelope {
  return (
    typeof val === "object" &&
    val !== null &&
    (val as Record<string, unknown>).__sb_enc === 1 &&
    (val as Record<string, unknown>).alg === "AES-GCM" &&
    typeof (val as Record<string, unknown>).iv === "string" &&
    typeof (val as Record<string, unknown>).ct === "string"
  );
}

function toBase64(bytes: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i += 1) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin);
}

function fromBase64(b64: string): Uint8Array<ArrayBuffer> {
  const bin = atob(b64);
  const buf = new ArrayBuffer(bin.length);
  const out = new Uint8Array(buf);
  for (let i = 0; i < bin.length; i += 1) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

function openKeystore(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB unavailable"));
      return;
    }
    const req = indexedDB.open(KEYSTORE_DB, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(KEYSTORE_STORE)) {
        req.result.createObjectStore(KEYSTORE_STORE, { keyPath: "id" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

let cachedKeyPromise: Promise<CryptoKey | null> | null = null;

async function getOrCreateLocalKey(): Promise<CryptoKey | null> {
  if (typeof window === "undefined" || !window.crypto?.subtle || typeof indexedDB === "undefined") {
    return null;
  }
  if (!cachedKeyPromise) {
    cachedKeyPromise = (async () => {
      try {
        const db = await openKeystore();
        const existing = await new Promise<CryptoKey | null>((resolve) => {
          const tx = db.transaction(KEYSTORE_STORE, "readonly");
          const req = tx.objectStore(KEYSTORE_STORE).get(MASTER_KEY_ID);
          req.onsuccess = () => resolve((req.result?.key as CryptoKey) ?? null);
          req.onerror = () => resolve(null);
        });
        if (existing) return existing;

        const key = await window.crypto.subtle.generateKey(
          { name: "AES-GCM", length: 256 },
          false, // non-extractable from JS
          ["encrypt", "decrypt"],
        );
        await new Promise<void>((resolve, reject) => {
          const tx = db.transaction(KEYSTORE_STORE, "readwrite");
          tx.objectStore(KEYSTORE_STORE).put({ id: MASTER_KEY_ID, key });
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        });
        return key;
      } catch {
        return null;
      }
    })();
  }
  return cachedKeyPromise;
}

export async function encryptLocalJson<T>(value: T): Promise<EncryptedEnvelope | T> {
  try {
    const key = await getOrCreateLocalKey();
    if (!key) return value;
    const iv = window.crypto.getRandomValues(new Uint8Array(new ArrayBuffer(12)));
    const encoded = new TextEncoder().encode(JSON.stringify(value));
    const cipherBuf = await window.crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, encoded);
    return {
      __sb_enc: 1,
      alg: "AES-GCM",
      iv: toBase64(iv),
      ct: toBase64(new Uint8Array(cipherBuf)),
    };
  } catch {
    return value;
  }
}

export async function decryptLocalJson<T>(stored: unknown): Promise<T | null> {
  if (stored === null || stored === undefined) return null;
  if (!isEncryptedEnvelope(stored)) {
    return stored as T;
  }
  try {
    const key = await getOrCreateLocalKey();
    if (!key) return null;
    const iv = fromBase64(stored.iv);
    const ct = fromBase64(stored.ct);
    const plainBuf = await window.crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, ct);
    const text = new TextDecoder().decode(plainBuf);
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

export async function clearLocalCryptoKeys(): Promise<void> {
  cachedKeyPromise = null;
  if (typeof indexedDB === "undefined") return;
  try {
    const db = await openKeystore();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(KEYSTORE_STORE, "readwrite");
      tx.objectStore(KEYSTORE_STORE).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // ignore cleanup errors
  }
}
