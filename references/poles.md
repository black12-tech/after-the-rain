# 日本の生活道路と架線の観察記録

制作中に以下の公開写真を閲覧した。写真の複製、加工素材、検出ラベルはリポジトリにも公開用ビルドにも収録していない。電柱、架線、灯具、標識の形状と表面は `src/utilities.js` で生成する。地名と番地は架空。

## 道路損傷データセットの検出例

IshitaTakeshi, [RoadDamageDetector in Chainer](https://github.com/IshitaTakeshi/RoadDamageDetector) の公開例。出典となる [Road Damage Dataset](https://github.com/sekilab/RoadDamageDetector) の写真は [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) と記載されている。

- [検出例 1](https://github.com/IshitaTakeshi/RoadDamageDetector/blob/master/images/detection_example1.png) では右側に腕金のある電柱が続き、左側には単独の柱と引込線、低い屋根の上には魚の骨のようなテレビアンテナが見える。建物の間の空に細い線が重なる。右側の塀は横目地がほぼ水平で、天端と地際で汚れの濃さが違う。路面には手前から奥へ細い継ぎ目が伸びている。
- [検出例 2](https://github.com/IshitaTakeshi/RoadDamageDetector/blob/master/images/detection_example2.png) の狭い坂道では路面の明るさが縦方向に帯を作り、左の路肩に亀甲状のひび、壁の根元に落ち葉が集中する。壁の上端には黒い雨筋がある。電線の占める面積は小さい。
- [検出例 3](https://github.com/IshitaTakeshi/RoadDamageDetector/blob/master/images/detection_example3.png) の広い道路では電線が上段と下段に分かれ、手前で目立つ太さや間隔の差が、奥の電柱の付近では一本の線に近づく。

作品では左右の架線の本数を変えて空の抜けを残した。高い位置の三本組、低い位置の太い束、個別の家の壁の金具へ至る細い線で、たるみと太さを変えた。屋根の一部に支柱と横棒を組んだアンテナを配置した。電柱の間隔と高さは画面構成を考慮した創作上の値。

## 市街地の照明器具

SUTD Visual Computing Group, [Tokyo 24/7 Image Retrieval Annotations の画像 00028](https://github.com/sutd-visual-computing-group/tokyo_24-7_image_retrieval_annotations/blob/HEAD/assets/00028.jpg)。元のデータセットの文献は A. Torii et al., [24/7 Place Recognition by View Synthesis](https://doi.org/10.1109/CVPR.2015.7298790), CVPR 2015。写真の再配布条件は未確認のためリンクのみ掲載。

商業地で撮られた写真の中央にある街灯を見ると、鈍い暗色の釣鐘型の笠、笠より小さな乳白色の発光部、縁に巻いた金具が別々の輪郭を作る。路地ではこの比率を一部の灯具に使い、手前の灯具は広く浅い笠にした。
