// 見本版で lib/featureFlags.ts の代わりに使うもの（next.config.ts で差し替える）。
// 本番は Firebase の Storage を使えるときだけ画像を投稿できる（NEXT_PUBLIC_STORAGE_ENABLED）。
// 今の本番は使えない設定なので、見本版も本番に合わせて、画像の投稿とアバター画像の変更を出さない。
// 本番で使えるようにしたら true にする（見本版は画像をブラウザの中に保存する仕組み demo/firebase/storage.ts を持っている）

export const STORAGE_ENABLED: boolean = false;
