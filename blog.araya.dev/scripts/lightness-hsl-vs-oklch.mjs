import fs from "node:fs";

const HUES = [0, 60, 120, 180, 240, 300];
const HSL_L = 0.5;      // hsl(h 100% 50%)
const OK_L = 0.65, OK_C = 0.13;

const srgbEncode = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
const srgbDecode = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const hex = ([r, g, b]) =>
  "#" + [r, g, b].map((v) => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, "0")).join("");

const hsl2rgb = (h, s, l) => {
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  return [0, 8, 4].map((n) => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1)));
};
const oklabL = ([R, G, B]) => {
  const [r, g, b] = [R, G, B].map(srgbDecode);
  const l = Math.cbrt(0.4122214708*r + 0.5363325363*g + 0.0514459929*b);
  const m = Math.cbrt(0.2119034982*r + 0.6806995451*g + 0.1073969566*b);
  const s = Math.cbrt(0.0883024619*r + 0.2817188376*g + 0.6299787005*b);
  return 0.2104542553*l + 0.7936177850*m - 0.0040720468*s;
};
// Oklch -> sRGB。sRGB 色域外なら彩度を落として収める。
const oklch2rgb = (L, C, hDeg) => {
  for (let c = C; c >= 0; c -= 0.002) {
    const h = (hDeg * Math.PI) / 180, [a, b] = [c * Math.cos(h), c * Math.sin(h)];
    const l_ = (L + 0.3963377774*a + 0.2158037573*b) ** 3;
    const m_ = (L - 0.1055613458*a - 0.0638541728*b) ** 3;
    const s_ = (L - 0.0894841775*a - 1.2914855480*b) ** 3;
    const lin = [
       4.0767416621*l_ - 3.3077115913*m_ + 0.2309699292*s_,
      -1.2684380046*l_ + 2.6097574011*m_ - 0.3413193965*s_,
      -0.0041960863*l_ - 0.7034186147*m_ + 1.7076147010*s_,
    ];
    if (lin.every((v) => v >= -0.0005 && v <= 1.0005)) return lin.map(srgbEncode);
  }
  return [L, L, L];
};

const SW = 104, GAP = 10, X0 = 132, ROW = [92, 246];
const W = X0 + HUES.length * (SW + GAP) - GAP + 24;
const rows = [
  { label: "HSL",   sub: "lightness 50%", colors: HUES.map((h) => hsl2rgb(h, 1, HSL_L)) },
  { label: "Oklch", sub: `L = ${OK_L}`,   colors: HUES.map((h) => oklch2rgb(OK_L, OK_C, h)) },
];

const FONT = "Hiragino Sans, Noto Sans JP, sans-serif";
const MONO = "SF Mono, Menlo, Consolas, monospace";
const parts = [`<rect width="100%" height="100%" fill="#ffffff" />`];
rows.forEach((r, ri) => {
  const y = ROW[ri];
  parts.push(`<text x="24" y="${y + 34}" font-family="${FONT}" font-size="21" font-weight="600" fill="#111">${r.label}</text>`);
  parts.push(`<text x="24" y="${y + 58}" font-family="${MONO}" font-size="13" fill="#555">${r.sub}</text>`);
  r.colors.forEach((c, i) => {
    const x = X0 + i * (SW + GAP);
    parts.push(`<rect x="${x}" y="${y}" width="${SW}" height="${SW}" fill="${hex(c)}" stroke="#00000022" />`);
    parts.push(`<text x="${x + SW / 2}" y="${y + SW + 20}" text-anchor="middle" font-family="${MONO}" font-size="13" fill="#333">L* ${oklabL(c).toFixed(2)}</text>`);
  });
});
HUES.forEach((h, i) => {
  const x = X0 + i * (SW + GAP);
  parts.push(`<text x="${x + SW / 2}" y="${ROW[0] - 16}" text-anchor="middle" font-family="${MONO}" font-size="14" fill="#111">${h}°</text>`);
});
parts.push(`<text x="24" y="42" font-family="${FONT}" font-size="15" fill="#555">同じ「明度」を指定した6色相 — 下の数値は Oklab の明度 L</text>`);

fs.writeFileSync(process.argv[2],
`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="404" viewBox="0 0 ${W} 404">
${parts.join("\n")}
</svg>
`);
const ls = rows.map((r) => r.colors.map((c) => oklabL(c)));
console.log("HSL   の Oklab L:", ls[0].map((v) => v.toFixed(2)).join(" "), ` 幅 ${(Math.max(...ls[0]) - Math.min(...ls[0])).toFixed(2)}`);
console.log("Oklch の Oklab L:", ls[1].map((v) => v.toFixed(2)).join(" "), ` 幅 ${(Math.max(...ls[1]) - Math.min(...ls[1])).toFixed(2)}`);
