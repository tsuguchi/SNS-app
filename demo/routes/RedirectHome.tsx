'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

// 見本版では、ログイン・新規登録・パスワードを忘れた画面を出さない（scripts/demo-loader.cjs）。
// その URL に来たら、ゲストとしてホームへ移す
export default function RedirectHome() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/');
  }, [router]);

  return <div className="demo-redirect">ホームへ移動しています…</div>;
}
