import { PHOTOS } from '../../data/photos';
import { getFile } from './store';

/** Photos she adds: one line each in this file, and the picture beside it under its key. */
export const UPLOADS = 'src/data/editable/uploads.json';
export const pictureOf = (key: string) => `src/assets/uploads/${key}.jpg`;

export interface Upload { key: string; title: string; alt: string; credit?: string; place?: string; year?: string; note?: string }

/** Read fresh, so a photo added a minute ago counts before the site has rebuilt. */
export async function readUploads() {
  const file = await getFile(UPLOADS);
  return { file, items: (file ? JSON.parse(file.text).items : []) as Upload[] };
}
export const allKeys = (items: Upload[]) => [...new Set([...items.map((u) => u.key), ...Object.keys(PHOTOS)])];

/**
 * Size of a JPEG, or null if it is not a whole one. A damaged file would stop
 * the site from building, so nothing else gets saved.
 */
export function jpegSize(b: Buffer): { width: number; height: number } | null {
  if (b.length < 1000 || b.readUInt16BE(0) !== 0xffd8 || b.readUInt16BE(b.length - 2) !== 0xffd9) return null;
  for (let i = 2; i + 9 < b.length; ) {
    if (b[i] !== 0xff) return null;
    const m = b[i + 1]!;
    if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return { height: b.readUInt16BE(i + 5), width: b.readUInt16BE(i + 7) };
    i += 2 + b.readUInt16BE(i + 2);
  }
  return null;
}
