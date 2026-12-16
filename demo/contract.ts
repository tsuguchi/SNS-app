// 見本版で差し替える lib/ のモジュールが、本番と同じ名前で書き出しているかを、型の検査で確かめる。
// 型そのものが合うかは、tsconfig.demo.json で本番のコード全体を見本用のモジュールに向けて検査して確かめる
// （npm run build:demo の型の検査）。このファイルは型だけで、どこからも読み込まれない

import type * as ProdFeatureFlags from '../lib/featureFlags';
import type * as ProdFirebase from '../lib/firebase';
import type * as DemoFeatureFlags from './lib/featureFlags';
import type * as DemoFirebase from './lib/firebase';

type Assert<T extends true> = T;
type SameKeys<A, B> = [Exclude<keyof A, keyof B> | Exclude<keyof B, keyof A>] extends [never] ? true : false;

export type DemoModulesMatchProd = [
  Assert<SameKeys<typeof DemoFirebase, typeof ProdFirebase>>,
  Assert<SameKeys<typeof DemoFeatureFlags, typeof ProdFeatureFlags>>,
];
