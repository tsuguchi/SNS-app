// 見本版を公開する Worker（wrangler.demo.jsonc の main）。書き出したファイル（dist-demo/）にない URL のときだけ動く。
//
// 投稿とプロフィールの画面（/post/〜・/profile/〜）は、ID や名前ごとに書き出すことができないので、仮の URL
// （/post/_・/profile/_）で 1 つだけ書き出してある（scripts/demo-loader.cjs）。画面は本当の ID・名前を URL から読む。
// そこで、ほかの ID・名前で来たときも、仮の URL のファイルを返す。画面を移るときに読む先読み用のファイル
// （/post/〜.txt・/post/〜/__next.〜.txt）も同じようにする。それ以外は、置き場の決まり（ない URL は 404.html）に任せる

const DYNAMIC_ROUTE = /^\/(post|profile)\/([^/]+?)(\.txt|\.html)?(\/.*)?$/;
const PLACEHOLDER = '_';

export function rewritePath(pathname) {
  const match = DYNAMIC_ROUTE.exec(pathname);
  if (!match) return null;
  const [, route, value, extension = '', tail = ''] = match;
  // 末尾の "/" だけのとき（/post/〜/）は付けない。付けたままだと、置き場が "/" なしの仮の URL へ移してしまう
  const rest = tail === '/' ? '' : tail;
  // /profile/edit は書き出したファイルがあるので、ここには来ない。念のため変えない
  if (value === PLACEHOLDER || (route === 'profile' && value === 'edit')) return null;
  // 先読み用のファイル名に入る "$"（__next.〜.$d$id.〜.txt）は、置き場では %24 と書いた URL が正しい形で、
  // そうでないと %24 の URL へ移るよう返事が来る。移らずにすむよう、ここで %24 にしておく
  return `/${route}/${PLACEHOLDER}${extension}${rest}`.replaceAll('$', '%24');
}

const worker = {
  async fetch(request, env) {
    const url = new URL(request.url);
    const rewritten = rewritePath(url.pathname);
    if (rewritten === null) return env.ASSETS.fetch(request);
    url.pathname = rewritten;
    return env.ASSETS.fetch(new Request(url, request));
  },
};

export default worker;
