// 見本版で lib/featureFlags.ts の代わりに使うもの（next.config.ts で差し替える）。
// 本番は Firebase の Storage を使えるときだけ画像を投稿できる（NEXT_PUBLIC_STORAGE_ENABLED）。
// 見本版は画像をブラウザの中に保存する（demo/firebase/storage.ts）ので、いつも使えるようにする

export const STORAGE_ENABLED: boolean = true;
