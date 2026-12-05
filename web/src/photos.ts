// Photos are resized in the browser and kept in IndexedDB (localStorage is too small for images).
// A listing stores keys like "idb:p123"; useImage() turns a key into an object URL.
import { useEffect, useState } from "react";
import { CLOUD, sb, uploadPhoto, removePhoto } from "./cloud";

const DB = "rackit-photos";
const STORE = "photos";
const urlCache = new Map<string, string>();

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function put(key: string, blob: Blob) {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put(blob, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function get(key: string): Promise<Blob | null> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readonly");
    const req = tx.objectStore(STORE).get(key);
    req.onsuccess = () => resolve((req.result as Blob) ?? null);
    req.onerror = () => reject(req.error);
  });
}

export async function deletePhoto(ref: string) {
  if (/^https?:/.test(ref)) { if (CLOUD) removePhoto(ref); return; }
  if (!ref.startsWith("idb:")) return;
  const key = ref.slice(4);
  const u = urlCache.get(key);
  if (u) URL.revokeObjectURL(u);
  urlCache.delete(key);
  try {
    const db = await openDb();
    db.transaction(STORE, "readwrite").objectStore(STORE).delete(key);
  } catch {
    /* ignore */
  }
}

/** Resizes a picked image (max side 1280px), saves it, and returns its "idb:" reference. */
export async function importPhoto(file: File, maxSize = 1280): Promise<string | null> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));
    const w = Math.round(bitmap.width * scale);
    const h = Math.round(bitmap.height * scale);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, w, h);
    const blob: Blob | null = await new Promise((r) => canvas.toBlob(r, "image/jpeg", 0.85));
    if (!blob) return null;
    // Cloud mode: signed-in users' photos go straight to Supabase Storage.
    if (CLOUD && (await sb!.auth.getSession()).data.session) return await uploadPhoto(blob);
    const key = "p" + Date.now() + Math.random().toString(36).slice(2, 7);
    await put(key, blob);
    return "idb:" + key;
  } catch {
    return null;
  }
}

/** Reads a photo saved in this browser (used to upload a sign-up photo once the account exists). */
export async function getLocalBlob(ref: string): Promise<Blob | null> {
  return ref.startsWith("idb:") ? get(ref.slice(4)) : null;
}

export function useImage(ref: string | null | undefined): string | null {
  const [url, setUrl] = useState<string | null>(() =>
    ref && /^https?:/.test(ref) ? ref : ref && ref.startsWith("idb:") ? urlCache.get(ref.slice(4)) ?? null : null);
  useEffect(() => {
    let alive = true;
    if (ref && /^https?:/.test(ref)) {
      setUrl(ref);
      return;
    }
    if (!ref || !ref.startsWith("idb:")) {
      setUrl(null);
      return;
    }
    const key = ref.slice(4);
    const cached = urlCache.get(key);
    if (cached) {
      setUrl(cached);
      return;
    }
    get(key).then((blob) => {
      if (!alive || !blob) return;
      const u = URL.createObjectURL(blob);
      urlCache.set(key, u);
      setUrl(u);
    }).catch(() => {});
    return () => {
      alive = false;
    };
  }, [ref]);
  return url;
}
