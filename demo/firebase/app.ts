/* eslint-disable @typescript-eslint/no-unused-vars -- 本番の SDK と同じ呼び方にするため、見本版では使わない引数も受け取る */
// 見本版で firebase/app の代わりに使うもの（next.config.ts で差し替える）。
// 見本版ではどこにもつながないので、設定は受け取っても使わない

export type FirebaseOptions = Record<string, string | undefined>;
export type FirebaseApp = { readonly name: string; readonly options: FirebaseOptions };

const demoApp: FirebaseApp = { name: '[DEFAULT]', options: {} };

export function initializeApp(_options?: FirebaseOptions): FirebaseApp {
  return demoApp;
}

export function getApps(): FirebaseApp[] {
  return [demoApp];
}

export function getApp(): FirebaseApp {
  return demoApp;
}

// 本番の FirebaseError と同じく、原因を code に持つ（'not-found' など）
class DemoStoreError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.code = code;
    this.name = 'DemoStoreError';
  }
}

export { DemoStoreError as FirebaseError };
