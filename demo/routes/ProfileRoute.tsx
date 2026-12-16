'use client';

import ProfilePage from '@/app/(main)/profile/[username]/page.tsx?demo-original';
import { useRouteParam } from './useRouteParam';

// 見本版の /profile/[username]。本番の画面（app/(main)/profile/[username]/page.tsx）をそのまま使い、名前は URL から渡す。
// 名前が変わったら、本番の画面を作り直す（前の人の内容を残さない）
export default function ProfileRoute() {
  const params = useRouteParam('/profile/', 'username');
  return <ProfilePage key={params.value.username} params={params} />;
}
