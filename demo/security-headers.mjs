// 見本版を公開する場所（Cloudflare Workers）で、すべての応答に付ける見出し。
// scripts/demo.mjs が dist-demo/_headers に書き出す。
//
// Content-Security-Policy は、読み込み先と通信先を自分の場所だけに絞り、見本版がどこにも送らないことをブラウザにも守らせる。
// - script-src・style-src の 'unsafe-inline'：Next.js の静的な書き出しは、画面のデータをページの中の <script> で渡し、
//   見た目の一部も style 属性で付けるため
// - img-src の data:：見本の絵とアイコンは、プログラムで描いた data: の画像（demo/art.ts）
export const SECURITY_HEADERS = {
  "Content-Security-Policy": [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' blob: data:",
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; "),
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Content-Type-Options": "nosniff",
};

/** Cloudflare の _headers の書き方にしたもの（すべての URL に付ける） */
export function headersFile() {
  const lines = Object.entries(SECURITY_HEADERS).map(([name, value]) => `  ${name}: ${value}`);
  return `/*\n${lines.join("\n")}\n`;
}
