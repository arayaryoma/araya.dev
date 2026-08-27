import fs from "node:fs";

const X = (x) => 60 + 512 * x;
const Y = (y) => 475.8 - 512 * y;
const W = 830, H = 526;
const f = (n) => Number(n.toFixed(1));

const D65 = [0.95047, 1.0, 1.08883];
const M = [[3.2404542,-1.5371385,-0.4985314],[-0.9692660,1.8760108,0.0415560],[0.0556434,-0.2040259,1.0572252]];
const enc = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
const xyY2XYZ = ([x, y], L) => [L * x / y, L, L * (1 - x - y) / y];
const hex = (XYZ) => "#" + M.map((r) => r[0]*XYZ[0] + r[1]*XYZ[1] + r[2]*XYZ[2])
  .map((v) => Math.round(Math.min(1, Math.max(0, enc(v))) * 255).toString(16).padStart(2, "0")).join("");
const fi = (t) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116);
const lab = ([Xv, Yv, Zv]) => {
  const [fx, fy, fz] = [fi(Xv / D65[0]), fi(Yv / D65[1]), fi(Zv / D65[2])];
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
};
const rad = (d) => d * Math.PI / 180, deg = (r) => r * 180 / Math.PI;
// CIEDE2000（JIS Z 8781-6:2017）
function dE00([L1, a1, b1], [L2, a2, b2]) {
  const C1 = Math.hypot(a1, b1), C2 = Math.hypot(a2, b2), Cb = (C1 + C2) / 2;
  const G = 0.5 * (1 - Math.sqrt(Cb ** 7 / (Cb ** 7 + 25 ** 7)));
  const A1 = (1 + G) * a1, A2 = (1 + G) * a2;
  const Cp1 = Math.hypot(A1, b1), Cp2 = Math.hypot(A2, b2);
  const hh = (a, b) => { const v = deg(Math.atan2(b, a)); return v < 0 ? v + 360 : v; };
  const h1 = Cp1 === 0 ? 0 : hh(A1, b1), h2 = Cp2 === 0 ? 0 : hh(A2, b2);
  const dL = L2 - L1, dC = Cp2 - Cp1;
  let dh = 0;
  if (Cp1 * Cp2 !== 0) { dh = h2 - h1; if (dh > 180) dh -= 360; else if (dh < -180) dh += 360; }
  const dH = 2 * Math.sqrt(Cp1 * Cp2) * Math.sin(rad(dh / 2));
  const Lb = (L1 + L2) / 2, Cpb = (Cp1 + Cp2) / 2;
  const Hb = Cp1 * Cp2 === 0 ? h1 + h2
    : Math.abs(h1 - h2) <= 180 ? (h1 + h2) / 2 : (h1 + h2 < 360 ? (h1 + h2 + 360) / 2 : (h1 + h2 - 360) / 2);
  const T = 1 - 0.17*Math.cos(rad(Hb-30)) + 0.24*Math.cos(rad(2*Hb)) + 0.32*Math.cos(rad(3*Hb+6)) - 0.20*Math.cos(rad(4*Hb-63));
  const RC = 2 * Math.sqrt(Cpb ** 7 / (Cpb ** 7 + 25 ** 7));
  const SL = 1 + 0.015 * (Lb - 50) ** 2 / Math.sqrt(20 + (Lb - 50) ** 2);
  const SC = 1 + 0.045 * Cpb, SH = 1 + 0.015 * Cpb * T;
  const RT = -Math.sin(rad(2 * 30 * Math.exp(-(((Hb - 275) / 25) ** 2)))) * RC;
  return Math.sqrt((dL/SL)**2 + (dC/SC)**2 + (dH/SH)**2 + RT*(dC/SC)*(dH/SH));
}

const DIST = 0.05, LUM = 0.30;
// 探索で見つけた「同じ xy 距離で知覚差が最小 / 最大」になる組み合わせ
const PAIRS = [
  { n: 1, c: [0.300, 0.570], ang: 90,  label: "緑の領域",     verdict: "ほとんど区別がつかない" },
  { n: 2, c: [0.315, 0.330], ang: 135, label: "白色点の近く", verdict: "明らかに別の色" },
].map((p) => {
  const [dx, dy] = [Math.cos(rad(p.ang)) * DIST / 2, Math.sin(rad(p.ang)) * DIST / 2];
  const a = [p.c[0] - dx, p.c[1] - dy], b = [p.c[0] + dx, p.c[1] + dy];
  const [A, B] = [xyY2XYZ(a, LUM), xyY2XYZ(b, LUM)];
  return { ...p, a, b, ha: hex(A), hb: hex(B), dE: dE00(lab(A), lab(B)) };
});

const INK = "#111", FONT = "Hiragino Sans, Noto Sans JP, sans-serif", MONO = "SF Mono, Menlo, monospace";
const base = fs.readFileSync(process.argv[2], "utf8")
  .replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "")
  .replace(/<rect width="100%" height="100%"[^>]*\/>/, "");

const parts = [];
for (const p of PAIRS) {
  const seg = `M${f(X(p.a[0]))},${f(Y(p.a[1]))}L${f(X(p.b[0]))},${f(Y(p.b[1]))}`;
  parts.push(`<path d="${seg}" stroke="#ffffff" stroke-width="7" stroke-linecap="round" />`,
             `<path d="${seg}" stroke="${INK}" stroke-width="3" stroke-linecap="round" />`);
  for (const q of [p.a, p.b])
    parts.push(`<circle cx="${f(X(q[0]))}" cy="${f(Y(q[1]))}" r="5" fill="${INK}" stroke="#ffffff" stroke-width="2" />`);
  const [mx, my] = [X((p.a[0] + p.b[0]) / 2), Y((p.a[1] + p.b[1]) / 2)];
  const off = p.n === 1 ? [-26, 0] : [30, -20];
  parts.push(`<circle cx="${f(mx + off[0])}" cy="${f(my + off[1])}" r="13" fill="${INK}" stroke="#ffffff" stroke-width="2.5" />`,
             `<text x="${f(mx + off[0])}" y="${f(my + off[1]) + 6}" text-anchor="middle" font-family="${FONT}" font-size="16" font-weight="700" fill="#fff">${p.n}</text>`);
}

const PX = 512, SW = 140, SH2 = 74;
const panel = [`<text x="${PX}" y="64" font-family="${FONT}" font-size="17" fill="${INK}">xy色度図上の距離はどちらも <tspan font-family="${MONO}" font-weight="600">0.05</tspan></text>`];
PAIRS.forEach((p, i) => {
  const y = 108 + i * 190;
  panel.push(`<circle cx="${PX + 13}" cy="${y}" r="13" fill="${INK}" />`,
    `<text x="${PX + 13}" y="${y + 6}" text-anchor="middle" font-family="${FONT}" font-size="16" font-weight="700" fill="#fff">${p.n}</text>`,
    `<text x="${PX + 36}" y="${y + 6}" font-family="${FONT}" font-size="17" font-weight="600" fill="${INK}">${p.label}</text>`,
    `<rect x="${PX}" y="${y + 26}" width="${SW}" height="${SH2}" fill="${p.ha}" />`,
    `<rect x="${PX + SW}" y="${y + 26}" width="${SW}" height="${SH2}" fill="${p.hb}" />`,
    `<rect x="${PX}" y="${y + 26}" width="${SW * 2}" height="${SH2}" fill="none" stroke="#00000033" />`,
    `<text x="${PX}" y="${y + SH2 + 50}" font-family="${MONO}" font-size="19" font-weight="600" fill="${INK}">ΔE00 = ${p.dE.toFixed(1)}</text>`,
    `<text x="${PX + 132}" y="${y + SH2 + 50}" font-family="${FONT}" font-size="16" fill="#444">${p.verdict}</text>`);
});
panel.push(`<text x="${PX}" y="${H - 34}" font-family="${FONT}" font-size="18" font-weight="600" fill="${INK}">同じ距離でも色差は約 ${(PAIRS[1].dE / PAIRS[0].dE).toFixed(0)} 倍違う</text>`);

fs.writeFileSync(process.argv[3], `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
<rect width="100%" height="100%" fill="#ffffff" />
${base}
${parts.join("\n")}
${panel.join("\n")}
</svg>
`);
console.log(`wrote ${process.argv[3]}`);
PAIRS.forEach((p) => console.log(`  ${p.n} ${p.label}: ${p.ha} ↔ ${p.hb}  ΔE00 = ${p.dE.toFixed(2)}  距離 ${Math.hypot(p.b[0]-p.a[0], p.b[1]-p.a[1]).toFixed(4)}`));
