// Picking, resizing and uploading photos on the phone.
import * as ImagePicker from "expo-image-picker";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import { CLOUD, removePhoto, uploadPhoto } from "./cloud";
import { toast } from "./notify";

const B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
function base64ToBytes(b64: string): ArrayBuffer {
  const clean = b64.replace(/[^A-Za-z0-9+/]/g, "");
  const len = Math.floor((clean.length * 3) / 4);
  const out = new Uint8Array(len);
  let p = 0;
  for (let i = 0; i < clean.length; i += 4) {
    const a = B64.indexOf(clean[i]), b = B64.indexOf(clean[i + 1]);
    const c = B64.indexOf(clean[i + 2]), d = B64.indexOf(clean[i + 3]);
    const n = (a << 18) | (b << 12) | ((c & 63) << 6) | (d & 63);
    if (p < len) out[p++] = (n >> 16) & 255;
    if (c >= 0 && p < len) out[p++] = (n >> 8) & 255;
    if (d >= 0 && p < len) out[p++] = n & 255;
  }
  return out.buffer;
}

/** Resizes a local image (longest side 1280px) and returns JPEG bytes. */
export async function prepare(uri: string, width: number, height: number, maxSize = 1280): Promise<ArrayBuffer | null> {
  try {
    const ctx = ImageManipulator.manipulate(uri);
    if (Math.max(width, height) > maxSize) {
      ctx.resize(width >= height ? { width: maxSize, height: null } : { width: null, height: maxSize });
    }
    const img = await ctx.renderAsync();
    const out = await img.saveAsync({ format: SaveFormat.JPEG, compress: 0.82, base64: true });
    return out.base64 ? base64ToBytes(out.base64) : null;
  } catch {
    return null;
  }
}

export interface Picked { uri: string; width: number; height: number }

/** Opens the photo library (or camera). Returns picked images without uploading them. */
export async function pickImages(opts: { max?: number; camera?: boolean } = {}): Promise<Picked[]> {
  const max = opts.max ?? 1;
  if (opts.camera) {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) { toast("Allow camera access in Settings to take photos."); return []; }
    const r = await ImagePicker.launchCameraAsync({ mediaTypes: ["images"], quality: 1 });
    return r.canceled ? [] : r.assets.map((a) => ({ uri: a.uri, width: a.width, height: a.height }));
  }
  const r = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"], allowsMultipleSelection: max > 1, selectionLimit: max, quality: 1,
  });
  return r.canceled ? [] : r.assets.slice(0, max).map((a) => ({ uri: a.uri, width: a.width, height: a.height }));
}

/** Resizes and uploads a picked image; returns its public URL. */
export async function upload(p: Picked): Promise<string | null> {
  const bytes = await prepare(p.uri, p.width, p.height);
  if (!bytes) { toast("Couldn't read that photo. Try another one."); return null; }
  return uploadPhoto(bytes);
}

export function deletePhoto(ref: string) {
  if (/^https?:/.test(ref) && CLOUD) removePhoto(ref);
}
