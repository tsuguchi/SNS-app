// 見本版を動かす・書き出すためのスクリプト（npm run dev:demo / build:demo から呼ぶ）。
// Windows でも同じに動くよう、環境変数 NEXT_PUBLIC_DEMO=1 をここで付けてから next を呼ぶ。
//
//   node scripts/demo.mjs dev [next dev の引数]   開発用のサーバー
//   node scripts/demo.mjs build                   dist-demo/ に静的なファイルを書き出し、先読み用のファイル名を直して、
//                                                 Firebase が入っていないか確かめ、公開用の _headers を置く

import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { headersFile } from "../demo/security-headers.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const nextBin = createRequire(import.meta.url).resolve("next/dist/bin/next");
const OUT_DIR = join(root, "dist-demo");

// 書き出したファイルに入っていてはいけない言葉（Firebase の SDK のパッケージ名や接続先）。
// 大文字と小文字を区別して探す。SDK の中身や接続先（@firebase/…、firestore.googleapis.com など）は小文字で入る。
// 本番のページの説明（app/layout.tsx の description「X風SNSアプリ(Next.js + Firebase)」）は文字として残るが、
// SDK ではないので、大文字で始まる "Firebase" は数えない。
const FORBIDDEN = ["firebase", "googleapis", "identitytoolkit", "firestore"];

// 本番のコードの名前で、Firebase の SDK ではないもの。数えない。
// - firebaseUser：ログイン中の人を渡す useAuth() の項目の名前（components/AuthProvider.tsx）。
//   項目の名前は書き出しても縮められないので、見本版にも文字として残る
const ALLOWED = ["firebaseUser"];

function runNext(args) {
  const result = spawnSync(process.execPath, [nextBin, ...args], {
    cwd: root,
    stdio: "inherit",
    env: { ...process.env, NEXT_PUBLIC_DEMO: "1" },
  });
  return result.status ?? 1;
}

function listFiles(dir) {
  const files = [];
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) files.push(...listFiles(path));
    else files.push(path);
  }
  return files;
}

// 画面を先読みするためのファイル（__next.〜.txt）の名前を直す。
// Next.js は区切りの "/" を "." に置き換えて 1 つのファイル名にする（next/dist/export/index.js の
// convertSegmentPathToStaticExportFilename）。ところが Windows では区切りが "\" なので置き換わらず、
// "__next.!KGFwcCk/data.txt" のようなフォルダの中に書き出されてしまう。画面は "__next.!KGFwcCk.data.txt" を
// 読みに来るので、ここで点でつないだ名前に直す。Linux で書き出したときは、直すものがないので何もしない
function flattenSegmentDirs(dir) {
  let renamed = 0;
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (!statSync(path).isDirectory()) continue;
    if (!name.startsWith("__next.")) {
      renamed += flattenSegmentDirs(path);
      continue;
    }
    for (const file of listFiles(path)) {
      const dest = join(dir, `${name}.${relative(path, file).split(sep).join(".")}`);
      if (existsSync(dest)) throw new Error(`同じ名前のファイルがすでにあります: ${relative(root, dest)}`);
      renameSync(file, dest);
      renamed++;
    }
    rmSync(path, { recursive: true });
  }
  return renamed;
}

function checkNoFirebase() {
  if (!existsSync(OUT_DIR)) {
    console.error("dist-demo/ がありません。");
    return 1;
  }
  const found = [];
  for (const file of listFiles(OUT_DIR)) {
    const text = ALLOWED.reduce((rest, word) => rest.split(word).join(""), readFileSync(file, "latin1"));
    for (const word of FORBIDDEN) {
      if (text.includes(word)) found.push(`${relative(root, file)}: ${word}`);
    }
  }
  if (found.length > 0) {
    console.error("見本版の書き出しに Firebase の名残があります:");
    for (const line of found) console.error(`  ${line}`);
    return 1;
  }
  console.log(`確かめました: dist-demo/ に ${FORBIDDEN.join("・")} は含まれていません（${ALLOWED.join("・")} は除く）。`);
  return 0;
}

const [command, ...rest] = process.argv.slice(2);
let status;
if (command === "dev") {
  status = runNext(["dev", ...rest]);
} else if (command === "build") {
  status = runNext(["build", ...rest]);
  if (status === 0) {
    const renamed = flattenSegmentDirs(OUT_DIR);
    if (renamed > 0) console.log(`先読み用のファイル ${renamed} 個の名前を、Next.js が読みに来る名前に直しました。`);
    status = checkNoFirebase();
    // 公開する場所（Cloudflare Workers）で、すべての応答に安全のための見出しを付ける（demo/security-headers.mjs）
    if (status === 0) writeFileSync(join(OUT_DIR, "_headers"), headersFile());
  }
} else {
  console.error("使い方: node scripts/demo.mjs dev|build");
  status = 1;
}
process.exit(status);
