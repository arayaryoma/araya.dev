import fs from "node:fs";

// CIE 1931 の定義値。この行列で等色関数が RGB 系から XYZ 系へ移る。
const ROWS = [
  ["0.49000", "0.31000", "0.20000"],
  ["0.17697", "0.81240", "0.01063"],
  ["0.00000", "0.01000", "0.99000"],
];
const LHS = ["X", "Y", "Z"], RHS = ["R", "G", "B"];
const DENOM = "0.17697";

const INK = "#111";
const SERIF = "Times New Roman, Nimbus Roman No9 L, serif";
const FONT = "Hiragino Sans, Noto Sans JP, sans-serif";
const RH = 48;                    // 行の高さ
const H = 250, CY = 120;          // 全体高さと縦中心
const rowY = [CY - RH, CY, CY + RH];

// 角括弧。文字だと3行分に伸びないのでパスで描く。
const bracket = (x, yTop, yBot, w, dir) => {
  const x2 = dir === "left" ? x + w : x - w;
  return `<path d="M${x2},${yTop}L${x},${yTop}L${x},${yBot}L${x2},${yBot}" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="square" stroke-linejoin="miter" />`;
};
const parts = [];
let cur = 34;

// 左辺のベクトル
const vec = (letters, x) => {
  const w = 40, top = rowY[0] - 32, bot = rowY[2] + 14;
  parts.push(bracket(x, top, bot, 11, "left"));
  letters.forEach((s, i) =>
    parts.push(`<text x="${x + w / 2 + 6}" y="${rowY[i]}" text-anchor="middle" font-family="${SERIF}" font-size="34" font-style="italic" fill="${INK}">${s}</text>`));
  parts.push(bracket(x + w + 12, top, bot, 11, "right"));
  return x + w + 12;
};
cur = vec(LHS, cur) + 34;

parts.push(`<text x="${cur}" y="${CY}" font-family="${SERIF}" font-size="34" fill="${INK}">=</text>`);
cur += 46;

// 係数 1/0.17697
const fw = 104;
parts.push(
  `<text x="${cur + fw / 2}" y="${CY - 16}" text-anchor="middle" font-family="${SERIF}" font-size="28" fill="${INK}">1</text>`,
  `<path d="M${cur},${CY - 6}L${cur + fw},${CY - 6}" stroke="${INK}" stroke-width="2.4" />`,
  `<text x="${cur + fw / 2}" y="${CY + 26}" text-anchor="middle" font-family="${SERIF}" font-size="28" fill="${INK}">${DENOM}</text>`);
cur += fw + 30;

// 3x3 行列
const COLW = 128, mw = COLW * 3;
const top = rowY[0] - 32, bot = rowY[2] + 14;
parts.push(bracket(cur, top, bot, 11, "left"));
ROWS.forEach((row, r) => row.forEach((v, c) =>
  parts.push(`<text x="${cur + 22 + COLW * c + COLW / 2}" y="${rowY[r]}" text-anchor="middle" font-family="${SERIF}" font-size="28" fill="${INK}">${v}</text>`)));
parts.push(bracket(cur + mw + 44, top, bot, 11, "right"));
cur += mw + 44 + 44;

cur = vec(RHS, cur);
const W = cur + 34;

parts.push(`<text x="${W / 2}" y="${H - 26}" text-anchor="middle" font-family="${FONT}" font-size="17" fill="#555">CIE 1931 RGB 表色系から XYZ 表色系への変換</text>`);

fs.writeFileSync(process.argv[2], `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
<rect width="100%" height="100%" fill="#ffffff" />
${parts.join("\n")}
</svg>
`);
console.log(`wrote ${process.argv[2]}  (${W}x${H})`);
