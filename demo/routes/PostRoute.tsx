'use client';

import PostDetailPage from '@/app/(main)/post/[id]/page.tsx?demo-original';
import { useRouteParam } from './useRouteParam';

// 見本版の /post/[id]。本番の画面（app/(main)/post/[id]/page.tsx）をそのまま使い、ID は URL から渡す。
// ID が変わったら、本番の画面を作り直す（前の投稿の内容を残さない）
export default function PostRoute() {
  const params = useRouteParam('/post/', 'id');
  return <PostDetailPage key={params.value.id} params={params} />;
}
