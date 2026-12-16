import { followUser } from '@/lib/follows';
import { createPost, toggleLike } from '@/lib/posts';
import { GUEST_UID } from './guest';
import { SEED_USERS } from './seed';
import { onDocsWritten, readDoc, type WrittenEvent } from './store';

// 架空の利用者の反応。ゲストが投稿・返信・フォローしたとき、少しあとに誰かがいいね・返信・フォローを返す。
// 控えめにするため、毎回ではなく、決めた割合で起こす。書き込みは本番と同じ lib/ の関数を使うので、
// 通知も本番と同じように作られ、画面（通知の件数・タイムライン）にそのまま届く

const REPLIES = [
  'いいですね！',
  'わかります、それ。',
  'おつかれさまです！',
  'なるほど、参考になります。',
  '続きも楽しみにしています。',
  '今度ぜひ詳しく教えてください。',
  'すてきです。',
];

export type ReactionOptions = {
  // 0 以上 1 未満の乱数（確かめのときに差し替える）
  random?: () => number;
  // 反応までの時間（ミリ秒）をそのまま使うか。確かめのときは 0 にする
  delayScale?: number;
};

const BOT_UIDS = SEED_USERS.map((user) => user.uid).filter((uid) => uid !== GUEST_UID);

// 起こる割合と、反応までの時間（ミリ秒、下限と上限）
const FIRST_POST_LIKE = 1;
const POST_LIKE = 0.6;
const POST_REPLY = 0.35;
const REPLY_LIKE = 0.5;
const FOLLOW_BACK = 0.5;
const LIKE_DELAY: [number, number] = [3000, 6000];
const REPLY_DELAY: [number, number] = [8000, 14000];
const FOLLOW_DELAY: [number, number] = [4000, 8000];

function isFollowing(followerId: string, followingId: string): boolean {
  return readDoc(`follows/${followerId}__${followingId}`) !== undefined;
}

function isLiked(postId: string, userId: string): boolean {
  return readDoc(`likes/${postId}__${userId}`) !== undefined;
}

// ゲストの書き込みを見て、反応を予約する。止めるための関数を返す
export function startReactions(options: ReactionOptions = {}): () => void {
  const random = options.random ?? Math.random;
  const delayScale = options.delayScale ?? 1;
  const timers = new Set<ReturnType<typeof setTimeout>>();
  let guestPosts = 0;

  const pick = <T,>(items: readonly T[]): T => items[Math.floor(random() * items.length)];
  const later = ([min, max]: [number, number], action: () => Promise<void>) => {
    const timer = setTimeout(() => {
      timers.delete(timer);
      // 消された投稿への反応や、保存できる量を超えたときは、何もしないで終える
      action().catch(() => {});
    }, (min + random() * (max - min)) * delayScale);
    timers.add(timer);
  };

  function onGuestPost(postId: string, data: Record<string, unknown>) {
    const parentId = typeof data.parentPostId === 'string' ? data.parentPostId : null;
    if (parentId) {
      // 返信したら、返信先の人がときどきいいねする
      const parentAuthor = readDoc(`posts/${parentId}`)?.authorId;
      if (typeof parentAuthor !== 'string' || parentAuthor === GUEST_UID || random() >= REPLY_LIKE) return;
      later(LIKE_DELAY, async () => {
        if (readDoc(`posts/${postId}`) && !isLiked(postId, parentAuthor)) await toggleLike(postId, parentAuthor);
      });
      return;
    }

    guestPosts += 1;
    const liker = pick(BOT_UIDS);
    if (random() < (guestPosts === 1 ? FIRST_POST_LIKE : POST_LIKE)) {
      later(LIKE_DELAY, async () => {
        if (readDoc(`posts/${postId}`) && !isLiked(postId, liker)) await toggleLike(postId, liker);
      });
    }
    if (random() < POST_REPLY) {
      const replier = pick(BOT_UIDS);
      const text = pick(REPLIES);
      later(REPLY_DELAY, async () => {
        if (readDoc(`posts/${postId}`)) await createPost({ authorId: replier, content: text, parentPostId: postId });
      });
    }
  }

  function onGuestFollow(followingId: string) {
    if (!BOT_UIDS.includes(followingId) || random() >= FOLLOW_BACK) return;
    later(FOLLOW_DELAY, async () => {
      if (isFollowing(GUEST_UID, followingId) && !isFollowing(followingId, GUEST_UID)) await followUser(followingId, GUEST_UID);
    });
  }

  function onWritten({ changes, before }: WrittenEvent) {
    for (const [path, data] of changes) {
      // 新しく作られた文書だけを見る
      if (data === null || before.get(path) !== undefined) continue;
      if (path.startsWith('posts/') && data.authorId === GUEST_UID) onGuestPost(path.slice('posts/'.length), data);
      if (path.startsWith('follows/') && data.followerId === GUEST_UID && typeof data.followingId === 'string') {
        onGuestFollow(data.followingId);
      }
    }
  }

  const stop = onDocsWritten(onWritten);
  return () => {
    stop();
    for (const timer of timers) clearTimeout(timer);
    timers.clear();
  };
}
