// 見本版からの短い知らせ（使えない操作を押した・保存できる量を超えた）。案内の帯（DemoBanner）が画面に出す

export const UNAVAILABLE_MESSAGE = '見本版では使えません';

export const QUOTA_MESSAGE =
  'このブラウザに保存できる量を超えたため、保存できませんでした。画像の付いた投稿を消すか、［最初の状態に戻す］を押してください。';

type NoticeListener = (message: string) => void;

const listeners = new Set<NoticeListener>();

export function notify(message: string): void {
  for (const listener of listeners) listener(message);
}

export function notifyUnavailable(): void {
  notify(UNAVAILABLE_MESSAGE);
}

export function subscribeNotice(listener: NoticeListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
