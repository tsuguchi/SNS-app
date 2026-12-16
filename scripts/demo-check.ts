/**
 * 見本版の置き場の確かめ（npm run check:demo）。ブラウザを使わず、Node で動かす。
 *   実行: npm run check:demo（tsconfig.demo.json で、firebase/… を見本用の demo/firebase/ に向けて動かす）
 *
 * 本番の lib/ の関数（投稿・いいね・フォロー・通知・検索）を、そのまま見本用の置き場で動かして、結果を確かめる。
 * localStorage は、このスクリプトの中で用意する（保存できる量を小さくして、超えたときの動きも確かめる）
 */
import assert from 'node:assert/strict';

// ---- localStorage の代わり（保存できる文字数を決められる）----
class MemoryStorage {
  private items = new Map<string, string>();
  limit = Infinity;
  get length() {
    return this.items.size;
  }
  key(index: number) {
    return [...this.items.keys()][index] ?? null;
  }
  getItem(key: string) {
    return this.items.get(key) ?? null;
  }
  setItem(key: string, value: string) {
    if (value.length > this.limit) throw new Error('QuotaExceededError');
    this.items.set(key, value);
  }
  removeItem(key: string) {
    this.items.delete(key);
  }
  clear() {
    this.items.clear();
  }
}
const memory = new MemoryStorage();
Object.defineProperty(globalThis, 'localStorage', { value: memory, configurable: true });

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const wait = (ms = 0) => new Promise((resolve) => setTimeout(resolve, ms));

let passed = 0;
async function check(name: string, run: () => Promise<void> | void) {
  await run();
  passed += 1;
  console.log(`  ✓ ${name}`);
}

async function main() {
  // localStorage を用意してから読み込む
  const store = await import('../demo/store');
  const { createSeed } = await import('../demo/seed');
  const { GUEST_UID } = await import('../demo/guest');
  const fs = await import('../demo/firebase/firestore');
  const { db } = await import('../demo/lib/firebase');
  const posts = await import('@/lib/posts');
  const follows = await import('@/lib/follows');
  const notifications = await import('@/lib/notifications');
  const search = await import('@/lib/search');
  const { startReactions } = await import('../demo/reactions');
  const { rewritePath } = await import('../demo/worker.js');
  const { subscribeNotice, QUOTA_MESSAGE } = await import('../demo/notice');

  const countPosts = async () => (await fs.getDocs(fs.collection(db(), 'posts'))).size;
  const unreadQuery = () =>
    fs.query(fs.collection(db(), 'notifications'), fs.where('recipientId', '==', GUEST_UID), fs.where('read', '==', false));

  console.log('見本版の確かめ');

  await check('見本のデータの日時が、今日を基準にしている', () => {
    const now = new Date('2030-04-01T09:00:00+09:00');
    const seed = createSeed(now);
    const times = Object.entries(seed)
      .filter(([path]) => path.startsWith('posts/'))
      .map(([, data]) => (data.createdAt as { toMillis(): number }).toMillis());
    assert.ok(times.length >= 30, '投稿が 30 件以上ある');
    assert.ok(times.every((time) => time <= now.getTime()), '未来の投稿がない');
    assert.ok(Math.max(...times) >= now.getTime() - 15 * MINUTE, 'いちばん新しい投稿は 15 分以内');
    assert.ok(Math.min(...times) >= now.getTime() - 7 * DAY, 'いちばん古い投稿は 7 日以内');
  });

  await check('初めて開いたときに見本のデータが入り、localStorage の sns-demo:v1 に保存される', async () => {
    assert.equal(store.STORAGE_KEY, 'sns-demo:v1');
    assert.ok((await countPosts()) >= 30);
    assert.ok(memory.getItem('sns-demo:v1'));
    const unread = await fs.getDocs(unreadQuery());
    assert.equal(unread.size, 3, '未読の通知が 3 件');
  });

  const seedPostCount = await countPosts();

  await check('タイムラインを 20 件ずつ、重ならずに読める（limit・startAfter）', async () => {
    const base = fs.query(fs.collection(db(), 'posts'), fs.orderBy('createdAt', 'desc'));
    const first = await fs.getDocs(fs.query(base, fs.limit(20)));
    const second = await fs.getDocs(fs.query(base, fs.startAfter(first.docs[19]), fs.limit(20)));
    assert.equal(first.size, 20);
    assert.equal(first.size + second.size, seedPostCount);
    const ids = new Set([...first.docs, ...second.docs].map((item) => item.id));
    assert.equal(ids.size, seedPostCount);
    const times = [...first.docs, ...second.docs].map((item) => (item.data().createdAt as { toMillis(): number }).toMillis());
    assert.deepEqual(times, [...times].sort((a, b) => b - a), '新しい順');
  });

  await check('「フォロー中」は、ゲストとフォローしている人の投稿だけ', async () => {
    const following = await fs.getDocs(fs.query(fs.collection(db(), 'follows'), fs.where('followerId', '==', GUEST_UID)));
    const ids = [GUEST_UID, ...following.docs.map((item) => item.data().followingId as string)];
    const list = await fs.getDocs(fs.query(fs.collection(db(), 'posts'), fs.where('authorId', 'in', ids), fs.orderBy('createdAt', 'desc')));
    assert.ok(list.size > 5);
    assert.ok(list.docs.every((item) => ids.includes(item.data().authorId as string)));
  });

  await check('検索：ユーザー名・表示名の前方一致と、投稿の部分一致', async () => {
    assert.deepEqual((await search.searchUsers('misaki')).map((user) => user.username), ['misaki_walk']);
    assert.deepEqual((await search.searchUsers('鈴木')).map((user) => user.username), ['hina_bakes']);
    const found = await search.searchPostsByContent('パン');
    assert.ok(found.length >= 2 && found.every((post) => post.content.includes('パン')));
  });

  await check('投稿・返信・いいね・削除が本番の lib/ の関数で動き、件数が合う', async () => {
    const postId = await posts.createPost({ authorId: GUEST_UID, content: '確かめの投稿' });
    const replyId = await posts.createPost({ authorId: 'u_kenta', content: '確かめの返信', parentPostId: postId });
    await posts.toggleLike(postId, 'u_misaki');
    let snap = await fs.getDoc(fs.doc(db(), 'posts', postId));
    assert.equal(snap.data()?.replyCount, 1);
    assert.equal(snap.data()?.likeCount, 1);
    await posts.toggleLike(postId, 'u_misaki');
    snap = await fs.getDoc(fs.doc(db(), 'posts', postId));
    assert.equal(snap.data()?.likeCount, 0, 'いいねを取り消すと 0');
    const types = (await fs.getDocs(unreadQuery())).docs.map((item) => item.data().type);
    assert.ok(types.includes('reply') && types.includes('like'), 'ゲストに返信といいねの通知が届く');
    await posts.deletePost(replyId);
    await posts.deletePost(postId);
    assert.equal((await fs.getDoc(fs.doc(db(), 'posts', postId))).exists(), false);
  });

  await check('フォロー・フォロー解除で人数が変わる', async () => {
    const before = await follows.getFollowerCount('u_sho');
    await follows.followUser(GUEST_UID, 'u_sho');
    assert.equal(await follows.getFollowerCount('u_sho'), before + 1);
    assert.equal(await follows.isFollowing(GUEST_UID, 'u_sho'), true);
    await follows.unfollowUser(GUEST_UID, 'u_sho');
    assert.equal(await follows.getFollowerCount('u_sho'), before);
  });

  await check('購読：通知が増えると、未読の件数の購読にすぐ届く。同じ結果なら知らせない', async () => {
    await notifications.markAllAsRead(GUEST_UID);
    const counts: number[] = [];
    const stop = fs.onSnapshot(unreadQuery(), (snap) => counts.push(snap.size));
    await wait();
    await notifications.createNotification({ recipientId: GUEST_UID, senderId: 'u_hina', type: 'follow' });
    await fs.setDoc(fs.doc(db(), 'users', 'u_hina'), (await fs.getDoc(fs.doc(db(), 'users', 'u_hina'))).data() ?? {});
    await wait();
    stop();
    assert.deepEqual(counts, [0, 1]);
  });

  await check('架空の利用者の反応：ゲストが投稿すると、少しあとにいいね・返信が届き、通知も増える', async () => {
    await notifications.markAllAsRead(GUEST_UID);
    const stop = startReactions({ random: () => 0, delayScale: 0 });
    const postId = await posts.createPost({ authorId: GUEST_UID, content: '反応を確かめる投稿' });
    await wait(20);
    stop();
    const post = (await fs.getDoc(fs.doc(db(), 'posts', postId))).data();
    assert.equal(post?.likeCount, 1, 'いいねが 1 件');
    assert.equal(post?.replyCount, 1, '返信が 1 件');
    const types = (await fs.getDocs(unreadQuery())).docs.map((item) => item.data().type).sort();
    assert.deepEqual(types, ['like', 'reply']);
  });

  await check('架空の利用者の反応：割合に当たらなければ何も起きない（毎回ではない）', async () => {
    await notifications.markAllAsRead(GUEST_UID);
    const stop = startReactions({ random: () => 0.99, delayScale: 0 });
    await posts.createPost({ authorId: GUEST_UID, content: '1 件目（最初の投稿にはいいねが付く）' });
    const second = await posts.createPost({ authorId: GUEST_UID, content: '2 件目' });
    await wait(20);
    stop();
    assert.equal((await fs.getDoc(fs.doc(db(), 'posts', second))).data()?.likeCount, 0);
    assert.equal((await fs.getDocs(unreadQuery())).size, 1, '最初の投稿へのいいねだけ');
  });

  await check('保存できる量を超えたときは、書き込まずに知らせてエラーにする', async () => {
    const messages: string[] = [];
    const stopNotice = subscribeNotice((message) => messages.push(message));
    const before = await countPosts();
    memory.limit = (memory.getItem(store.STORAGE_KEY) ?? '').length + 10;
    await assert.rejects(posts.createPost({ authorId: GUEST_UID, content: 'x'.repeat(200) }), /保存できる量を超えた/);
    memory.limit = Infinity;
    stopNotice();
    assert.equal(await countPosts(), before, '投稿は増えていない');
    assert.deepEqual(messages, [QUOTA_MESSAGE]);
  });

  await check('最初の状態に戻すと、見本のデータだけになる', async () => {
    await posts.createPost({ authorId: GUEST_UID, content: '消える投稿' });
    store.restoreSeed();
    await wait();
    assert.equal(await countPosts(), seedPostCount);
    assert.equal((await fs.getDocs(unreadQuery())).size, 3);
  });

  await check('公開先の Worker：投稿・プロフィールの URL を仮の URL のファイルに向ける', () => {
    assert.equal(rewritePath('/post/abc123'), '/post/_');
    assert.equal(rewritePath('/post/abc123.txt'), '/post/_.txt');
    assert.equal(rewritePath('/post/abc123/__next._tree.txt'), '/post/_/__next._tree.txt');
    assert.equal(rewritePath('/post/abc123/__next.!KG1haW4p.post.$d$id.__PAGE__.txt'), '/post/_/__next.!KG1haW4p.post.%24d%24id.__PAGE__.txt');
    assert.equal(rewritePath('/post/abc123/__next.!KG1haW4p.post.%24d%24id.txt'), '/post/_/__next.!KG1haW4p.post.%24d%24id.txt');
    assert.equal(rewritePath('/profile/misaki_walk'), '/profile/_');
    assert.equal(rewritePath('/profile/misaki_walk/'), '/profile/_');
    assert.equal(rewritePath('/profile/edit'), null);
    assert.equal(rewritePath('/post/_'), null);
    assert.equal(rewritePath('/search'), null);
  });

  console.log(`すべて通りました（${passed} 件）`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
