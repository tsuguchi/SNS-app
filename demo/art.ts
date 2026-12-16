// 見本の投稿に付ける絵と、利用者のアイコンを、プログラムで描く（SVG）。
// 写真やよそからの素材は使わない。人の顔も描かない（アイコンは名前の 1 文字と色だけ）。
// どれも同じ入力からは同じ絵になる。投稿には data: の URL として入れる

const WIDTH = 1200;
const HEIGHT = 800;

function toDataUrl(svg: string): string {
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
}

function frame(defs: string, body: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}"><defs>${defs}</defs>${body}</svg>`;
}

// 毎回同じ並びになる乱数（星の位置などに使う）
function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

// なだらかな丘の形。base は丘のふもとの高さ、amplitude は起伏の大きさ
function hillPath(base: number, amplitude: number, phase: number, waves: number): string {
  const points: string[] = [];
  for (let x = 0; x <= WIDTH; x += 40) {
    const y = base - amplitude * (0.6 * Math.sin((x / WIDTH) * Math.PI * waves + phase) + 0.4 * Math.sin((x / WIDTH) * Math.PI * waves * 2.3 + phase * 1.7));
    points.push(`${x},${y.toFixed(1)}`);
  }
  return `M0,${HEIGHT} L${points.join(' L')} L${WIDTH},${HEIGHT} Z`;
}

// 夕焼けの丘
export function drawSunsetHills(): string {
  const defs =
    '<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b2d6e"/><stop offset="0.45" stop-color="#c8607a"/><stop offset="0.75" stop-color="#f29e6d"/><stop offset="1" stop-color="#f8d488"/></linearGradient>' +
    '<radialGradient id="glow"><stop offset="0" stop-color="#fff3c4" stop-opacity="0.9"/><stop offset="1" stop-color="#fff3c4" stop-opacity="0"/></radialGradient>';
  const birds = [
    [760, 210, 1],
    [805, 185, 0.8],
    [840, 230, 0.7],
  ]
    .map(([x, y, s]) => `<path d="M${x},${y} q${12 * s},${-10 * s} ${24 * s},0 q${12 * s},${-10 * s} ${24 * s},0" fill="none" stroke="#3a2340" stroke-width="3" stroke-linecap="round"/>`)
    .join('');
  const body =
    `<rect width="${WIDTH}" height="${HEIGHT}" fill="url(#sky)"/>` +
    '<circle cx="420" cy="500" r="220" fill="url(#glow)"/>' +
    '<circle cx="420" cy="500" r="80" fill="#ffe8a3"/>' +
    `<path d="${hillPath(560, 60, 0.4, 2)}" fill="#8a4a6b"/>` +
    `<path d="${hillPath(630, 50, 1.9, 3)}" fill="#5e3456"/>` +
    `<path d="${hillPath(710, 40, 3.1, 2)}" fill="#3a2340"/>` +
    birds;
  return toDataUrl(frame(defs, body));
}

// 雨上がりの虹
export function drawRainbowField(): string {
  const colors = ['#e8505b', '#f39c4a', '#f6d55c', '#5fbf73', '#4aa3df', '#4c63c9', '#8a5cc9'];
  const arcs = colors
    .map((color, i) => {
      const r = 520 - i * 18;
      return `<path d="M${600 - r},620 A${r},${r} 0 0 1 ${600 + r},620" fill="none" stroke="${color}" stroke-width="18" stroke-opacity="0.55"/>`;
    })
    .join('');
  const defs =
    '<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fb6e6"/><stop offset="1" stop-color="#dcecf7"/></linearGradient>' +
    '<linearGradient id="field" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7cbf6a"/><stop offset="1" stop-color="#4f8f47"/></linearGradient>';
  const clouds = [
    [230, 170, 1.1],
    [950, 130, 0.9],
  ]
    .map(
      ([x, y, s]) =>
        `<g fill="#ffffff" fill-opacity="0.85"><ellipse cx="${x}" cy="${y}" rx="${90 * s}" ry="${34 * s}"/><ellipse cx="${x - 50 * s}" cy="${y + 10 * s}" rx="${60 * s}" ry="${26 * s}"/><ellipse cx="${x + 55 * s}" cy="${y + 8 * s}" rx="${64 * s}" ry="${28 * s}"/></g>`,
    )
    .join('');
  const body =
    `<rect width="${WIDTH}" height="${HEIGHT}" fill="url(#sky)"/>` +
    clouds +
    arcs +
    `<path d="${hillPath(600, 30, 0.8, 2)}" fill="#9fd18c"/>` +
    `<path d="${hillPath(660, 26, 2.2, 3)}" fill="url(#field)"/>` +
    '<ellipse cx="820" cy="730" rx="150" ry="26" fill="#bcdcf2" fill-opacity="0.8"/>' +
    '<ellipse cx="300" cy="760" rx="90" ry="16" fill="#bcdcf2" fill-opacity="0.7"/>';
  return toDataUrl(frame(defs, body));
}

// 焼きたてのパン（まな板の上の丸いパンと細長いパン）
export function drawBread(): string {
  const defs =
    '<linearGradient id="table" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3e3cf"/><stop offset="1" stop-color="#e2c9a8"/></linearGradient>' +
    '<radialGradient id="crust" cx="0.45" cy="0.35" r="0.7"><stop offset="0" stop-color="#e7a85a"/><stop offset="0.7" stop-color="#b86f2e"/><stop offset="1" stop-color="#8c4f1f"/></radialGradient>' +
    '<linearGradient id="stick" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e3a256"/><stop offset="1" stop-color="#a5612a"/></linearGradient>';
  const scores = [0, 1, 2, 3]
    .map((i) => `<path d="M${560 + i * 120},${420 - i * 40} q40,-28 80,-10" fill="none" stroke="#f6d7a6" stroke-width="10" stroke-linecap="round"/>`)
    .join('');
  const body =
    `<rect width="${WIDTH}" height="${HEIGHT}" fill="url(#table)"/>` +
    '<ellipse cx="600" cy="520" rx="470" ry="190" fill="#c08a55"/>' +
    '<ellipse cx="600" cy="505" rx="470" ry="190" fill="#d6a46f"/>' +
    '<ellipse cx="380" cy="560" rx="200" ry="40" fill="#000000" fill-opacity="0.12"/>' +
    '<ellipse cx="380" cy="480" rx="200" ry="120" fill="url(#crust)"/>' +
    '<path d="M300,440 L460,520 M300,520 L460,440" stroke="#f6d7a6" stroke-width="12" stroke-linecap="round"/>' +
    '<g transform="rotate(-18 760 420)"><rect x="520" y="360" width="520" height="110" rx="55" fill="url(#stick)"/></g>' +
    scores +
    '<circle cx="880" cy="600" r="46" fill="url(#crust)"/>' +
    '<circle cx="980" cy="585" r="40" fill="url(#crust)"/>';
  return toDataUrl(frame(defs, body));
}

// 月夜の湖とテント
export function drawMoonLake(): string {
  const random = seededRandom(7);
  const stars = Array.from({ length: 70 }, () => {
    const x = Math.round(random() * WIDTH);
    const y = Math.round(random() * 380);
    const r = (0.8 + random() * 1.8).toFixed(1);
    return `<circle cx="${x}" cy="${y}" r="${r}" fill="#ffffff" fill-opacity="${(0.4 + random() * 0.6).toFixed(2)}"/>`;
  }).join('');
  const ripples = Array.from({ length: 9 }, (_, i) => {
    const y = 560 + i * 22;
    const w = 120 - i * 9;
    return `<rect x="${860 - w / 2}" y="${y}" width="${w}" height="5" rx="2.5" fill="#f4ecc2" fill-opacity="${(0.6 - i * 0.05).toFixed(2)}"/>`;
  }).join('');
  const defs =
    '<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1330"/><stop offset="1" stop-color="#27406b"/></linearGradient>' +
    '<linearGradient id="lake" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d3358"/><stop offset="1" stop-color="#0b1630"/></linearGradient>' +
    '<radialGradient id="lamp"><stop offset="0" stop-color="#ffd27a" stop-opacity="0.9"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient>';
  const body =
    `<rect width="${WIDTH}" height="${HEIGHT}" fill="url(#sky)"/>` +
    stars +
    '<circle cx="860" cy="200" r="64" fill="#f4ecc2"/>' +
    '<circle cx="884" cy="186" r="60" fill="#0f1a3d" fill-opacity="0.15"/>' +
    '<path d="M0,540 L140,400 L260,470 L420,330 L560,460 L680,390 L820,500 L960,410 L1100,480 L1200,430 L1200,540 Z" fill="#14213f"/>' +
    `<rect x="0" y="540" width="${WIDTH}" height="260" fill="url(#lake)"/>` +
    ripples +
    '<path d="M0,640 Q200,610 420,650 L420,800 L0,800 Z" fill="#0a1226"/>' +
    '<circle cx="250" cy="610" r="90" fill="url(#lamp)"/>' +
    '<path d="M180,640 L250,560 L320,640 Z" fill="#d9822b"/>' +
    '<path d="M250,560 L232,640 L268,640 Z" fill="#ffd27a" fill-opacity="0.85"/>';
  return toDataUrl(frame(defs, body));
}

// アイコン。名前の 1 文字を、色の付いた丸の中に書く（本番の新規登録と同じ作り）
export function drawAvatar(letter: string, color: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96"><rect width="96" height="96" fill="${color}"/><text x="50%" y="55%" text-anchor="middle" dominant-baseline="middle" font-family="-apple-system,sans-serif" font-size="44" font-weight="700" fill="#fff">${letter}</text></svg>`;
  return toDataUrl(svg);
}
