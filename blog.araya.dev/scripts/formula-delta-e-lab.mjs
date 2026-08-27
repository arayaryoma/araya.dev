import fs from "node:fs";

const INK = "#111";
const SERIF = "Times New Roman, Nimbus Roman No9 L, serif";
const FONT = "Hiragino Sans, Noto Sans JP, sans-serif";

// 文字送りは実測できないので、Times 系の概算幅で組む。
const W_OF = { "Δ": 0.72, "(": 0.33, ")": 0.33, "+": 0.57, "=": 0.57, "−": 0.57, ",": 0.25, " ": 0.25 };
const width = (s, size, italic) =>
  [...s].reduce((a, ch) => a + (W_OF[ch] ?? (italic ? 0.52 : /[0-9]/.test(ch) ? 0.5 : 0.6)) * size, 0);

const out = [];
let cx = 0;
const put = (s, size, { italic = false, dy = 0, fill = INK } = {}) => {
  out.push(`<text x="${cx.toFixed(1)}" y="${(BASE + dy).toFixed(1)}" font-family="${SERIF}" font-size="${size}"${italic ? ' font-style="italic"' : ""} fill="${fill}">${s}</text>`);
  cx += width(s, size, italic);
};
const gap = (n) => { cx += n; };

const S = 36, SUP = 21, SUB = 19;
let BASE = 96;

// 左辺 ΔE*ab
put("Δ", S); put("E", S, { italic: true });
const eEnd = cx;
put("*", SUP, { dy: -16 });
out.push(`<text x="${eEnd.toFixed(1)}" y="${(BASE + 10).toFixed(1)}" font-family="${SERIF}" font-size="${SUB}" font-style="italic" fill="${INK}">ab</text>`);
cx = eEnd + Math.max(width("*", SUP), width("ab", SUB, true));
gap(16); put("=", S); gap(16);

// 根号の中身を先に組んで幅を測る
const radStart = cx;
const inner = [];
const pushInner = (fn) => { const s = cx; fn(); inner.push([s, cx]); };
gap(18);
for (const [i, ch] of ["L", "a", "b"].entries()) {
  if (i) { gap(10); put("+", S); gap(10); }
  put("(", S); put("Δ", S); put(ch, S, { italic: true });
  const t = cx; put("*", SUP, { dy: -16 }); cx = t + width("*", SUP);
  put(")", S);
  const p = cx; put("2", SUP, { dy: -18 }); cx = p + width("2", SUP);
}
gap(14);
const radW = cx - radStart;

// 根号は文字では伸びないのでパスで描く
const top = BASE - 34, bot = BASE + 12;
const rad = `M${radStart.toFixed(1)},${(BASE - 8).toFixed(1)}L${(radStart + 6).toFixed(1)},${(BASE - 11).toFixed(1)}L${(radStart + 12).toFixed(1)},${bot.toFixed(1)}L${(radStart + 20).toFixed(1)},${top.toFixed(1)}L${(radStart + radW).toFixed(1)},${top.toFixed(1)}`;
out.unshift(`<path d="${rad}" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linejoin="miter" stroke-linecap="round" />`);

const lineW = cx;

// 2行目: 各成分の定義
BASE = 176;
cx = 0;
const S2 = 23, SUP2 = 14, SUB2 = 13;
for (const [i, ch] of ["L", "a", "b"].entries()) {
  if (i) { gap(6); put(",", S2); gap(22); }
  put("Δ", S2); put(ch, S2, { italic: true });
  let t = cx; put("*", SUP2, { dy: -10 }); cx = t + width("*", SUP2);
  gap(8); put("=", S2); gap(8);
  for (const n of [2, 1]) {
    if (n === 1) { gap(7); put("−", S2); gap(7); }
    put(ch, S2, { italic: true });
    t = cx; put("*", SUP2, { dy: -10 });
    out.push(`<text x="${t.toFixed(1)}" y="${(BASE + 7).toFixed(1)}" font-family="${SERIF}" font-size="${SUB2}" fill="${INK}">${n}</text>`);
    cx = t + Math.max(width("*", SUP2), width(String(n), SUB2));
  }
}
const line2W = cx;

const PAD = 40;
const W = Math.max(lineW, line2W) + PAD * 2;
const H = 250;
const body = out.map((s) => s.replace(/x="([\d.-]+)"/, (m, v) => `x="${(+v + PAD).toFixed(1)}"`)
                              .replace(/d="M([\d.-]+),/, (m, v) => `d="M${(+v + PAD).toFixed(1)},`)
                              .replace(/L([\d.-]+),/g, (m, v) => `L${(+v + PAD).toFixed(1)},`));

fs.writeFileSync(process.argv[2], `<svg xmlns="http://www.w3.org/2000/svg" width="${W.toFixed(0)}" height="${H}" viewBox="0 0 ${W.toFixed(0)} ${H}">
<rect width="100%" height="100%" fill="#ffffff" />
${body.join("\n")}
<text x="${(W / 2).toFixed(0)}" y="${H - 30}" text-anchor="middle" font-family="${FONT}" font-size="17" fill="#555">CIE 1976 色差式（ΔE*ab）— L*a*b* 空間でのユークリッド距離</text>
</svg>
`);
console.log(`wrote ${process.argv[2]}  (${W.toFixed(0)}x${H})  1行目 ${lineW.toFixed(0)}px / 2行目 ${line2W.toFixed(0)}px`);
