'use client';

import { useEffect, useState } from 'react';
import { subscribeNotice } from './notice';
import { startReactions } from './reactions';
import { resetDemo } from './store';
import './demo.css';

// 見本版の案内の帯。どの画面でもいちばん上に出す（閉じるボタンは付けない）。
// 使えない操作を押したときなどの短い知らせも、ここから画面の下に出す。
// 架空の利用者の反応（demo/reactions.ts）も、ここで動かし始める

const RESET_CONFIRM = '入力した内容を消して、見本の状態に戻します。よろしいですか？';
const NOTICE_MS = 3500;

export function DemoBanner() {
  const [notice, setNotice] = useState<{ id: number; message: string } | null>(null);

  useEffect(() => startReactions(), []);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const unsubscribe = subscribeNotice((message) => {
      setNotice((previous) => ({ id: (previous?.id ?? 0) + 1, message }));
      clearTimeout(timer);
      timer = setTimeout(() => setNotice(null), NOTICE_MS);
    });
    return () => {
      unsubscribe();
      clearTimeout(timer);
    };
  }, []);

  function handleReset() {
    if (window.confirm(RESET_CONFIRM)) resetDemo();
  }

  return (
    <>
      <div role="region" aria-label="見本版の案内" className="demo-banner">
        <div className="demo-banner__inner">
          <p className="demo-banner__text">見本版です。入力した内容はこのブラウザの中だけに保存され、どこにも送られません。</p>
          <button type="button" onClick={handleReset} className="demo-banner__reset">
            最初の状態に戻す
          </button>
        </div>
      </div>
      <div role="status" aria-live="polite" className="demo-notice-area">
        {notice && (
          <p key={notice.id} className="demo-notice">
            {notice.message}
          </p>
        )}
      </div>
    </>
  );
}
