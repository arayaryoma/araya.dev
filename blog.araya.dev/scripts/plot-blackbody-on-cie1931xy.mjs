import fs from "node:fs";
import path from "node:path";

// ベース図の座標系そのまま（BenRG の生成コードより）
const X = (x) => 60 + 512 * x;
const Y = (y) => 475.8 - 512 * y;
const W = 500, H = 526;
const f = (n) => Number(n.toFixed(1));

const src = fs.readFileSync(path.join(import.meta.dirname, "cie1931-cmf-source.txt"), "utf8");
const grab = (n) => src.match(new RegExp(`my @${n} = \\(([\\s\\S]*?)\\);`))[1].split(",").map((s) => parseFloat(s.trim()));
const [xb, yb, zb] = ["xcmf", "ycmf", "zcmf"].map(grab);
const NM = xb.map((_, i) => 360 + i * 5);

// プランクの法則。放射の絶対値は色度に効かないので定数は省く。
const blackbody = (T) => {
  let A = 0, B = 0, C = 0;
  NM.forEach((nm, i) => {
    const l = nm * 1e-9;
    const m = 1 / (l ** 5 * (Math.exp(1.4388e-2 / (l * T)) - 1));
    A += m * xb[i]; B += m * yb[i]; C += m * zb[i];
  });
  const s = A + B + C; return [A / s, B / s];
};

const LOCUS = []; for (let T = 1500; T <= 25000; T += T < 4000 ? 50 : 200) LOCUS.push(blackbody(T));
// 高色温度側は軌跡が詰まるため、ラベルを軌跡の左右交互に振って重なりを避ける。
const TICKS = [2000, 3000, 4000, 5000, 6500, 10000];

const INK = "#111", SERIF = "Nimbus Roman No9 L, Times, serif";
const base = fs.readFileSync(process.argv[2], "utf8")
  .replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "")
  .replace(/<rect width="100%" height="100%"[^>]*\/>/, "");

const d = "M" + LOCUS.map(([x, y]) => `${f(X(x))},${f(Y(y))}`).join("L");
const parts = [
  `<path d="${d}" fill="none" stroke="#ffffff" stroke-width="6.5" />`,
  `<path d="${d}" fill="none" stroke="${INK}" stroke-width="2.6" />`,
];
TICKS.forEach((T, k) => {
  const [x, y] = blackbody(T), [x2, y2] = blackbody(T * 1.04);
  const [dx, dy] = [x2 - x, y2 - y], L = Math.hypot(dx, dy);
  const side = k % 2 === 0 ? 1 : -1;
  const [nx, ny] = [(dy / L) * 0.020 * side, (-dx / L) * 0.020 * side];
  const seg = `M${f(X(x - nx * 0.35))},${f(Y(y - ny * 0.35))}L${f(X(x + nx))},${f(Y(y + ny))}`;
  parts.push(`<path d="${seg}" stroke="#ffffff" stroke-width="5" />`,
             `<path d="${seg}" stroke="${INK}" stroke-width="1.8" />`,
             `<text x="${f(X(x + nx * 1.85))}" y="${f(Y(y + ny * 1.85)) + 5}" text-anchor="middle" font-family="${SERIF}" font-size="16" fill="${INK}" stroke="#fff" stroke-width="3.2" paint-order="stroke">${T >= 10000 ? T / 1000 + "000" : T}K</text>`);
});

fs.writeFileSync(process.argv[3], `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
<rect width="100%" height="100%" fill="#ffffff" />
${base}
${parts.join("\n")}
</svg>
`);
console.log(`wrote ${process.argv[3]}  (${W}x${H})`);
