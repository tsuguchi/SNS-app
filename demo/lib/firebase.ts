import { getApp, type FirebaseApp } from '../firebase/app';
import { getAuth, type Auth } from '../firebase/auth';
import { getFirestore, type Firestore } from '../firebase/firestore';
import { getStorage, type FirebaseStorage } from '../firebase/storage';

// 見本版で lib/firebase.ts の代わりに使うもの（next.config.ts で差し替える）。
// 本番の lib/firebase.ts は Firebase の設定値（NEXT_PUBLIC_FIREBASE_*）を読むので、見本版の書き出しに入れないよう差し替える。
// 返すのは、ブラウザの中だけで動く見本用のもの（demo/firebase/）

export function firebaseApp(): FirebaseApp {
  return getApp();
}

export function auth(): Auth {
  return getAuth();
}

export function db(): Firestore {
  return getFirestore();
}

export function storage(): FirebaseStorage {
  return getStorage();
}
