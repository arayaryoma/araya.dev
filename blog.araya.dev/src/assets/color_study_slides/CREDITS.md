# color_study 登壇資料 画像クレジット

スライドに貼る際は、各画像の近くに「作者, ライセンス, URL」を表記する。
CC BY / CC BY-SA は表記が**必須**。CC0 と Public domain は法的には不要だが、既存スライドと体裁を揃えるなら書いてよい。
CC BY-SA の画像を**加工した場合**は、その改変版も同じ CC BY-SA で公開する必要がある（無加工で貼るだけなら継承は発生しない）。

## マンセル表色系

### munsell-system.svg

- ライセンス: **CC BY-SA 3.0**（表記必須）
- 作者: (記載なし)
- ファイルページ: https://commons.wikimedia.org/wiki/File:Munsell-system.svg
- 表記例: `Wikimedia Commons, CC BY-SA 3.0, https://commons.wikimedia.org/wiki/File:Munsell-system.svg`

### munsell-5-pb-5y.png

- ライセンス: **CC BY-SA 3.0**（表記必須）
- 作者: Jacobolus
- ファイルページ: https://commons.wikimedia.org/wiki/File:Munsell 5 PB 5Y.png
- 表記例: `Jacobolus, CC BY-SA 3.0, https://commons.wikimedia.org/wiki/File:Munsell 5 PB 5Y.png`

### atlas-of-the-munsell-color-system-page-13.jpg

- ライセンス: **Public domain**（表記不要（任意））
- 作者: Albert Henry Munsell (1858–1918)
- ファイルページ: https://commons.wikimedia.org/wiki/File:Atlas of the Munsell Color System page 13.jpg
- 表記例: `Albert Henry Munsell (1858–1918), Public domain, https://commons.wikimedia.org/wiki/File:Atlas of the Munsell Color System page 13.jpg`

## RGB表色系

### colormatch.svg

- ライセンス: **CC BY-SA 4.0**（表記必須）
- 作者: Maneesh
- ファイルページ: https://commons.wikimedia.org/wiki/File:Colormatch.svg
- 表記例: `Maneesh, CC BY-SA 4.0, https://commons.wikimedia.org/wiki/File:Colormatch.svg`

### cie-1931-rgb-colour-matching-functions.svg

- ライセンス: **CC0**（表記不要（任意））
- 作者: J.Voss
- ファイルページ: https://commons.wikimedia.org/wiki/File:CIE 1931 RGB colour matching functions.svg
- 表記例: `J.Voss, CC0, https://commons.wikimedia.org/wiki/File:CIE 1931 RGB colour matching functions.svg`

## RGB→XYZ

### cie-1931-xyz-color-matching-functions.svg

- ライセンス: **CC BY-SA 4.0**（表記必須）
- 作者: User:Acdx
- ファイルページ: https://commons.wikimedia.org/wiki/File:CIE 1931 XYZ Color Matching Functions.svg
- 表記例: `User:Acdx, CC BY-SA 4.0, https://commons.wikimedia.org/wiki/File:CIE 1931 XYZ Color Matching Functions.svg`

## hsl/lch/lab

### hsl-color-solid-cylinder.png

- ライセンス: **CC BY-SA 3.0**（表記必須）
- 作者: SharkD
- ファイルページ: https://commons.wikimedia.org/wiki/File:HSL color solid cylinder.png
- 表記例: `SharkD, CC BY-SA 3.0, https://commons.wikimedia.org/wiki/File:HSL color solid cylinder.png`

### cielab-color-space-front-view.png

- ライセンス: **CC BY-SA 4.0**（表記必須）
- 作者: Holger Everding
- ファイルページ: https://commons.wikimedia.org/wiki/File:CIELAB color space front view.png
- 表記例: `Holger Everding, CC BY-SA 4.0, https://commons.wikimedia.org/wiki/File:CIELAB color space front view.png`

### cielab-color-space-top-view.png

- ライセンス: **CC BY-SA 4.0**（表記必須）
- 作者: Holger kkk Everding
- ファイルページ: https://commons.wikimedia.org/wiki/File:CIELAB color space top view.png
- 表記例: `Holger kkk Everding, CC BY-SA 4.0, https://commons.wikimedia.org/wiki/File:CIELAB color space top view.png`

## Oklab/Oklch

### oklab-vs-oklch-rgb.svg

- ライセンス: **CC0**（表記不要（任意））
- 作者: KyleThayer
- ファイルページ: https://commons.wikimedia.org/wiki/File:Oklab vs oklch rgb.svg
- 表記例: `KyleThayer, CC0, https://commons.wikimedia.org/wiki/File:Oklab vs oklch rgb.svg`

### oklab-vs-lab-bins-of-rgb-colors.png

- ライセンス: **CC0**（表記不要（任意））
- 作者: KyleThayer
- ファイルページ: https://commons.wikimedia.org/wiki/File:Oklab vs LAB Bins of RGB Colors.png
- 表記例: `KyleThayer, CC0, https://commons.wikimedia.org/wiki/File:Oklab vs LAB Bins of RGB Colors.png`

## 自作（出典表記不要）

### lightness-hsl-vs-oklch.svg

生成: scripts/lightness-hsl-vs-oklch.mjs

### formula-delta-e-lab.svg

CIE 1976 色差式 ΔE\*ab。根号は文字だと式全体に伸びないためパスで描画。
生成: scripts/formula-delta-e-lab.mjs

### colordiff-on-cie1931xy.svg

xy色度図が知覚的に均等でないことを示す図。同じ xy 距離 0.05 の2組を比較。
色差は CIEDE2000（JIS Z 8781-6:2017）で算出。
生成: scripts/plot-colordiff-on-cie1931xy.mjs
ベース図に CIE1931xy_blank.svg（BenRG, パブリックドメイン）を使用。

### blackbody-on-cie1931xy.svg

xy色度図の全体図に黒体軌跡と白色点(A / D50 / D65 / E)を重ねたもの。
黒体軌跡はプランクの法則を CIE 1931 等色関数で積分して算出、D 系列は CIE 昼光の式から算出。
生成: scripts/plot-blackbody-on-cie1931xy.mjs
ベース図に CIE1931xy_blank.svg（BenRG, パブリックドメイン）を使用。

### illuminants-on-cie1931xy.svg

黒体軌跡はプランクの法則を CIE 1931 等色関数で積分して算出、昼光軌跡は CIE 昼光の式から算出。
生成: scripts/plot-illuminants-on-cie1931xy.mjs
ベース図の色と馬蹄形に CIE1931xy_blank.svg（BenRG, パブリックドメイン）を使用。

### gamuts-on-cie1931xy.svg / z9103-on-cie1931xy.svg / wave-particle.svg

src/assets/images/color_study/ にあるもの。前2枚はベース図に BenRG の CIE1931xy_blank.svg（パブリックドメイン）を使用しているため、その旨だけ添える。
