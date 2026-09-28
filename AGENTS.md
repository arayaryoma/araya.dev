## Imported Claude Cowork project instructions

## Custom Elements

Custom Elements を実装するときは、必ず Declarative Shadow DOM (DSD) で SSR できるようにする。
JS の読み込みを待たずにページと同時に描画され、JS なしでも表示が崩れないようにするため。
新しい要素を追加する手順は `blog.araya.dev/src/elements/README.md` を参照。

- shadow root の中身は DOM API を使わない関数（`ElementTemplate.shadowHTML`）として 1 か所に書き、
  ビルド時の SSR とブラウザでの描画の両方がそれを使う。記事用の要素は
  `blog.araya.dev/src/elements/` に置き、`templates.ts` に登録する。
- ブラウザ側は `attachInternals().shadowRoot` に DSD の shadow root があればそのまま使い、描画し直さない。
- `adoptedStyleSheets` や CSSOM での値の設定など、宣言的に表せない仕組みに見た目を頼らない。
  スタイルは shadow root 内の `<style>` に書く。
- MDX は `<template>` の中身を落とすため DSD を出力できない。これらの要素は `.md` の記事でだけ使う
  （`.mdx` で使うとビルドエラーになる）。
