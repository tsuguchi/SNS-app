// 見本版で、本番の画面のファイルを ?demo-original 付きで読み込むときの型（demo/routes/）。
// ?demo-original を付けると、見本版の変換（scripts/demo-loader.cjs）を通さない本番のままの画面になる

declare module '@/app/(main)/post/[id]/page.tsx?demo-original' {
  const PostDetailPage: (props: { params: Promise<{ id: string }> }) => React.ReactNode;
  export default PostDetailPage;
}

declare module '@/app/(main)/profile/[username]/page.tsx?demo-original' {
  const ProfilePage: (props: { params: Promise<{ username: string }> }) => React.ReactNode;
  export default ProfilePage;
}
