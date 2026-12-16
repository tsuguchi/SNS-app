import type { NextConfig } from "next";
import { PHASE_PRODUCTION_BUILD } from "next/constants";

const nextConfig: NextConfig = {
  /* config options here */
};

// ---- 見本版（npm run dev:demo / build:demo）----
// NEXT_PUBLIC_DEMO=1 のときだけ使う。本番（npm run dev / build）は上の nextConfig をそのまま使う。
// Firebase の SDK と、その設定を読むモジュールを demo/ のものに差し替え、ブラウザの中だけで動かす。
const DEMO_ALIASES: Record<string, string> = {
  "firebase/app": "./demo/firebase/app.ts",
  "firebase/auth": "./demo/firebase/auth.ts",
  "firebase/firestore": "./demo/firebase/firestore.ts",
  "firebase/storage": "./demo/firebase/storage.ts",
  "@/lib/firebase": "./demo/lib/firebase.ts",
  "@/lib/featureFlags": "./demo/lib/featureFlags.ts",
};

// 画面のファイルのうち、見本版のときだけ中身を変えるもの（scripts/demo-loader.cjs）。
// - app/layout.tsx：タブの題に「見本版」を足し、案内の帯を入れる
// - ログイン・パスワードを忘れた画面：ホームへ移すだけの画面にする
// - 投稿とプロフィールの画面（URL に ID や名前が入る）：静的に書き出せる形にして、本番の画面をそのまま使う。
//   demo/routes/ が ?demo-original を付けて本番の画面を読み込むので、そのときは変えない
const DEMO_PAGES: Array<[RegExp, string]> = [
  [/^app\/layout\.tsx$/, "layout"],
  [/^app\/login\/page\.tsx$/, "redirect-home"],
  [/^app\/forgot-password\/page\.tsx$/, "redirect-home"],
  [/^app\/\(main\)\/post\/\[id\]\/page\.tsx$/, "post"],
  [/^app\/\(main\)\/profile\/\[username\]\/page\.tsx$/, "profile"],
];

function demoConfig(phase: string): NextConfig {
  return {
    ...nextConfig,
    // 書き出しのときは、サーバーの要らない静的なファイルにして dist-demo/ に出す
    ...(phase === PHASE_PRODUCTION_BUILD ? { output: "export" as const, distDir: "dist-demo" } : {}),
    // 型の検査は、Firebase の SDK を demo/firebase/ に置き換えた tsconfig で行う（本番のコードが見本用の型に合うか）
    typescript: { tsconfigPath: "tsconfig.demo.json" },
    turbopack: {
      resolveAlias: DEMO_ALIASES,
      rules: {
        "*.tsx": DEMO_PAGES.map(([path, page]) => ({
          condition: {
            all: [{ not: "foreign" }, { path }, { not: { query: /demo-original/ } }],
          },
          loaders: [{ loader: "./scripts/demo-loader.cjs", options: { page } }],
          as: "*.tsx",
        })),
      },
    },
  };
}

export default process.env.NEXT_PUBLIC_DEMO === "1" ? demoConfig : nextConfig;
