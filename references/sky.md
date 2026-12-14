# 夕空と環境光

`textures/cumulus.jpg` と `textures/cumulus.bin` は本作のために `tools/clouds.cpp` で生成したオリジナル素材です。外部画像や第三者の HDRI は使用していません。第三者へのクレジット表記は不要です。

路地の軸を方位角 0 とし、左にわずかに寄せた夕日と、その右上に光の縁が見える入道雲を配置しました。地平線に近い層雲、中心の塔状の雲、上空の薄雲はそれぞれ高度と密度を変えています。積雲は三次元の密度場として合成し、視線方向と太陽方向にサンプリングして光の透過と自己遮蔽を積分しています。空からの散乱光と雲内の多重散乱は近似です。

360° × 90° の上半球を事前計算し、線形 RGB 各成分 L を `log2(1+8L)/7` で圧縮します。4096 × 1024 の JPEG は通常の写真と違い、シェーダー内で線形輝度に戻してから描画します。小さい方の BIN は 256 × 64 の同じ空の RGB 8 bit データです。起動時に路地の見通しと地面の反射光を近似して半精度の正距円筒テクスチャを作り、Three.js の PMREM に渡します。

雲の移動は描画時に仰角別にサンプリング方向を変えて表現します。雲自体の成長と形状変化はシミュレートしていません。環境光マップは静的です。

## 再生成

素材はリポジトリに同梱しています。通常のビルドには以下の作業は不要です。GCC と ImageMagick 6 がある環境で、リポジトリのルートから実行できます。

```sh
g++ -O3 -ffast-math -fopenmp -march=native tools/clouds.cpp -o /tmp/clouds
/tmp/clouds 6144 > /tmp/clouds.ppm
convert /tmp/clouds.ppm -resize '4096x1024!' -quality 97 -sampling-factor 4:4:4 textures/cumulus.jpg
convert /tmp/clouds.ppm -resize '256x64!' -depth 8 rgb:textures/cumulus.bin
```

構図と発色の確認だけなら `/tmp/clouds 2048 preview > /tmp/check.ppm` で中央 90° をトーンマッピングした画像を作成できます。
