---
title: 光・受容・境界
tags:
  - color
date: "2026-08-24"
description: "color_study の登壇資料。主にWebサービスを生業とする人向けに、色彩工学の基礎や、なぜこんなにも色空間の種類があるかについて解説する。 "
draft: true
---

2026年8月24日の[#color_study](https://web-study.connpass.com/event/403483/) の登壇資料

この四角(背景)は何色でしょうか？

<color-swatch background="#ffffff" color="black">
  #FFFFFF
</color-swatch>

白、と答えると思います。
ではこれは？

<color-swatch background="#ff0000" color="white">
  #FF0000
</color-swatch>

赤、ですね。
これはどうでしょう。

<color-swatch background="#ff8888" color="black">
  #FF8888
</color-swatch>

ピンク、ライトピンク、桃色
と呼ぶのが一般的でないでしょうか。

では、これはどうでしょう。

<color-swatch background="#ffd2d2" color="black">
  #FFD2D2
</color-swatch>

これをWeb上でディスプレイで見ている人は薄いピンクに見えるか、環境や色覚特性によっては白に見えているかもしれません。
この発表をプロジェクターに投影されたスクリーンで見ている人にはおそらくほぼ白に見えていると思います。

どこまでが赤、どこまでがピンク、どこまでが白かは、表示環境や見る人によって変わってしまうということです。

<color-swatch background="linear-gradient(to right, #ff0000, #ffffff)" color="black">
  #FF0000 → #FFFFFF
</color-swatch>

そもそも、赤とは、白とは、なんでしょうか。どうして `#FFFFFF`が白で、`#FF0000`が赤なのでしょうか。

ところで、実は「赤」「黄赤」「黄」「緑」「青」「赤紫」の6色については、JISで「安全色」として色の範囲が定義されています。

![CIE 1931 xy色度図上のJIS Z 9103安全色](../../assets/images/color_study/z9103-on-cie1931xy.svg)
JIS Z 9103:2018 表1の色度座標を、CIE 1931 xy色度図上にプロットしたもの。破線は対比色 (白・黒)、×は標準イルミナントD65の位置。ベース図は [CIE1931xy blank.svg](https://commons.wikimedia.org/wiki/File:CIE1931xy_blank.svg) by BenRG (パブリックドメイン, via Wikimedia Commons) を使用。

この図を見たことがあるという人も多いのではないでしょうか？この図が何を表しているかを解説していきます。

![光の波と粒子の二重性](../../assets/images/color_study/wave-particle.svg)
同じひとつの光が、波としても粒子としても記述できる

光子1個がもつエネルギー $E$ は、その光の波長 $\lambda$ だけで決まります。

$$
E = \frac{hc}{\lambda}
$$

$h$ はプランク定数、$c$ は光速です。どちらも定数なので、**波長が短いほどエネルギーが大きい**という関係だけが残ります。波として見たときの「波長」と、粒子として見たときの「エネルギー」は、同じひとつの量の言い換えでしかありません。
