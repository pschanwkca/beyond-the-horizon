# 共用工具包

由《視界之外》抽出嚟，俾 Jason 其他遊戲用嘅部分。全部係 Three.js 嘅 ES module，冇 build 步驟，手機行得到。

**睇住佢行：** https://pschanwkca.github.io/beyond-the-horizon/kit/

| 檔案 | 用嚟做咩 | 要一齊抄嘅嘢 |
|---|---|---|
| **[`character/`](character/README.md)** | **成個人點樣做：動作、皮膚、衫、泥、腳踩實地、光。** 有示範頁、GLB，同埋可以即刻加落你角色度嘅 `js/look.js` | 睇入面嘅 README |
| `human.js` | 真人錄低嘅動作（企、講嘢、慢行、行、緩跑、跑、游水、由地下起身），自動套入任何人形骨架：Mixamo、Ready Player Me、Unreal 人形、VRM | `js/motion.js`、`mdl/motion.bin`（58 KB） |
| `street.js` | 7 棟真實歐陸舊樓、17 件街道嘢（燈、垃圾桶、枱凳、路障、花盆、路牌、煙囪、天線），同埋佢哋嘅磚石、木、屋頂貼圖 | `mdl/paris.bin`（2 MB）、`tex/paris/`（7 MB） |
| `sky.js` | 用真空氣散射計出嚟嘅天，由天未光到正午，連太陽色、環境光、霧色都計埋俾你 | 冇，一個檔案搞掂 |
| `ground.js` | 無縫地面：碎石、裂岩、鵝卵石、山脊、冰、霜、熔岩、沙波。可以攞高度俾角色踩，又可以變貼圖 | `data/tiles/<名>.bin`（每個約 1 MB） |
| `sound.js` | 腳步（塵、沙、石、冰、濕地、金屬）、呼吸、風、海、雨、裂冰、引擎，同埋循環音樂 | `snd/` |

**點搬：** 保持資料夾位置唔變（`kit/`、`js/motion.js`、`mdl/`、`tex/paris/`、`data/tiles/`、`snd/`）。你嘅頁要有 `three` 嘅 import map。喺 r160 試過。如果你嘅頁係用 `<script>` 載入 three（`window.THREE`），import map 將 `three` 指去 `./kit/three-global.js`。每個檔案頂部有用法。

```js
import { loadHuman } from './kit/human.js';
const H = await loadHuman(), who = H.on(gltf.scene);
// 每格畫面
who.update(dt, { speed: 1.4 });      // 每秒幾多米；企、行、跑自己會過渡，隻腳唔會滑
```

## 仲有啲寫法值得抄

- **成條街嘅損毀** `js/ruin.js`：喺世界座標定幾個「缺口」（`BITES`），所有牆、窗、樓板用同一條式切，所以樓會真係爛穿，見到入面樓層。`ruinable(材質)` 就加到。
- **落塵、積灰** `ashy(材質)`：向天嘅面自動有灰。**舊同污糟** `js/paris.js` 嘅 `worn(材質)`：滴水痕、牆腳泥，唔會重複。
- **爛玻璃、亮燈嘅窗** `js/paris.js` 嘅 `glassMat`、`litMat`：每塊玻璃自己決定爛唔爛、有冇人開燈。
- **減少 draw call** `js/merge.js`：唔郁嘅嘢合埋一齊畫，影子另外用一塊皮。呢條街由 1,003 次減到 498 次。
- **由太空一路跌到地面** `js/world/terrain.js`：同一塊地由幾萬米高睇到腳底，中間冇 loading。
- **低重力步法、腳踩斜坡** `js/motion.js` 嘅 `lope`、`plant`。
- **第一人稱同頭盔玻璃** `js/eye.js`。
- **整新音樂** `tools/score/`：音樂係 Python 寫嘅音符，大約 20 秒出一首。每隻遊戲搵一個屬於佢故事嘅節奏，由嗰度生出成套配樂。唔好直接用返《視界之外》嘅曲，嗰個敲門節奏係佢嘅劇情。

## 授權

- `street.js` 嘅樓同嘢嚟自 *Amazon Lumberyard Bistro*（ORCA，CC BY 4.0）。可以用喺賣錢嘅遊戲，但**一定要鳴謝**：「Amazon Lumberyard Bistro, Open Research Content Archive (ORCA), CC BY 4.0」。
- `human.js` 嘅動作嚟自 CMU Graphics Lab Motion Capture Database（mocap.cs.cmu.edu）。可以用喺任何產品，包括賣錢嘅，但唔可以將動作資料本身再賣。
- 其餘（天、地面、聲、音樂、程式）係自己整嘅。

## Unreal 嗰邊

呢啲係網頁版用嘅。Unreal 有更好嘅：樓用 Bistro 嘅原版 FBX（NVIDIA ORCA 有得落），動作用 Epic 嘅 Game Animation Sample，天用 Sky Atmosphere。搬得過去嘅係 `data/tiles` 嘅高度圖、`snd/` 嘅聲，同埋做法。
