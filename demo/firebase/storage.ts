/* eslint-disable @typescript-eslint/no-unused-vars -- 本番の SDK と同じ呼び方にするため、見本版では使わない引数も受け取る */
import type { FirebaseApp } from './app';

// 見本版で firebase/storage の代わりに使うもの（next.config.ts で差し替える）。
// 画像はどこにも送らない。ブラウザの中で小さくして data: の URL にし、その URL を投稿やプロフィールに入れて
// ほかのデータと一緒に保存する（demo/store.ts。保存できる量を超えたときは、そこで知らせる）

const demoStorage = { name: 'demo' };
export type FirebaseStorage = typeof demoStorage;

export type StorageReference = { readonly fullPath: string; readonly name: string };
export type UploadMetadata = { contentType?: string };
export type UploadResult = { readonly ref: StorageReference; readonly metadata: { fullPath: string; contentType?: string } };

// 長い辺をこの大きさまで小さくする。アバター（avatars/…）は表示が小さいので、より小さくする
const MAX_SIDE = 1080;
const MAX_AVATAR_SIDE = 256;

// 書き込んだ画像（パス → data: の URL）。getDownloadURL で返す
const uploaded = new Map<string, string>();

export function getStorage(_app?: FirebaseApp): FirebaseStorage {
  return demoStorage;
}

// 見本版ではつながない
export function connectStorageEmulator(_storage: FirebaseStorage, _host: string, _port: number): void {}

export function ref(_storage: FirebaseStorage, path: string): StorageReference {
  return { fullPath: path, name: path.slice(path.lastIndexOf('/') + 1) };
}

async function shrink(file: Blob, maxSide: number): Promise<string> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error('画像を読み込めませんでした。別の画像を選んでください。');
  }
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext('2d');
  if (!context) throw new Error('画像を読み込めませんでした。別の画像を選んでください。');
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  // 透明な部分を残せる WebP にする。WebP で書き出せないブラウザでは、白地の JPEG にする
  const webp = canvas.toDataURL('image/webp', 0.82);
  if (webp.startsWith('data:image/webp')) return webp;
  context.globalCompositeOperation = 'destination-over';
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.82);
}

export async function uploadBytes(target: StorageReference, data: Blob, metadata?: UploadMetadata): Promise<UploadResult> {
  const maxSide = target.fullPath.startsWith('avatars/') ? MAX_AVATAR_SIDE : MAX_SIDE;
  uploaded.set(target.fullPath, await shrink(data, maxSide));
  return { ref: target, metadata: { fullPath: target.fullPath, contentType: metadata?.contentType } };
}

export async function getDownloadURL(target: StorageReference): Promise<string> {
  const url = uploaded.get(target.fullPath);
  if (!url) throw new Error('画像が見つかりません。もう一度選んでください。');
  uploaded.delete(target.fullPath);
  return url;
}
