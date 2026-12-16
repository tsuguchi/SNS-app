/* eslint-disable @typescript-eslint/no-unused-vars -- 本番の SDK と同じ呼び方にするため、見本版では使わない引数も受け取る */
import { GUEST_NAME, GUEST_UID } from '../guest';
import { notifyUnavailable, UNAVAILABLE_MESSAGE } from '../notice';
import type { FirebaseApp } from './app';

// 見本版で firebase/auth の代わりに使うもの（next.config.ts で差し替える）。
// 開くとすぐ「ゲスト」としてログインした状態になる。ログアウト・ログイン・登録・パスワードの再設定は使えない

// 本番の User のうち、アプリが使う項目だけを持つ
export type User = {
  readonly uid: string;
  readonly displayName: string | null;
  readonly email: string | null;
  readonly photoURL: string | null;
  readonly isAnonymous: boolean;
};

export type UserCredential = { readonly user: User };
export type Unsubscribe = () => void;

const GUEST: User = { uid: GUEST_UID, displayName: GUEST_NAME, email: null, photoURL: null, isAnonymous: true };

const demoAuth = { name: 'demo', currentUser: GUEST as User | null };
export type Auth = typeof demoAuth;

export function getAuth(_app?: FirebaseApp): Auth {
  return demoAuth;
}

// 見本版ではつながない
export function connectAuthEmulator(_auth: Auth, _url: string, _options?: { disableWarnings?: boolean }): void {}

export function onAuthStateChanged(_auth: Auth, next: (user: User | null) => void): Unsubscribe {
  let active = true;
  // 本番と同じく、ログインの状態はあとから知らせる
  queueMicrotask(() => {
    if (active) next(GUEST);
  });
  return () => {
    active = false;
  };
}

// ログアウトは見本版では使えない。知らせを出し、そのあとの処理（ログイン画面へ移る）に進まないよう、終わらないままにする
export function signOut(_auth: Auth): Promise<void> {
  notifyUnavailable();
  return new Promise(() => {});
}

function unavailable(): Promise<never> {
  notifyUnavailable();
  return Promise.reject(new Error(UNAVAILABLE_MESSAGE));
}

// 見本版ではログイン・登録・パスワードの再設定の画面を出さない（scripts/demo-loader.cjs）。呼ばれたときは使えないと知らせる
export function signInWithEmailAndPassword(_auth: Auth, _email: string, _password: string): Promise<UserCredential> {
  return unavailable();
}

export function createUserWithEmailAndPassword(_auth: Auth, _email: string, _password: string): Promise<UserCredential> {
  return unavailable();
}

export function sendPasswordResetEmail(_auth: Auth, _email: string): Promise<void> {
  return unavailable();
}
