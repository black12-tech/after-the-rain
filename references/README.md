# 出典・素材・ライセンス

## 配布物

|範囲|制作元・利用条件|
|---|---|
|住宅、車両、空調、自転車、庭木、鉢、道路、電柱、看板、架線|本作向けに制作した手続き生成の形状と Canvas テクスチャ。第三者のモデル・写真の組込みなし|
|[雲と環境光](sky.md)、[アスファルト](road.md)|本作のオリジナル。生成コードは `tools/` に収録|
|スクリーンショットとロード画面|本作をブラウザで描画して撮影。ロード画面は `screenshots/after-the-rain.jpg` を参照|
|Three.js 0.180.0 と付属アドオン|[MIT](../public/THREE-LICENSE.txt)。配信先のルートにも THREE-LICENSE.txt を同梱|
|文字・アイコン|端末のシステムフォントを使用。アイコンは独自のインライン SVG。フォントファイルは同梱していない|

開発・検証には [Vite](https://github.com/vitejs/vite)（MIT）と [Playwright](https://github.com/microsoft/playwright)（Apache-2.0）を使用。生成用の任意ツールは各素材のページを参照。ライブラリのライセンスは本作独自の素材を第三者に再許諾するものではない。

## 観察と判断

- [日本の生活道路と架線](poles.md) に、舗装、塀、道路脇の設備、電柱の実景の出典と観察を記載。
- Poly Haven、Greg Zaal、[Venice Sunset](https://polyhaven.com/a/venice_sunset)（CC0、[Three.js の例で使用される HDR](https://github.com/mrdoob/three.js/blob/dev/examples/textures/equirectangular/venice_sunset_1k.hdr) を閲覧）。開けた場所の夕景では太陽正面の反射は細長く、建物の下半分と石畳は青紫を残す。路地では空が見える面積を狭くし、窓と街灯に暖色の反射を分散した。この HDR はビルドに含めていない。
- 権限・接続上の制限で、夕暮れの住宅街や古民家の構造、映像作品すべての独立した写真比較はできていない。特定の実在する路地の復元ではない。
