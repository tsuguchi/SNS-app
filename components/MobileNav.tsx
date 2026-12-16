'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { signOut } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { useAuth } from '@/components/AuthProvider';
import { useComposer } from '@/components/ComposerProvider';
import { useUnreadNotifications } from '@/lib/useUnreadNotifications';

/*
 * スマホの幅（md 未満）で、左のメニュー（Sidebar）の代わりに出す部品。
 * 上の帯（アプリ名とログアウト）と、画面の下に固定するタブ・投稿のボタン。
 * 未読の数は Sidebar と同じ購読を使う（Firestore の SDK が同じ条件の購読を 1 つにまとめるので、読む回数は増えない）。
 */

export function MobileHeader() {
  const router = useRouter();
  const { appUser } = useAuth();

  async function handleLogout() {
    await signOut(auth());
    router.push('/login');
  }

  return (
    <header className="md:hidden flex items-center justify-between gap-3 border-b border-border px-4 py-2">
      <span className="text-lg font-extrabold text-primary">SNS-app</span>
      <div className="flex min-w-0 items-center gap-2">
        {appUser && <span className="truncate text-xs text-text-secondary">@{appUser.username}</span>}
        <button
          onClick={handleLogout}
          className="flex-none border border-border hover:bg-bg-hover rounded-full px-3 py-1 text-xs font-bold"
        >
          ログアウト
        </button>
      </div>
    </header>
  );
}

export function MobileTabBar() {
  const pathname = usePathname();
  const { appUser, firebaseUser } = useAuth();
  const { openComposer } = useComposer();
  const unread = useUnreadNotifications(firebaseUser?.uid);

  const tab = (href: string, icon: string, label: string, badge = 0) => {
    const active = pathname === href || (href !== '/' && pathname?.startsWith(href));
    return (
      <Link
        href={href}
        aria-current={active ? 'page' : undefined}
        className={`relative flex flex-1 flex-col items-center justify-center gap-0.5 text-[11px] ${
          active ? 'font-bold text-text' : 'text-text-secondary'
        }`}
      >
        <span aria-hidden className="text-xl leading-none">
          {icon}
        </span>
        <span>{label}</span>
        {badge > 0 && (
          <span className="absolute top-1 left-1/2 ml-2 bg-primary text-white text-[10px] font-bold rounded-full min-w-[18px] h-[18px] px-1 flex items-center justify-center">
            {badge > 99 ? '99+' : badge}
          </span>
        )}
      </Link>
    );
  };

  return (
    <>
      <button
        onClick={() => openComposer()}
        className="md:hidden fixed right-4 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-30 bg-primary hover:bg-primary-hover text-white font-bold rounded-full px-5 py-3 shadow-[0_4px_12px_rgba(0,0,0,0.5)]"
      >
        ＋ 投稿
      </button>
      <nav
        aria-label="メニュー"
        className="md:hidden fixed inset-x-0 bottom-0 z-30 flex h-[calc(3.5rem+env(safe-area-inset-bottom))] border-t border-border bg-background pb-[env(safe-area-inset-bottom)]"
      >
        {tab('/', '🏠', 'ホーム')}
        {tab('/search', '🔍', '検索')}
        {tab('/notifications', '🔔', '通知', unread)}
        {appUser && tab(`/profile/${appUser.username}`, '👤', 'プロフィール')}
      </nav>
    </>
  );
}
