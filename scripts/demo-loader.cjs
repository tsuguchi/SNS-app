// 見本版（npm run dev:demo / build:demo）のときだけ、いくつかの画面のファイルに当てる変換（next.config.ts の DEMO_PAGES）。
// 本番のファイルは変えない。どのファイルに何をするかは、next.config.ts から options.page で受け取る。
//
// - layout：タブの題に「（見本版）」を足し、どの画面でもいちばん上に案内の帯（demo/DemoBanner.tsx）を出す
// - redirect-home：ログイン・パスワードを忘れた画面の代わりに、ホームへ移すだけの画面にする
// - post / profile：URL に投稿の ID・ユーザー名が入る画面。静的に書き出すには、書き出す URL を
//   generateStaticParams で決めておく必要があるが、本番の画面は 'use client' なので書けない。
//   そこで、仮の URL（/post/_・/profile/_）を 1 つだけ書き出す入れ物にして、中で本番の画面をそのまま使う
//   （demo/routes/ が本番のファイルを ?demo-original 付きで読み込み、本当の ID・名前は URL から取る）。
//   ほかの URL で来たときに仮の URL のファイルを返すのは、公開先の Worker（demo/worker.js）がする
//
// 置き換える元の文字が見つからないときは、黙って進まずに止める。

const LAYOUT_REPLACEMENTS = [
  ['title: "SNS-app",', 'title: "SNS-app（見本版）",'],
  [
    'import { AuthProvider } from "@/components/AuthProvider";',
    'import { AuthProvider } from "@/components/AuthProvider";\nimport { DemoBanner } from "@/demo/DemoBanner";',
  ],
  ["<AuthProvider>{children}</AuthProvider>", "<DemoBanner />\n        <AuthProvider>{children}</AuthProvider>"],
];

// 本番の画面がまだ思っている形か（default で画面を書き出す 'use client' のファイルか）を確かめる
const EXPECTED_PAGE = [/^'use client';/, /export default function \w+/];

function dynamicRoute(param, route) {
  return [
    `import ${route} from "@/demo/routes/${route}";`,
    "",
    "// 見本版の書き出しでは、仮の URL を 1 つだけ書き出す（scripts/demo-loader.cjs）",
    "export function generateStaticParams() {",
    `  return [{ ${param}: "_" }];`,
    "}",
    "",
    "export default function DemoPage() {",
    `  return <${route} />;`,
    "}",
    "",
  ].join("\n");
}

const PAGES = {
  layout(source, file) {
    let result = source;
    for (const [from, to] of LAYOUT_REPLACEMENTS) {
      if (!result.includes(from)) throw notFound(file, from);
      result = result.replace(from, to);
    }
    return result;
  },
  "redirect-home"(source, file) {
    checkPage(source, file);
    return 'export { default } from "@/demo/routes/RedirectHome";\n';
  },
  post(source, file) {
    checkPage(source, file);
    if (!source.includes("use(params)")) throw notFound(file, "use(params)");
    return dynamicRoute("id", "PostRoute");
  },
  profile(source, file) {
    checkPage(source, file);
    if (!source.includes("use(params)")) throw notFound(file, "use(params)");
    return dynamicRoute("username", "ProfileRoute");
  },
};

function notFound(file, text) {
  return new Error(`見本版の変換で ${file} の「${text}」が見つかりません。scripts/demo-loader.cjs を直してください。`);
}

function checkPage(source, file) {
  for (const pattern of EXPECTED_PAGE) {
    if (!pattern.test(source)) throw notFound(file, String(pattern));
  }
}

module.exports = function demoLoader(source) {
  const { page } = this.getOptions();
  const transform = PAGES[page];
  if (!transform) throw new Error(`見本版の変換の名前が正しくありません: ${page}`);
  return transform(source, this.resourcePath ?? page);
};
