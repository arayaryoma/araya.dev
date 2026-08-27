import fs from "node:fs";
import path from "node:path";

// 照明の軌跡は xy 図の狭い領域に集中するため、全体図のままではラベルが重なる。
// ベース図(BenRG, PD)の色と馬蹄形だけを取り出し、その領域を拡大して使う。
const ZOOM = { x0: 0.225, x1: 0.575, y0: 0.225, y1: 0.455 };
const PAD = { l: 76, t: 24, r: 24, b: 62 };
const PW = 800;
const M = PW / (ZOOM.x1 - ZOOM.x0);
const PH = M * (ZOOM.y1 - ZOOM.y0);
const W = PAD.l + PW + PAD.r, H = PAD.t + PH + PAD.b;
const X = (x) => PAD.l + M * (x - ZOOM.x0);
const Y = (y) => PAD.t + M * (ZOOM.y1 - y);
const f = (n) => Number(n.toFixed(1));

const K = M / 512; // ベース図の 512px/単位 に対する拡大率

const src = fs.readFileSync(path.join(import.meta.dirname, "cie1931-cmf-source.txt"), "utf8");
const grab = (n) => src.match(new RegExp(`my @${n} = \\(([\\s\\S]*?)\\);`))[1].split(",").map((s) => parseFloat(s.trim()));
const [xb, yb, zb] = ["xcmf", "ycmf", "zcmf"].map(grab);
const NM = xb.map((_, i) => 360 + i * 5);

const toXy = (spd) => {
  let Xs = 0, Ys = 0, Zs = 0;
  for (let i = 0; i < spd.length; i++) { Xs += spd[i] * xb[i]; Ys += spd[i] * yb[i]; Zs += spd[i] * zb[i]; }
  const s = Xs + Ys + Zs; return [Xs / s, Ys / s];
};
// プランクの法則。放射の絶対値は色度に効かないので定数は省く。
const blackbody = (T) => toXy(NM.map((nm) => {
  const l = nm * 1e-9; return 1 / (l ** 5 * (Math.exp(1.4388e-2 / (l * T)) - 1));
}));
// CIE 昼光の式。D 系列は黒体放射ではなく、実測昼光をモデル化したもの。
const daylight = (T) => {
  const x = T <= 7000
    ? -4.6070e9 / T ** 3 + 2.9678e6 / T ** 2 + 0.09911e3 / T + 0.244063
    : -2.0064e9 / T ** 3 + 1.9018e6 / T ** 2 + 0.24748e3 / T + 0.237040;
  return [x, -3.0 * x ** 2 + 2.87 * x - 0.275];
};

const curve = (pts) => "M" + pts.map(([x, y]) => `${f(X(x))},${f(Y(y))}`).join("L");
const P_PTS = []; for (let T = 1500; T <= 25000; T += T < 4000 ? 25 : 100) P_PTS.push(blackbody(T));
const D_PTS = []; for (let T = 4000; T <= 25000; T += 50) D_PTS.push(daylight(T));

const TICKS = [2000, 2500, 3000, 4000, 5000, 6500, 10000, 20000];
const MARKS = [
  { n: "A (2856K)", s: "白熱電球", p: blackbody(2856), dx: 30, dy: 58, a: "start" },
  { n: "D50 (5003K)", s: "印刷の標準", p: daylight(5003), dx: 46, dy: -46, a: "start" },
  { n: "D65 (6504K)", s: "sRGB の白色点", p: daylight(6504), dx: -52, dy: -62, a: "end" },
  { n: "E", s: "等エネルギー白色", p: [1 / 3, 1 / 3], dx: 30, dy: 74, a: "start" },
];

const INK = "#111", FONT = "Hiragino Sans, Noto Sans JP, sans-serif", SERIF = "Nimbus Roman No9 L, Times, serif";
// ベース図から色と馬蹄形だけ取り出す。格子・軸・数値ラベルは自前で描き直すので捨てる。
let base = fs.readFileSync(process.argv[2], "utf8")
  .replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "")
  .replace(/<rect width="100%" height="100%"[^>]*\/>/, "")
  .replace(/<path opacity="0\.125"[\s\S]*?\/>/, "")
  .replace(/<path stroke="black" stroke-width="2"[\s\S]*?\/>/, "")
  .replace(/<g font-family=[\s\S]*?<\/g>\s*$/, "");
base = base.replace(/stroke-width="([\d.]+)"/g, (_, v) => `stroke-width="${(v / K).toFixed(2)}"`);

const parts = [];
for (const [d, dash] of [[curve(P_PTS), ""], [curve(D_PTS), ' stroke-dasharray="9 5"']]) {
  parts.push(`<path d="${d}" fill="none" stroke="#ffffff" stroke-width="7" />`);
  parts.push(`<path d="${d}" fill="none" stroke="${INK}" stroke-width="2.6"${dash} />`);
}
for (const T of TICKS) {
  const [x, y] = blackbody(T), [x2, y2] = blackbody(T * 1.03);
  const [dx, dy] = [x2 - x, y2 - y], L = Math.hypot(dx, dy);
  const [nx, ny] = [(-dy / L) * 0.009, (dx / L) * 0.009];
  const seg = `M${f(X(x - nx))},${f(Y(y - ny))}L${f(X(x + nx * 1.1))},${f(Y(y + ny * 1.1))}`;
  parts.push(`<path d="${seg}" stroke="#ffffff" stroke-width="6" />`,
             `<path d="${seg}" stroke="${INK}" stroke-width="2" />`,
             `<text x="${f(X(x + nx * 2.2))}" y="${f(Y(y + ny * 2.2)) + 5}" text-anchor="middle" font-family="${SERIF}" font-size="17" fill="${INK}" stroke="#fff" stroke-width="3.5" paint-order="stroke">${T >= 10000 ? T / 1000 + "000" : T}K</text>`);
}
for (const m of MARKS) {
  const [px, py] = [X(m.p[0]), Y(m.p[1])], [lx, ly] = [px + m.dx, py + m.dy];
  parts.push(`<line x1="${f(px)}" y1="${f(py)}" x2="${f(lx)}" y2="${f(ly)}" stroke="#ffffff" stroke-width="5" />`,
             `<line x1="${f(px)}" y1="${f(py)}" x2="${f(lx)}" y2="${f(ly)}" stroke="${INK}" stroke-width="1.4" />`,
             `<circle cx="${f(px)}" cy="${f(py)}" r="6" fill="${INK}" stroke="#ffffff" stroke-width="2.5" />`,
             `<g font-family="${FONT}" fill="${INK}" stroke="#fff" stroke-width="4" paint-order="stroke" text-anchor="${m.a}">`,
             `<text x="${f(lx)}" y="${f(ly)}" font-size="19" font-weight="600">${m.n}</text>`,
             `<text x="${f(lx)}" y="${f(ly) + 21}" font-size="15">${m.s}</text></g>`);
}

// 拡大域に合わせた軸
const axis = [`<path d="M${PAD.l},${PAD.t}L${PAD.l},${PAD.t + PH}L${PAD.l + PW},${PAD.t + PH}" fill="none" stroke="${INK}" stroke-width="2" />`];
for (let x = 0.25; x <= ZOOM.x1 + 1e-9; x += 0.05) {
  axis.push(`<path d="M${f(X(x))},${f(Y(ZOOM.y0))}l0,6" stroke="${INK}" stroke-width="2" />`,
            `<text x="${f(X(x))}" y="${f(Y(ZOOM.y0)) + 28}" text-anchor="middle" font-family="${SERIF}" font-size="19" fill="${INK}">${x.toFixed(2)}</text>`);
}
for (let y = 0.25; y <= ZOOM.y1 + 1e-9; y += 0.05) {
  axis.push(`<path d="M${f(X(ZOOM.x0))},${f(Y(y))}l-6,0" stroke="${INK}" stroke-width="2" />`,
            `<text x="${f(X(ZOOM.x0)) - 12}" y="${f(Y(y)) + 7}" text-anchor="end" font-family="${SERIF}" font-size="19" fill="${INK}">${y.toFixed(2)}</text>`);
}
axis.push(`<text x="${f(PAD.l + PW / 2)}" y="${f(H - 12)}" text-anchor="middle" font-family="${SERIF}" font-size="21" font-style="italic" fill="${INK}">x</text>`,
          `<text x="24" y="${f(PAD.t + PH / 2)}" text-anchor="middle" font-family="${SERIF}" font-size="21" font-style="italic" fill="${INK}">y</text>`);

const LX = PAD.l + 20, LY = PAD.t + 30;
const legend = [`<g font-family="${FONT}" font-size="17" fill="${INK}">`,
  `<rect x="${LX - 14}" y="${LY - 24}" width="316" height="72" fill="#ffffffdd" stroke="#00000022" />`,
  `<path d="M${LX},${LY}L${LX + 46},${LY}" stroke="${INK}" stroke-width="2.6" fill="none" />`,
  `<text x="${LX + 58}" y="${LY + 6}">黒体軌跡（プランク軌跡）</text>`,
  `<path d="M${LX},${LY + 30}L${LX + 46},${LY + 30}" stroke="${INK}" stroke-width="2.6" stroke-dasharray="9 5" fill="none" />`,
  `<text x="${LX + 58}" y="${LY + 36}">昼光軌跡（CIE D 系列）</text>`, `</g>`];

fs.writeFileSync(process.argv[3], `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
<rect width="100%" height="100%" fill="#ffffff" />
<clipPath id="plot"><rect x="${PAD.l}" y="${PAD.t}" width="${PW}" height="${PH}" /></clipPath>
<g clip-path="url(#plot)"><g transform="translate(${f(PAD.l - K * 60 - M * ZOOM.x0)},${f(PAD.t + M * ZOOM.y1 - K * 475.8)}) scale(${K.toFixed(5)})">${base}</g></g>
${axis.join("\n")}
${parts.join("\n")}
${legend.join("\n")}
</svg>
`);
console.log(`wrote ${process.argv[3]}  (${W}x${Math.round(H)})`);
for (const T of [2856, 5003, 6504]) {
  const b = blackbody(T), d = daylight(T);
  console.log(`${T}K  黒体 (${b[0].toFixed(4)}, ${b[1].toFixed(4)})  昼光 (${d[0].toFixed(4)}, ${d[1].toFixed(4)})  差 ${Math.hypot(b[0] - d[0], b[1] - d[1]).toFixed(4)}`);
}
