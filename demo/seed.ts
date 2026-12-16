import { drawAvatar, drawBread, drawMoonLake, drawRainbowField, drawSunsetHills } from './art';
import { GUEST_NAME, GUEST_UID, GUEST_USERNAME } from './guest';
import { Timestamp, type DocData } from './values';

// 見本のデータ。初めて開いたとき（と［最初の状態に戻す］のあと）に置き場へ入れる。
// 日時はすべて開いた時刻を基準にする（「〜分前」「〜日前」）。人・店・場所はすべて架空のもの

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

type SeedUser = {
  uid: string;
  displayName: string;
  username: string;
  bio: string;
  letter: string;
  color: string;
  joinedDaysAgo: number;
};

export const SEED_USERS: readonly SeedUser[] = [
  {
    uid: GUEST_UID,
    displayName: GUEST_NAME,
    username: GUEST_USERNAME,
    bio: '見本版のゲストです。投稿・いいね・フォローを自由に試してみてください。',
    letter: 'ゲ',
    color: '#536471',
    joinedDaysAgo: 30,
  },
  {
    uid: 'u_misaki',
    displayName: '佐藤 美咲',
    username: 'misaki_walk',
    bio: '散歩と空を眺めるのが好きです。ときどき絵を描きます。',
    letter: '美',
    color: '#f91880',
    joinedDaysAgo: 210,
  },
  {
    uid: 'u_kenta',
    displayName: '田中 健太',
    username: 'kenta_dev',
    bio: 'Web エンジニア。個人開発で小さなアプリを作っています。',
    letter: '健',
    color: '#1d9bf0',
    joinedDaysAgo: 180,
  },
  {
    uid: 'u_hina',
    displayName: '鈴木 陽菜',
    username: 'hina_bakes',
    bio: '週末はパンを焼いています。焼きたての香りが好き。',
    letter: '陽',
    color: '#d9692b',
    joinedDaysAgo: 150,
  },
  {
    uid: 'u_sho',
    displayName: '高橋 翔',
    username: 'sho_runs',
    bio: '朝ランが日課。次の大会でハーフマラソン完走が目標。',
    letter: '翔',
    color: '#00a06b',
    joinedDaysAgo: 120,
  },
  {
    uid: 'u_sakura',
    displayName: '伊藤 さくら',
    username: 'sakura_reads',
    bio: '本と紅茶があれば幸せ。月に5冊が目標です。',
    letter: 'さ',
    color: '#7856ff',
    joinedDaysAgo: 90,
  },
  {
    uid: 'u_daisuke',
    displayName: '山本 大輔',
    username: 'daisuke_cooks',
    bio: '料理とキャンプが趣味。簡単でおいしいレシピを探しています。',
    letter: '大',
    color: '#a0522d',
    joinedDaysAgo: 60,
  },
];

type Uid = 'guest' | 'u_misaki' | 'u_kenta' | 'u_hina' | 'u_sho' | 'u_sakura' | 'u_daisuke';

// フォロー（する人 → される人、何分前）
const FOLLOWS: ReadonlyArray<[Uid, Uid, number]> = [
  ['guest', 'u_misaki', 28 * DAY],
  ['guest', 'u_kenta', 27 * DAY],
  ['guest', 'u_hina', 20 * DAY],
  ['u_misaki', 'guest', 20 * DAY + 3 * HOUR],
  ['u_kenta', 'guest', 15 * DAY],
  ['u_sakura', 'guest', 50 * MINUTE],
  ['u_misaki', 'u_hina', 140 * DAY],
  ['u_misaki', 'u_sakura', 80 * DAY],
  ['u_misaki', 'u_sho', 100 * DAY],
  ['u_kenta', 'u_misaki', 170 * DAY],
  ['u_kenta', 'u_daisuke', 50 * DAY],
  ['u_hina', 'u_misaki', 145 * DAY],
  ['u_hina', 'u_daisuke', 55 * DAY],
  ['u_hina', 'u_sakura', 85 * DAY],
  ['u_sho', 'u_misaki', 110 * DAY],
  ['u_sho', 'u_kenta', 115 * DAY],
  ['u_sakura', 'u_hina', 88 * DAY],
  ['u_sakura', 'u_misaki', 86 * DAY],
  ['u_daisuke', 'u_hina', 58 * DAY],
  ['u_daisuke', 'u_kenta', 57 * DAY],
  ['u_daisuke', 'u_sho', 40 * DAY],
];

type SeedPost = {
  id: string;
  author: Uid;
  ago: number;
  text: string;
  images?: Array<() => string>;
  quote?: string;
  reply?: string;
  // いいねした人。並びの順に、投稿の少しあとからいいねしたことにする
  likes?: Uid[];
};

const h = (hours: number, minutes = 0) => hours * HOUR + minutes * MINUTE;
const d = (days: number, hours = 0, minutes = 0) => days * DAY + h(hours, minutes);

const POSTS: readonly SeedPost[] = [
  { id: 'seed_p01', author: 'u_kenta', ago: h(0, 8), text: '個人開発のアプリ、やっと通知機能が動いた。リアルタイムで届くと気持ちいい。', likes: ['u_misaki', 'u_sho'] },
  {
    id: 'seed_p02',
    author: 'u_hina',
    ago: h(0, 25),
    text: '今朝焼いた丸いパンとバゲット。美咲さんのまねをして、絵にしてみました。クープがきれいに開いてうれしい。',
    images: [drawBread],
    likes: ['u_misaki', 'u_sakura', 'u_daisuke', 'guest'],
  },
  { id: 'seed_p03', author: 'u_misaki', ago: h(0, 47), reply: 'seed_g02', text: 'いい色の空でしたね！私も帰り道に見ていました。' },
  { id: 'seed_g02', author: 'guest', ago: h(1, 5), text: '帰り道の空がきれいだった。こういう日は少し遠回りしたくなる。', likes: ['u_misaki', 'u_hina'] },
  { id: 'seed_p04', author: 'u_sho', ago: h(1, 10), text: '朝ラン 8km。冷たい空気の中を走ると、頭がすっきりする。', likes: ['u_kenta', 'u_misaki'] },
  { id: 'seed_p05', author: 'u_sakura', ago: h(1, 45), text: '読みかけの長編、あと100ページ。週末に一気に読みたい。', likes: ['u_hina'] },
  { id: 'seed_p06', author: 'u_daisuke', ago: h(2, 30), text: '冷蔵庫の残り物で作ったスープが、思ったよりおいしくできた。分量をメモしておこう。', likes: ['u_hina', 'u_kenta'] },
  { id: 'seed_p07', author: 'u_kenta', ago: h(2, 5), quote: 'seed_p06', text: 'こういう「あとで同じように作れるようにメモ」、開発でも大事なんですよね。', likes: ['u_daisuke'] },
  {
    id: 'seed_p08',
    author: 'u_misaki',
    ago: h(4),
    text: '昨日の夕焼けを思い出しながら描いてみた。空の色を重ねていくのが楽しい。',
    images: [drawSunsetHills],
    likes: ['u_hina', 'u_sakura', 'u_sho', 'guest', 'u_kenta'],
  },
  { id: 'seed_p09', author: 'u_hina', ago: h(3, 40), reply: 'seed_p08', text: '色がとてもきれい！部屋に飾りたいくらいです。', likes: ['u_misaki'] },
  { id: 'seed_g01', author: 'guest', ago: h(5), text: 'はじめまして。ここでいろいろ試してみるつもりです。よろしくお願いします。', likes: ['u_misaki', 'u_kenta', 'u_daisuke'] },
  { id: 'seed_p10', author: 'u_sho', ago: h(6), text: '次の大会まであと3週間。今週はペース走を2回入れる予定。', likes: ['u_kenta'] },
  { id: 'seed_p11', author: 'u_daisuke', ago: h(8), text: '週末はキャンプの予定。新しいランタンを試すのが楽しみ。', likes: ['u_sho', 'u_hina'] },
  {
    id: 'seed_p12',
    author: 'u_kenta',
    ago: h(10),
    text: 'エラーの原因が1文字の打ち間違いだったときの、あの何とも言えない気持ち。',
    likes: ['u_misaki', 'u_sho', 'u_sakura', 'u_daisuke', 'guest'],
  },
  { id: 'seed_p13', author: 'u_sakura', ago: h(9, 40), reply: 'seed_p12', text: 'わかります…。見つけた瞬間はうれしいけど、ちょっと悔しい。', likes: ['u_kenta'] },
  { id: 'seed_p14', author: 'u_hina', ago: d(1, 1), text: 'パン生地の発酵待ち。この時間にコーヒーを淹れるのが好き。', likes: ['u_misaki', 'u_daisuke'] },
  { id: 'seed_p16', author: 'u_sho', ago: d(1, 2), quote: 'seed_p15', text: '同じ虹を見ていたかも！走っている途中で思わず止まりました。', likes: ['u_misaki'] },
  {
    id: 'seed_p15',
    author: 'u_misaki',
    ago: d(1, 3),
    text: '雨上がりの帰り道、虹が出ていたので絵にしてみました。',
    images: [drawRainbowField],
    likes: ['u_kenta', 'u_hina', 'u_sho', 'u_sakura'],
  },
  { id: 'seed_p18', author: 'u_daisuke', ago: d(1, 5), reply: 'seed_p17', text: '最初の直感って、だいたい当たっていますよね。', likes: ['u_kenta'] },
  { id: 'seed_p17', author: 'u_kenta', ago: d(1, 6), text: '作っているアプリの配色を3回変えた。結局いちばん最初の案に戻りそう。', likes: ['u_misaki', 'u_daisuke'] },
  { id: 'seed_p19', author: 'u_sakura', ago: d(1, 9), text: '図書館の返却日をすっかり忘れていた。カレンダーに入れておこう。', likes: ['u_hina'] },
  { id: 'seed_p22', author: 'u_daisuke', ago: d(2, 0, 30), reply: 'seed_p21', text: 'しめじ・まいたけ・エリンギです。まいたけは最後に入れると食感が残ります。', likes: ['u_hina'] },
  { id: 'seed_p21', author: 'u_hina', ago: d(2, 1), reply: 'seed_p20', text: 'おいしそう…！きのこの組み合わせを教えてほしいです。', likes: ['u_daisuke'] },
  { id: 'seed_p20', author: 'u_daisuke', ago: d(2, 2), text: '炊き込みご飯、きのこを3種類入れたら香りがすごくいい。', likes: ['u_hina', 'u_sakura', 'u_kenta'] },
  { id: 'seed_g04', author: 'guest', ago: d(2, 3), reply: 'seed_p24r', text: 'ありがとうございます、探してみます！', likes: ['u_sakura'] },
  {
    id: 'seed_p24r',
    author: 'u_sakura',
    ago: d(2, 3, 40),
    reply: 'seed_g03',
    text: '最近読んだ短編集がよかったです。一話ずつ読めるので、寝る前にちょうどいいですよ。',
    likes: ['guest'],
  },
  { id: 'seed_g03', author: 'guest', ago: d(2, 4), text: 'おすすめの本があったら教えてください。', likes: ['u_sakura', 'u_kenta'] },
  { id: 'seed_p23', author: 'u_sho', ago: d(2, 8), text: '今日は休足日。ストレッチだけして、ゆっくり過ごす。', likes: ['u_misaki'] },
  { id: 'seed_p25', author: 'u_sakura', ago: d(3, 1), quote: 'seed_p24', text: 'これ、読書にも使えそう。朝に10ページだけ読むのを続けてみます。', likes: ['u_kenta', 'u_misaki'] },
  { id: 'seed_p24', author: 'u_kenta', ago: d(3, 3), text: '朝のうちに小さな作業を3つ片付けると、一日が楽になる気がする。', likes: ['u_sho', 'u_sakura', 'guest'] },
  { id: 'seed_p26', author: 'u_misaki', ago: d(3, 6), text: '散歩の途中で見つけた小さな坂道。上から見る景色がよかった。', likes: ['u_hina'] },
  {
    id: 'seed_p28',
    author: 'u_misaki',
    ago: d(4, 1),
    quote: 'seed_p27',
    text: '大輔さんの話を聞いて、月夜の湖を描いてみました。テントの明かりも入れてみた。',
    images: [drawMoonLake],
    likes: ['u_daisuke', 'u_hina', 'u_sakura', 'guest'],
  },
  { id: 'seed_p27', author: 'u_daisuke', ago: d(4, 3), text: 'キャンプから帰ってきた。夜の湖に月が映っていて、ずっと眺めていられた。', likes: ['u_misaki', 'u_sho', 'u_kenta'] },
  { id: 'seed_p29', author: 'u_kenta', ago: d(4, 7), text: '説明を先に書いてから作ると、迷う時間がぐっと減る。', likes: ['u_sakura'] },
  { id: 'seed_p30', author: 'u_hina', ago: d(5, 2), text: 'はじめてのライ麦パン。少しかためだけど、噛むほど味が出る。', likes: ['u_daisuke', 'u_misaki'] },
  { id: 'seed_p31', author: 'u_sakura', ago: d(5, 5), text: '紅茶の茶葉を新しくしたら、朝の時間がちょっと楽しみになった。', likes: ['u_hina', 'u_misaki'] },
  { id: 'seed_p33', author: 'u_kenta', ago: d(5, 7), reply: 'seed_p32', text: 'おつかれさまです！自分は坂を見るだけで疲れます。', likes: ['u_sho'] },
  { id: 'seed_p32', author: 'u_sho', ago: d(5, 8), text: '坂道ダッシュ5本。脚がもう動かない。', likes: ['u_kenta', 'u_daisuke'] },
  { id: 'seed_p34', author: 'u_misaki', ago: d(6, 4), text: 'スケッチブックを新しくした。最初のページに何を描くか迷う。', likes: ['u_hina', 'u_sakura'] },
  { id: 'seed_p35', author: 'u_daisuke', ago: d(6, 6), text: '作り置きのおかずを5品。週の半ばの自分が助かるはず。', likes: ['u_hina', 'u_sho'] },
];

// この時間より新しいゲストあての通知は、まだ読んでいないことにする
const UNREAD_WITHIN = 55 * MINUTE;
// いいねは投稿の少しあとから、この間隔で付いたことにする
const LIKE_STEP = 7 * MINUTE;

export function createSeed(now: Date): Record<string, DocData> {
  const base = now.getTime();
  const at = (ago: number) => Timestamp.fromMillis(base - ago);
  const docs: Record<string, DocData> = {};
  const notifications: Array<{ senderId: Uid; type: 'like' | 'reply' | 'follow'; postId?: string; ago: number }> = [];

  for (const user of SEED_USERS) {
    docs[`users/${user.uid}`] = {
      uid: user.uid,
      displayName: user.displayName,
      username: user.username,
      bio: user.bio,
      photoURL: drawAvatar(user.letter, user.color),
      createdAt: at(user.joinedDaysAgo * DAY),
    };
  }

  for (const [followerId, followingId, ago] of FOLLOWS) {
    docs[`follows/${followerId}__${followingId}`] = { followerId, followingId, createdAt: at(ago) };
    if (followingId === GUEST_UID) notifications.push({ senderId: followerId, type: 'follow', ago });
  }

  const byId = new Map(POSTS.map((post) => [post.id, post]));
  for (const post of POSTS) {
    const likes = post.likes ?? [];
    docs[`posts/${post.id}`] = {
      authorId: post.author,
      content: post.text,
      imageUrls: (post.images ?? []).map((draw) => draw()),
      quotedPostId: post.quote ?? null,
      parentPostId: post.reply ?? null,
      likeCount: likes.length,
      replyCount: POSTS.filter((other) => other.reply === post.id).length,
      createdAt: at(post.ago),
    };
    likes.forEach((userId, index) => {
      const ago = Math.max(MINUTE, post.ago - (index + 1) * LIKE_STEP);
      docs[`likes/${post.id}__${userId}`] = { postId: post.id, userId, createdAt: at(ago) };
      if (post.author === GUEST_UID && userId !== GUEST_UID) notifications.push({ senderId: userId, type: 'like', postId: post.id, ago });
    });
    const parent = post.reply ? byId.get(post.reply) : undefined;
    if (parent?.author === GUEST_UID && post.author !== GUEST_UID) {
      notifications.push({ senderId: post.author, type: 'reply', postId: post.id, ago: post.ago });
    }
  }

  notifications
    .sort((a, b) => b.ago - a.ago)
    .forEach((item, index) => {
      docs[`notifications/seed_n${String(index + 1).padStart(2, '0')}`] = {
        recipientId: GUEST_UID,
        senderId: item.senderId,
        type: item.type,
        ...(item.postId ? { postId: item.postId } : {}),
        read: item.ago > UNREAD_WITHIN,
        createdAt: at(item.ago),
      };
    });

  return docs;
}
