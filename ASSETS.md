# SPACE SPY 0.19 素材台帳

配布先はゲームと公開ソースの両方。素材単体の再配布や抽出に制限がある [Fab Standard License](https://www.fab.com/eula) の商品は今回使っていない。実行時には加工済みファイルだけを自サイトから読む。

| 入力 | 作者・利用条件 | ゲームで使う部分と変更 |
|---|---|---|
| [RobotExpressive.glb](https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/models/gltf/RobotExpressive/RobotExpressive.glb) → bot.glb | Tomás Laulhé (Quaternius) / Don McCurdy [CC0](https://github.com/mrdoob/three.js/tree/dev/examples/models/gltf/RobotExpressive) | 頭・胴・左右の肩、腕、手、腿、すね、足の14メッシュを分離。表情部分を外し、横幅と頭身、胴のテーパー、手足の軸を変更。独自の発光バイザー、装備30種、歩行と呼吸の関節に接続 |
| [Space Kit](https://opengameart.org/content/space-kit) [zip](https://opengameart.org/sites/default/files/space-kit-1.0.zip) → spacefiles | Kenney CC0 | 操作卓、船、パラボラ、配管などを部屋の識別色と共通の塗装に変換 |
| [Space Base Bits](https://github.com/KayKit-Game-Assets/KayKit-Space-Base-Bits-1.0/tree/6dfbcac9927d06283752c4defd4882cfe0d29666) → kayfiles | Kay Lousberg CC0 | 外装・荷物・照明・着陸船を格納庫や設備へ。コンテナを縮小して無線機、背負い装備、靴底へ転用 |
| [UI Pack](https://opengameart.org/content/ui-pack) [zip](https://opengameart.org/sites/default/files/kenney_ui-pack.zip) → uifiles | Kenney CC0 | ボタン3形状の反射と縁を既存のインク色で乗算合成 |
| [metal_plate](https://polyhaven.com/a/metal_plate) → plate.jpg / [blue_metal_plate](https://polyhaven.com/a/blue_metal_plate) → blue.jpg | Poly Haven [CC0](https://polyhaven.com/license) | Diffuse 1K JPG を384pxグレースケールWebPへ。床34%、壁19%の濃度で擦れを合成 |
| [lucide-static 0.468.0](https://registry.npmjs.org/lucide-static/-/lucide-static-0.468.0.tgz) → package | [ISC / MIT 同梱](docs/kit/lucide-LICENSE.txt) | 練習29種とメインメニュー3種。線幅と余白を調整してローカルSVG化 |

ロゴ・帽子・視線・動作・案内サインとマップ構造は独自制作。既存の書体は [lib](docs/lib) の各ライセンス、既存の効果音については [試聴と出典](docs/se/index.html) も参照。

## 再生成

上表の入力ファイルと各展開先を一つのディレクトリに置く。Python 3.10 以降、NumPy、Pillow、ImageMagick の convert、Python Playwright と Chromium を使用する。リポジトリのルートから以下を実行する。

```sh
python tools/kit.py /path/to/sources
python tests/gear.py
python tests/names.py
```

三角形ごとに座標9バイトと塗装番号1バイトを格納し、実行時に色ごとにジオメトリを共有する。素材の更新時は下記入力の SHA-256 とライセンスを再確認する。

```
047f5e5fb3bb6d378bd1df16ca6137f2a596c99b3a1b5690b4020c05aaf6f319  bot.glb
9b96df4925fffb1b460d6479766fb977b604d391a7d7f4f074beab1cc9104512  space.zip
b6b384378f38f60fbfb0bb187b71387885261dd67beba4ccfcc4a681d820a6e8  kay.zip
a8a14a234911eb648c062622915c93e79e94e97cb7f9f375a70f6617f1174318  ui.zip
d87c47325f0b2ac3ad2d6f056889da32b8f1216eafe4ed6534bc02786effe8cc  lucide
a0162bffce47d4a35613a12af22571b28c18412dc5805cbb69eac343554ef750  blue.jpg
c6b6739eac2c75ccc898e753d7833df24eafbdb9aa92fb6eabfb92abd1a680a5  plate.jpg
```

## 0.20　表面仕上げ・人物表示・アニメーション

- 上記 RobotExpressive の Idle、Walking、Wave から計11本のチャンネルを使用。骨の基準角に対する差分と移動量を0〜255に正規化し、首・胴・腕・脚の可動域と歩幅を新しい頭身に合わせた。歩行の位相は座標の移動距離に追従する。
- ヘルメットのラインと通気口は512×1024の自作テクスチャ。塗装ごとに法線を補間し、ガラスと外装の反射を分離。着せ替えは1枠300×300、人物のカットは1枠200×260。小さい表示には顔を切り出し、まばたきはSVGを重ねる。全12色を起動時に一括取得せず、必要な色のシートを参照する。
- [Animate.css 4.1.1](https://registry.npmjs.org/animate.css/-/animate.css-4.1.1.tgz) の fadeInUp、zoomIn、headShake、flash をパネル、選択、誤入力、メーター向けに移動量と配分を調整。Daniel Eden の [MIT ライセンス](docs/kit/animate-LICENSE.txt) を同梱。機材の往復には既存の [Tween.js](docs/lib/tween-LICENSE) の Sinusoidal.InOut を使用。
- 画面演出の参考方向はユーザー提供のUI資料。既存の独自アニメーションも併用している。

### 再生成

SciPy も追加で必要。プロジェクトルートから実行する。描画と画像圧縮はChromiumのバージョンに依存する。

```sh
python tools/pose.py /path/to/sources/bot.glb
python tools/portraits.py
python tests/gear.py
python tests/names.py
```

## 0.21　腕・アクセサリ・ボタン

- RobotExpressive の Hand.L / Hand.R は前腕も収録している。JOINTS_0 と WEIGHTS_0 から指と手のひら側の面を抽出し、袖口に独立した手首を設置した。休止時は親指が前、手のひらが内側。Wave の肘のチャンネルを使って手のひらを正面に向ける。各指を個別に動かす仕様ではない。
- 30種の装備に独自の面取り形状、台座、縁や留め具を追加。耳、布地、金属などの装備も機体のシェーダーを使用する。一部の飾りは取り付け位置を支点として傾ける。試着にはゲーム内と同じモデルと独立したカメラを使う。
- 旧版のKenneyボタン画像は参照用として残し、実行時の背景指定を外した。輪郭の丸み、陰影、押し込み量をCSSで決める。

形状の再生成は tools/kit.py の後、tools/portraits.py、tests/gear.py、tests/names.py の順。ロビー画面と設定は tests/lobby_rules.py、2タブの同期は CHECK_RULES=1 を付けた tests/dock.py で検証できる。

## 0.22　ロビーと装備

Kay Lousberg が公開する以下の KayKit 公式パックの無料版を使用。各アーカイブのライセンスは CC0。パックのデータをそのままゲームから読み込まず、必要な形だけを抽出し、配色、寸法、取り付け角を調整している。

| 公式リポジトリと取得版 | 入力フォルダ | 用途 |
|---|---|---|
| [Adventurers](https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0/tree/672074b73ba276876a19e8816ecdc5241817ab47) | adventure | 帽子の毛皮、円形パーツ、バッジ |
| [Skeletons](https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Skeletons-1.0/tree/15b62b9bad122f72926c10fb14d622c73819fa54) | skeleton | 魔法使いのつばと先端、角兜の耳当てを頭部に合わせて変形 |
| [Halloween Bits](https://github.com/KayKit-Game-Assets/KayKit-Halloween-Bits-1.0/tree/6dc69bf6b2fa766a985754f35ec6a0324090e6c6) | halloween | ドック奥の吊り灯 |
| [Space Base Bits](https://github.com/KayKit-Game-Assets/KayKit-Space-Base-Bits-1.0/tree/6dfbcac9927d06283752c4defd4882cfe0d29666) | space | 装備台座、作戦卓、貨物、背部電源と船内端末の基部 |

各フォルダに配布版を展開し、親ディレクトリを引数に python tools/equipment.py を実行する。頂点とパレットを量子化した docs/kit/equipment.js を出力する。docs/equipment.js は自作の造形と組み合わせ、動かない部品をまとめる。python tests/gear.py と python tools/portraits.py で試着一覧と色別表示を再生成する。

## 0.23　動きと船内材質

[制作資料](docs/showcase/direction.html) は公式サイト上の画像に直接リンクし、ゲーム内の装飾には使わない。P5Rの公式商品ページの無音ループと、P3R・P4リバイバルの公式静止画を比較。CEDECはモバイルUI制作の講演概要を別途参考にした。ゲームの線、弧、帯はCSSとSVGで制作。

[共有されたPBRの解説](https://x.com/circlekinakoboo/status/2139148695618912483) を参考に、床と壁のパネルの溝から法線と接触部の陰影を近似した。粗さ、金属度は素材の種類に応じた演出用の値で、物性計測値ではない。上記Poly Havenの摩耗マスクで粗さを変調。追加の画像は法線と、遮蔽・粗さ・金属度を格納する合成テクスチャの2枚ずつ。3マップで共用する。
