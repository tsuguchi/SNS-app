/* eslint-disable @typescript-eslint/no-unused-vars -- 本番の SDK と同じ呼び方にするため、見本版では使わない引数も受け取る */
import { docPaths, onDocsReplaced, readDoc, writeDocs } from '../store';
import { cloneValue, encodeValue, Timestamp, type DocData } from '../values';
import { FirebaseError, type FirebaseApp } from './app';

// 見本版で firebase/firestore の代わりに使う、ブラウザの中だけで動く小さなデータベース（next.config.ts で差し替える）。
// 本番のコード（app/・components/・lib/）が使う機能だけを、本番と同じ呼び方・同じ結果で使えるようにしている。
// - 参照：doc・collection・documentId
// - クエリ：query・where（==・in・>=・<=・>・<）・orderBy・limit・startAfter
// - 読み取り：getDoc・getDocs・getCountFromServer
// - 書き込み：setDoc・addDoc・updateDoc・deleteDoc・writeBatch・runTransaction。特別な値：serverTimestamp・increment
// - 購読：onSnapshot。本番と同じく、結果が変わったときだけ知らせる
// データは ../store.ts が持つ

export { Timestamp };

export type DocumentData = DocData;
export type Unsubscribe = () => void;

const demoDb = { type: 'demo-db' as const };
export type Firestore = typeof demoDb;

const ID_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';

function autoId(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(20)), (byte) => ID_CHARS[byte % ID_CHARS.length]).join('');
}

function lastSegment(path: string): string {
  return path.slice(path.lastIndexOf('/') + 1);
}

function parentPath(path: string): string {
  const index = path.lastIndexOf('/');
  return index < 0 ? '' : path.slice(0, index);
}

export function getFirestore(_app?: FirebaseApp): Firestore {
  return demoDb;
}

// 見本版ではつながない
export function connectFirestoreEmulator(_db: Firestore, _host: string, _port: number): void {}

// ---- 参照 ----

export class DocumentReference {
  readonly type = 'document';
  readonly path: string;

  constructor(path: string) {
    this.path = path;
  }

  get id(): string {
    return lastSegment(this.path);
  }

  get parent(): CollectionReference {
    return new CollectionReference(parentPath(this.path));
  }
}

export class CollectionReference {
  readonly type = 'collection';
  readonly path: string;

  constructor(path: string) {
    this.path = path;
  }

  get id(): string {
    return lastSegment(this.path);
  }
}

function checkSegments(parts: string[], documentPath: boolean): string {
  if (parts.length === 0 || parts.some((part) => !part) || parts.length % 2 !== (documentPath ? 0 : 1)) {
    throw new Error(`${documentPath ? '文書' : 'コレクション'}の参照が正しくありません：${parts.join('/')}`);
  }
  return parts.join('/');
}

export function doc(parent: Firestore | CollectionReference, ...segments: string[]): DocumentReference {
  const base = parent instanceof CollectionReference ? parent.path.split('/') : [];
  const parts = [...base, ...segments.flatMap((segment) => segment.split('/'))];
  // コレクションだけを渡したときは、新しい ID を付ける
  if (parent instanceof CollectionReference && segments.length === 0) parts.push(autoId());
  return new DocumentReference(checkSegments(parts, true));
}

export function collection(_db: Firestore, ...segments: string[]): CollectionReference {
  return new CollectionReference(checkSegments(segments.flatMap((segment) => segment.split('/')), false));
}

// where(documentId(), 'in', [...]) で文書の ID を比べるための目印
export class FieldPath {
  readonly isDocumentId = true;
}

export function documentId(): FieldPath {
  return new FieldPath();
}

// ---- クエリ ----

export type WhereFilterOp = '==' | 'in' | '>=' | '<=' | '>' | '<';
export type OrderByDirection = 'asc' | 'desc';

type Constraint =
  | { kind: 'where'; field: string | FieldPath; op: WhereFilterOp; value: unknown }
  | { kind: 'orderBy'; field: string; direction: OrderByDirection }
  | { kind: 'limit'; count: number }
  | { kind: 'startAfter'; snapshot: DocumentSnapshot };

export class QueryConstraint {
  readonly constraint: Constraint;

  constructor(constraint: Constraint) {
    this.constraint = constraint;
  }
}

export class Query {
  readonly type = 'query';
  readonly collectionPath: string;
  readonly constraints: readonly Constraint[];

  constructor(collectionPath: string, constraints: readonly Constraint[] = []) {
    this.collectionPath = collectionPath;
    this.constraints = constraints;
  }
}

const SUPPORTED_OPS: readonly string[] = ['==', 'in', '>=', '<=', '>', '<'];

export function where(field: string | FieldPath, op: WhereFilterOp, value: unknown): QueryConstraint {
  if (!SUPPORTED_OPS.includes(op)) throw new Error(`見本版の where は ${SUPPORTED_OPS.join('・')} に対応しています（"${op}"）`);
  if (op === 'in' && (!Array.isArray(value) || value.length === 0 || value.length > 30)) {
    throw new FirebaseError('invalid-argument', "'in' には 1〜30 件の配列を渡してください。");
  }
  return new QueryConstraint({ kind: 'where', field, op, value });
}

export function orderBy(field: string, direction: OrderByDirection = 'asc'): QueryConstraint {
  return new QueryConstraint({ kind: 'orderBy', field, direction });
}

export function limit(count: number): QueryConstraint {
  return new QueryConstraint({ kind: 'limit', count });
}

export function startAfter(snapshot: DocumentSnapshot): QueryConstraint {
  return new QueryConstraint({ kind: 'startAfter', snapshot });
}

function toQuery(target: CollectionReference | Query): Query {
  return target instanceof CollectionReference ? new Query(target.path) : target;
}

export function query(base: CollectionReference | Query, ...constraints: QueryConstraint[]): Query {
  const target = toQuery(base);
  return new Query(target.collectionPath, [...target.constraints, ...constraints.map((item) => item.constraint)]);
}

// ---- 読み取り ----

export class DocumentSnapshot {
  readonly ref: DocumentReference;
  readonly metadata = { hasPendingWrites: false, fromCache: false };
  protected readonly stored: DocData | undefined;

  constructor(ref: DocumentReference, data: DocData | undefined) {
    this.ref = ref;
    this.stored = data;
  }

  get id(): string {
    return this.ref.id;
  }

  exists(): this is QueryDocumentSnapshot {
    return this.stored !== undefined;
  }

  data(): DocumentData | undefined {
    return this.stored === undefined ? undefined : cloneValue(this.stored);
  }

  get(field: string): unknown {
    return this.stored?.[field];
  }
}

export class QueryDocumentSnapshot extends DocumentSnapshot {
  data(): DocumentData {
    return cloneValue(this.stored ?? {});
  }
}

export class QuerySnapshot {
  readonly docs: QueryDocumentSnapshot[];
  readonly metadata = { hasPendingWrites: false, fromCache: false };

  constructor(docs: QueryDocumentSnapshot[]) {
    this.docs = docs;
  }

  get size(): number {
    return this.docs.length;
  }

  get empty(): boolean {
    return this.docs.length === 0;
  }

  forEach(callback: (snapshot: QueryDocumentSnapshot) => void): void {
    this.docs.forEach(callback);
  }
}

// 並べ替えの順。本番と同じく、null → 真偽 → 数 → 日時 → 文字列
function typeRank(value: unknown): number {
  if (value === null || value === undefined) return 0;
  if (typeof value === 'boolean') return 1;
  if (typeof value === 'number') return 2;
  if (value instanceof Timestamp) return 3;
  if (typeof value === 'string') return 4;
  return 5;
}

function compareValues(a: unknown, b: unknown): number {
  const rankDifference = typeRank(a) - typeRank(b);
  if (rankDifference !== 0) return rankDifference;
  if (a instanceof Timestamp && b instanceof Timestamp) return a.toMillis() - b.toMillis();
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  if (typeof a === 'boolean' && typeof b === 'boolean') return Number(a) - Number(b);
  if (typeof a === 'string' && typeof b === 'string') return a < b ? -1 : a > b ? 1 : 0;
  return 0;
}

function sameValue(a: unknown, b: unknown): boolean {
  return JSON.stringify(encodeValue(a)) === JSON.stringify(encodeValue(b));
}

function fieldValue(path: string, data: DocData, field: string | FieldPath): unknown {
  return field instanceof FieldPath ? lastSegment(path) : data[field];
}

function matches(path: string, data: DocData, filter: Extract<Constraint, { kind: 'where' }>): boolean {
  const value = fieldValue(path, data, filter.field);
  if (filter.op === '==') return sameValue(value, filter.value);
  if (filter.op === 'in') return (filter.value as unknown[]).some((item) => sameValue(value, item));
  // 範囲の比べ方は、本番と同じく同じ種類の値どうしだけ
  if (value === undefined || typeRank(value) !== typeRank(filter.value)) return false;
  const result = compareValues(value, filter.value);
  if (filter.op === '>=') return result >= 0;
  if (filter.op === '<=') return result <= 0;
  if (filter.op === '>') return result > 0;
  return result < 0;
}

function runQuery(target: Query): QuerySnapshot {
  const filters = target.constraints.filter((item) => item.kind === 'where');
  const orders = target.constraints.filter((item) => item.kind === 'orderBy');
  const cursor = target.constraints.findLast((item) => item.kind === 'startAfter');
  const max = target.constraints.findLast((item) => item.kind === 'limit');
  const lastDirection = orders.at(-1)?.direction ?? 'asc';

  const compareEntries = ([pathA, dataA]: readonly [string, DocData], [pathB, dataB]: readonly [string, DocData]) => {
    for (const order of orders) {
      const result = compareValues(dataA[order.field], dataB[order.field]);
      if (result !== 0) return order.direction === 'desc' ? -result : result;
    }
    // 同じ値のときは文書の ID の順
    const byId = pathA < pathB ? -1 : pathA > pathB ? 1 : 0;
    return lastDirection === 'desc' ? -byId : byId;
  };

  let entries = docPaths()
    .filter((path) => parentPath(path) === target.collectionPath)
    .map((path) => [path, readDoc(path)!] as const)
    .filter(([path, data]) => filters.every((filter) => matches(path, data, filter)))
    // 本番と同じく、並べ替えに使う項目がない文書は結果に入れない
    .filter(([, data]) => orders.every((order) => data[order.field] !== undefined))
    .sort(compareEntries);

  if (cursor) {
    const after: readonly [string, DocData] = [cursor.snapshot.ref.path, cursor.snapshot.data() ?? {}];
    entries = entries.filter((entry) => compareEntries(entry, after) > 0);
  }
  if (max) entries = entries.slice(0, max.count);

  return new QuerySnapshot(entries.map(([path, data]) => new QueryDocumentSnapshot(new DocumentReference(path), data)));
}

function readDocument(ref: DocumentReference): DocumentSnapshot {
  const data = readDoc(ref.path);
  return data === undefined ? new DocumentSnapshot(ref, undefined) : new QueryDocumentSnapshot(ref, data);
}

export async function getDoc(ref: DocumentReference): Promise<DocumentSnapshot> {
  return readDocument(ref);
}

export async function getDocs(target: CollectionReference | Query): Promise<QuerySnapshot> {
  return runQuery(toQuery(target));
}

export type AggregateQuerySnapshot = { data(): { count: number } };

export async function getCountFromServer(target: CollectionReference | Query): Promise<AggregateQuerySnapshot> {
  const count = runQuery(toQuery(target)).size;
  return { data: () => ({ count }) };
}

// ---- 書き込み ----

export class FieldValue {
  readonly kind: 'serverTimestamp' | 'increment';
  readonly amount: number;

  constructor(kind: 'serverTimestamp' | 'increment', amount = 0) {
    this.kind = kind;
    this.amount = amount;
  }
}

export function serverTimestamp(): FieldValue {
  return new FieldValue('serverTimestamp');
}

export function increment(amount: number): FieldValue {
  return new FieldValue('increment', amount);
}

export type WithFieldValue = { [field: string]: unknown };

type Write =
  | { op: 'set'; path: string; data: WithFieldValue }
  | { op: 'update'; path: string; data: WithFieldValue }
  | { op: 'delete'; path: string };

function resolveValue(value: unknown, previous: unknown, now: Timestamp): unknown {
  if (!(value instanceof FieldValue)) return cloneValue(value);
  if (value.kind === 'serverTimestamp') return now;
  return (typeof previous === 'number' ? previous : 0) + value.amount;
}

// 書き込みをまとめて反映する。途中で失敗したら、どれも反映しない
async function commitWrites(writes: readonly Write[]): Promise<void> {
  const now = Timestamp.now();
  const changes = new Map<string, DocData | null>();
  const latest = (path: string) => (changes.has(path) ? changes.get(path) ?? undefined : readDoc(path));

  for (const write of writes) {
    if (write.op === 'delete') {
      changes.set(write.path, null);
      continue;
    }
    const existing = latest(write.path);
    if (write.op === 'update' && !existing) {
      throw new FirebaseError('not-found', `更新する文書がありません：${write.path}`);
    }
    const next: DocData = write.op === 'update' ? { ...existing } : {};
    for (const [field, value] of Object.entries(write.data)) {
      // 本番と同じく、undefined の項目は書き込めない
      if (value === undefined) throw new FirebaseError('invalid-argument', `項目 ${field} が undefined です。`);
      next[field] = resolveValue(value, existing?.[field], now);
    }
    changes.set(write.path, next);
  }

  writeDocs(changes);
  await notifyListeners();
}

export async function setDoc(ref: DocumentReference, data: WithFieldValue): Promise<void> {
  await commitWrites([{ op: 'set', path: ref.path, data }]);
}

export async function addDoc(parent: CollectionReference, data: WithFieldValue): Promise<DocumentReference> {
  const ref = doc(parent);
  await setDoc(ref, data);
  return ref;
}

export async function updateDoc(ref: DocumentReference, data: WithFieldValue): Promise<void> {
  await commitWrites([{ op: 'update', path: ref.path, data }]);
}

export async function deleteDoc(ref: DocumentReference): Promise<void> {
  await commitWrites([{ op: 'delete', path: ref.path }]);
}

export class WriteBatch {
  protected readonly writes: Write[] = [];

  set(ref: DocumentReference, data: WithFieldValue): this {
    this.writes.push({ op: 'set', path: ref.path, data });
    return this;
  }

  update(ref: DocumentReference, data: WithFieldValue): this {
    this.writes.push({ op: 'update', path: ref.path, data });
    return this;
  }

  delete(ref: DocumentReference): this {
    this.writes.push({ op: 'delete', path: ref.path });
    return this;
  }

  async commit(): Promise<void> {
    await commitWrites(this.writes);
  }
}

export function writeBatch(_db: Firestore): WriteBatch {
  return new WriteBatch();
}

// 読み取りのあとに書き込む。見本版では割り込む書き込みがないので、読んだ内容のまま書き込む
export class Transaction extends WriteBatch {
  async get(ref: DocumentReference): Promise<DocumentSnapshot> {
    return readDocument(ref);
  }
}

export async function runTransaction<T>(_db: Firestore, updateFunction: (transaction: Transaction) => Promise<T>): Promise<T> {
  const transaction = new Transaction();
  const result = await updateFunction(transaction);
  await transaction.commit();
  return result;
}

// ---- 購読 ----

type Listener = {
  target: DocumentReference | Query;
  next: (snapshot: never) => void;
  error?: (error: Error) => void;
  // 前回知らせた結果。同じなら知らせない
  lastKey: string | null;
};

const listeners = new Set<Listener>();

function snapshotKey(snapshot: DocumentSnapshot | QuerySnapshot): string {
  const entries =
    snapshot instanceof QuerySnapshot
      ? snapshot.docs.map((item) => [item.ref.path, encodeValue(item.data())])
      : [[snapshot.ref.path, snapshot.exists() ? encodeValue(snapshot.data()) : null]];
  return JSON.stringify(entries);
}

function deliver(listener: Listener): void {
  if (!listeners.has(listener)) return;
  let snapshot: DocumentSnapshot | QuerySnapshot;
  try {
    snapshot = listener.target instanceof DocumentReference ? readDocument(listener.target) : runQuery(listener.target);
  } catch (error) {
    // 本番と同じく、読めなくなった購読はエラーを知らせて終わる
    listeners.delete(listener);
    listener.error?.(error as Error);
    return;
  }
  const key = snapshotKey(snapshot);
  if (key === listener.lastKey) return;
  listener.lastKey = key;
  try {
    (listener.next as (value: DocumentSnapshot | QuerySnapshot) => unknown)(snapshot);
  } catch (error) {
    console.error(error);
  }
}

// 書き込みのあと、すべての購読に新しい結果を知らせる。書き込みの完了より先に知らせるのは本番と同じ
function notifyListeners(): Promise<void> {
  return new Promise((resolve) => {
    queueMicrotask(() => {
      for (const listener of [...listeners]) deliver(listener);
      resolve();
    });
  });
}

onDocsReplaced(() => {
  void notifyListeners();
});

export function onSnapshot(
  target: DocumentReference,
  next: (snapshot: DocumentSnapshot) => void,
  error?: (error: Error) => void,
): Unsubscribe;
export function onSnapshot(
  target: CollectionReference | Query,
  next: (snapshot: QuerySnapshot) => void,
  error?: (error: Error) => void,
): Unsubscribe;
export function onSnapshot(
  target: DocumentReference | CollectionReference | Query,
  next: ((snapshot: DocumentSnapshot) => void) | ((snapshot: QuerySnapshot) => void),
  error?: (error: Error) => void,
): Unsubscribe {
  const listener: Listener = {
    target: target instanceof DocumentReference ? target : toQuery(target),
    next,
    error,
    lastKey: null,
  };
  listeners.add(listener);
  // 本番と同じく、最初の結果もあとから知らせる
  queueMicrotask(() => deliver(listener));
  return () => {
    listeners.delete(listener);
  };
}
