'use client';

import { useMemo } from 'react';
import { usePathname } from 'next/navigation';

// 見本版の書き出しでは、投稿・プロフィールの画面は仮の URL（/post/_ など）で 1 つだけ書き出し、
// ほかの URL でもそのファイルを返す（demo/worker.js）。そのため、本当の ID・名前は URL から取る。
// 本番の画面は params を Promise で受け取って use() で読むので、すでに値の決まった Promise にして渡す
// （status・value を付けておくと、React は待たずにその値を使う）

type Resolved<T> = Promise<T> & { status: 'fulfilled'; value: T };

export function useRouteParam<K extends string>(prefix: string, key: K): Resolved<Record<K, string>> {
  const pathname = usePathname() ?? '';
  const raw = pathname.startsWith(prefix) ? pathname.slice(prefix.length).split('/')[0] : '';
  const value = safeDecode(raw);
  return useMemo(() => {
    const params = { [key]: value } as Record<K, string>;
    return Object.assign(Promise.resolve(params), { status: 'fulfilled' as const, value: params });
  }, [key, value]);
}

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}
