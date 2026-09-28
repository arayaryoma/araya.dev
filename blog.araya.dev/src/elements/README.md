# 記事用カスタム要素

記事の中で HTML / CSS の実際のレンダリング結果を見せるための Custom Elements です。
ここに登録した要素は、次の 3 か所で同じように動きます。

| 場所                 | 描画のされ方                                                                                                                 |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| ブログのビルド       | `src/lib/rehype-declarative-shadow-dom.ts` が Declarative Shadow DOM としてサーバーレンダリングする（JS なしでも表示される） |
| ブログの閲覧時       | `index.ts` の `defineElements()` が要素を定義し、DSD の shadow root をそのまま引き継ぐ                                       |
| エディタのプレビュー | `editor.araya.dev/client/markdown.ts` が DOMPurify の許可リストに加え、ブラウザ側で描画する                                  |

どれも `templates.ts` に並んだ `ElementTemplate` を読むだけなので、**新しい要素は
テンプレートを 1 つ書いて `templates.ts` に足せば、ブログでもエディタでも使えます**。
エディタ側のコードを触る必要はありません。

守るべきルールはリポジトリ直下の `AGENTS.md`（「Custom Elements」の節）にあります。

## 新しい要素を追加する

例として、2 色を並べて比べる `<color-pair a="#ffffff" b="#ffd2d2">` を作ります。

### 1. テンプレートを書く

`src/elements/color-pair.ts`:

```ts
import { cssValue, type ElementTemplate } from "./template";

/**
 * `<color-pair a="#ffffff" b="#ffd2d2">白と薄いピンク</color-pair>`
 */
export const colorPair: ElementTemplate = {
  tagName: "color-pair",
  attributes: ["a", "b"],
  shadowHTML({ attribute }) {
    const a = cssValue(attribute("a")) ?? "transparent";
    const b = cssValue(attribute("b")) ?? "transparent";
    return `<style>
  :host { display: block; }
  .pair { display: grid; grid-template-columns: 1fr 1fr; block-size: 120px; }
  .a { background: ${a}; }
  .b { background: ${b}; }
</style><div class="pair"><div class="a"></div><div class="b"></div></div><slot></slot>`;
  },
};
```

書くときの決まりごと:

- **DOM API を使わない。** このファイルはブログのビルド中に Node から読み込まれます。
  `document` や `HTMLElement`、`CSSStyleSheet` を参照するとビルドが落ちます。
- **スタイルは shadow root 内の `<style>` に書く。** `adoptedStyleSheets` や
  `element.style` は DSD で表現できないので、SSR した HTML に反映されません。
- **属性の値を `<style>` に埋め込むときは必ず `cssValue()` を通す。** `<>{};\` を含む
  値は `null` になるので、スタイルシートやその外に抜け出せません。
- **属性の値を HTML に埋め込まない。** 埋め込みたくなったら、属性ではなく子要素
  （light DOM + `<slot>`）で受け取れないか考えてください。
- **light DOM の中身を HTML として描画するときは `stripScripts()` を通す。**
  （`render-demo.ts` を参照）。ブログには CSP がないためです。
- **属性名は小文字にする。** DOMPurify は小文字にした名前で許可リストを照合します。
- 見出しや本文として読ませたい文字は、shadow root に書かずに light DOM に置いて
  `<slot>` で出します。RSS など JS も DSD も効かない場所でも文字が残るようにするためです。

### 2. `templates.ts` に登録する

```ts
import { colorPair } from "./color-pair";

export const templates: readonly ElementTemplate[] = [
  colorSwatch,
  renderDemo,
  colorPair,
];
```

これでブログの SSR、ブラウザでの定義、エディタの許可リストのすべてに反映されます。

### 3. 記事で使う

`.md` の記事に、HTML ブロックとして書きます。

```md
<color-pair a="#ffffff" b="#ffd2d2">
  白と薄いピンク
</color-pair>
```

- **`.mdx` では使えません**（ビルドエラーになります）。MDX は `<template>` の中身を
  落とすため、DSD を出力できないからです。
- 開始タグは 1 行に収め、要素の中に空行を入れないでください。CommonMark の HTML
  ブロックは開始タグの行で始まり、空行で終わります。崩すと途中から Markdown として
  解釈されたり、`<p>` に包まれたりします。
- 前後は空行で区切ります。文の途中に書くとインライン HTML 扱いになり `<p>` に包まれます。

### 4. 確認する

```sh
# エディタ: 型チェックとビルド（要素のコードは esbuild でバンドルされる）
cd editor.araya.dev && pnpm check && pnpm build:client

# ブログ: 下書きも含めてビルドし、DSD が出力されているか見る
cd blog.araya.dev && DRAFTS=1 pnpm exec astro build
grep -c 'shadowrootmode' dist/posts/<slug>/index.html
```

ブラウザでは次の 2 点を確認します。

- DevTools で JavaScript を無効にしても表示が同じこと（SSR できているか）
- エディタのプレビューでも同じ見た目になること（`pnpm dev` でエディタを起動）

### 5. デプロイ

`main` に push すると `.github/workflows/build-and-deploy.yml` がブログとエディタの両方を
デプロイします。エディタは要素のコードをビルド時にバンドルしているので、**デプロイが
終わるまで、エディタのプレビューには新しい要素が出ません**（DOMPurify に消されて中の
文字だけが残ります）。要素の追加と、それを使う記事のコミットは、デプロイが終わった
あとなら順番を気にしなくて大丈夫です。

## 記事の書き方そのものを増やしたいとき

` ```html demo ` のように Markdown の記法から要素を生成したい場合は、テンプレートの
追加に加えて、Markdown を HTML にする 2 つのパイプラインを両方変える必要があります。

- ブログ: remark プラグイン（例: `src/lib/remark-render-demo.ts`）を書き、
  `astro.config.mjs` の `remarkPlugins` に足す
- エディタ: `editor.araya.dev/client/markdown.ts` の `marked.use({ renderer })` に同じ変換を足す

記法の判定は `demo-fence.ts` のように共有の関数にして両方から呼び、プレビューと本番で
判定がずれないようにしてください。
