import { notify, QUOTA_MESSAGE } from './notice';
import { createSeed } from './seed';
import { decodeValue, encodeValue, type DocData } from './values';

// 見本版のデータの置き場。文書のパス（posts/abc など）と中身の組をメモリに持ち、書き込むたびに localStorage に保存する。
// サーバーには何も送らない

export const STORAGE_KEY = 'sns-demo:v1';
const FORMAT_VERSION = 1;

type Docs = Map<string, DocData>;

// 書き込みのあとに知らせる内容。changes は書き込んだ文書（null は削除）、before は書き込む前の中身
export type WrittenEvent = {
  changes: ReadonlyMap<string, DocData | null>;
  before: ReadonlyMap<string, DocData | undefined>;
};

function storage(): Storage | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    // ブラウザの設定で使えないときは、メモリだけで動かす（再読み込みで見本の状態に戻る）
    return null;
  }
}

function readSaved(): Docs | null {
  const raw = storage()?.getItem(STORAGE_KEY);
  if (!raw) return null;
  try {
    const saved = JSON.parse(raw) as { v?: unknown; docs?: unknown };
    if (saved.v !== FORMAT_VERSION || typeof saved.docs !== 'object' || saved.docs === null) return null;
    return new Map(Object.entries(saved.docs).map(([path, data]) => [path, decodeValue(data) as DocData]));
  } catch {
    return null;
  }
}

function serialize(target: Docs): string {
  return JSON.stringify({
    v: FORMAT_VERSION,
    docs: Object.fromEntries([...target].map(([path, data]) => [path, encodeValue(data)])),
  });
}

// 保存する。保存できる量を超えたときは false
function save(target: Docs): boolean {
  const place = storage();
  if (!place) return true;
  try {
    place.setItem(STORAGE_KEY, serialize(target));
    return true;
  } catch {
    return false;
  }
}

function seeded(): Docs {
  const fresh = new Map(Object.entries(createSeed(new Date())));
  save(fresh);
  return fresh;
}

// 画面を書き出すとき（サーバー側）は置き場を使わない。ブラウザで初めて読んだときに用意する
let docs: Docs | null = null;

function current(): Docs {
  docs ??= readSaved() ?? seeded();
  return docs;
}

const replacedListeners = new Set<() => void>();
const writtenListeners = new Set<(event: WrittenEvent) => void>();

function replaceAll(next: Docs): void {
  docs = next;
  for (const listener of replacedListeners) listener();
}

export class DemoStorageFullError extends Error {
  constructor() {
    super(QUOTA_MESSAGE);
    this.name = 'DemoStorageFullError';
  }
}

export function readDoc(path: string): DocData | undefined {
  return current().get(path);
}

export function docPaths(): string[] {
  return [...current().keys()];
}

// まとめて書き込む。null は削除。保存できる量を超えたときは、どれも書き込まずに知らせを出してエラーにする
export function writeDocs(changes: ReadonlyMap<string, DocData | null>): void {
  const target = current();
  const before = new Map<string, DocData | undefined>();
  const next = new Map(target);
  for (const [path, data] of changes) {
    before.set(path, target.get(path));
    if (data === null) next.delete(path);
    else next.set(path, data);
  }
  if (!save(next)) {
    notify(QUOTA_MESSAGE);
    throw new DemoStorageFullError();
  }
  docs = next;
  for (const listener of writtenListeners) {
    try {
      listener({ changes, before });
    } catch (error) {
      console.error(error);
    }
  }
}

// 置き場の中身がまるごと入れ替わったとき（ほかのタブで変わった・見本の状態に戻した）に知らせる
export function onDocsReplaced(listener: () => void): () => void {
  replacedListeners.add(listener);
  return () => {
    replacedListeners.delete(listener);
  };
}

// 書き込んだあとに知らせる（架空の利用者の反応 demo/reactions.ts が使う）
export function onDocsWritten(listener: (event: WrittenEvent) => void): () => void {
  writtenListeners.add(listener);
  return () => {
    writtenListeners.delete(listener);
  };
}

// 入力した内容を消して、見本の状態に戻す（画面は読み込み直さない。確かめ用）
export function restoreSeed(): void {
  storage()?.removeItem(STORAGE_KEY);
  replaceAll(seeded());
}

// 案内の帯の［最初の状態に戻す］。保存した内容を消し、ホームから読み込み直す。
// 読み込み直すと、見本のデータが入った状態で始まる
export function resetDemo(): void {
  storage()?.removeItem(STORAGE_KEY);
  window.location.assign('/');
}

// 同じブラウザのほかのタブで変えた内容を、このタブにも反映する
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key !== STORAGE_KEY || event.newValue === null || docs === null) return;
    const saved = readSaved();
    if (saved) replaceAll(saved);
  });
}
