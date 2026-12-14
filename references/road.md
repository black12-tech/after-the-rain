# 路面と側溝

道路の傷み方は [RoadDamageDetector の住宅路の例](https://github.com/IshitaTakeshi/RoadDamageDetector/blob/master/images/detection_example1.png) を含む舗装路の写真を参考にした。側溝の継ぎ目と細長い補修跡を路地の奥へ視線を導く要素として使い、路肩に局所的な亀甲状のひび割れを加えた。白い区画線の断片は片側の一部区間だけに残した。写真はテクスチャとして使用していない。

- `textures/asphalt.jpg` は骨材の起伏に由来する勾配を RG に、拡散色の濃淡を B に格納する。
- `textures/basins.jpg` は水の溜まる深さを決める高度の偏差、轍の揺らぎ、風化とひび割れの濃淡を RGB に格納する。
- いずれも `tools/pave.py` で生成したオリジナル素材。プロジェクトのルートで NumPy、SciPy、Pillow のある環境から `python3 tools/pave.py` を実行すると再生成できる。通常の起動とビルドには Python は不要。
- 鋳鉄蓋の花模様は Canvas で描いたオリジナル。側溝の格子蓋はメッシュ、コンクリートの目地と水抜き穴はシェーダーで表現する。

`src/road.js` は Three.js 付属の Reflector で鏡像の視点を求め、MeshStandardMaterial の直接光と鏡像を合成する。法線の乱れと鏡像のミップレベルを場所ごとに切り替える。雨滴の波紋は水の溜まった部分だけに現れる。路面は水平で、水の流れや深さごとの屈折、個々のひび割れの幾何形状は近似している。
