'use client';

import { useEffect, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/AuthProvider';
import { Sidebar } from '@/components/Sidebar';
import { ComposerProvider } from '@/components/ComposerProvider';
import { RightPane } from '@/components/RightPane';
import { MobileHeader, MobileTabBar } from '@/components/MobileNav';

export default function MainLayout({ children }: { children: ReactNode }) {
  const { firebaseUser, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !firebaseUser) router.replace('/login');
  }, [loading, firebaseUser, router]);

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center text-text-secondary">読み込み中...</div>;
  }
  if (!firebaseUser) return null;

  return (
    <ComposerProvider>
      {/* スマホの幅（md 未満）は 1 列にし、左のメニューの代わりに上の帯と下のタブを出す */}
      <div className="flex min-h-screen flex-col md:block">
        <MobileHeader />
        <div className="grid flex-1 grid-cols-1 md:grid-cols-[260px_1fr] lg:grid-cols-[260px_minmax(0,600px)_340px] w-full max-w-[1300px] mx-auto md:min-h-screen">
          <Sidebar />
          <main className="min-w-0 pb-[calc(6rem+env(safe-area-inset-bottom))] md:pb-0 md:border-r md:border-border lg:border-r-0 lg:border-x">
            {children}
          </main>
          <RightPane />
        </div>
      </div>
      <MobileTabBar />
    </ComposerProvider>
  );
}
