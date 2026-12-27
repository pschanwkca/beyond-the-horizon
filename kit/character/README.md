# 角色包：成個人嘅動畫、貼圖、光

由《視界之外》抽出嚟，俾其他 Three.js 遊戲（例如 AFTER ZERO）照住做。寫俾嗰邊嘅 Claude 睇。

**睇住佢行：** https://pschanwkca.github.io/beyond-the-horizon/kit/character/
下面有掣：換人、著太空衣、企／講嘢／行／緩跑／跑／起身、鏡頭、開關「腳踩實地」「貼圖」「骨架」，仲有慢鏡。逐個開關對比，就見到每一層做緊乜。

## 入面有咩

| 檔案 | 係咩 |
|---|---|
| `../../js/look.js` | **貼圖以外嗰層真實感。** `skin()` `cloth()` `leather()` `soil()`，直接加落你現有嘅材質，唔使換模型、唔使 UV。一個檔案，淨係要 three |
| `../../js/contact.js` | **腳底嗰撻暗位。** 腳踩落地先深，提起就散。冇咗佢，人喺陰影入面會好似浮住 |
| `../human.js` | **真人動作。** 自動套入任何人形骨架，識得 `uArmL / fArmL / thighL / shinL / footL` 呢類骨名（零夜嗰套），唔使改名 |
| `person.js` | 成個人一個 function：骨架、身、面、頭髮、衫、太空衣、動作、踩地、識眨眼同郁口 |
| `vega.glb` `lyra.glb` `vega_suit.glb` | 上面嗰啲人，連骨架、貼圖、8 段動作。Blender、Unreal 都開到 |
| `export.js` | 點樣將佢哋變做 GLB |
| `index.html` | 示範頁，亦係「一粒主光 + 環境 + 調色」嘅完整例子 |

背後嘅原檔：`js/body.js`（材質）、`js/motion.js`（步法、踩地）、`js/env.js`（環境反射）、`js/post.js`（菲林感）、`tools/build_bodies.py`（貼圖點樣畫出嚟）、`tools/mocap.py`（動作點樣由錄音室資料變出嚟）。

## 最快嘅用法

```js
import { loadHuman } from './kit/human.js';
import { skin, cloth, leather, soil } from './js/look.js';

// 材質：喺你原本嘅材質上面加，貼圖照用
skin(headMat); skin(bodyMat, { oil: 0.6 });
cloth(outfitMat, { fold: 0.5 });
soil(outfitMat, { from: 0, to: 0.62, color: 0x6e5844 });                       // 靴同褲腳嘅泥
soil(bodyMat, { from: 0.05, to: 0.95, much: 0.55, spots: [[0.1, 0.55, 0.08, 0.13, 0.8]] });   // 跪過地嘅膝頭

// 動作
const H = await loadHuman(), who = H.on(heroRoot);
who.update(dt, { speed });                 // 每秒幾多米。企、慢行、行、緩跑、跑自己過渡
```

高度全部用米，喺綁骨嗰個姿勢度量。模型唔係用米就加 `scale`。
要抄嘅檔案：`kit/human.js`、`js/look.js`、`js/motion.js`、`mdl/motion.bin`，資料夾位置保持一樣。

## 動畫點解似真人

1. **全部係真人錄低嘅**，唔係用 sin 砌。行、跑、企、講嘢、起身，每段都係一個人成個身體一齊郁。
2. **步速跟地速。** 每段動作有自己嘅步幅（米）。播放速度 = 而家行緊嘅速度 ÷ 嗰段嘅步幅，所以隻腳唔會滑。見 `gait()`。
3. **同一隻腳落地嗰刻先溝。** 行同跑用同一條時間線（同相位），行轉跑中間唔會多咗半步。
4. **盆骨高度用返錄低嘅數。** 按隻腳長短放大縮細，再加一個固定嘅微調，令踩住地嗰隻腳啱啱貼地。唔好每格將最低嗰隻腳拉落地，咁樣會冇咗騰空，行路亦會震。
5. **大髀係跟盆骨轉，唔係跟世界轉。** 呢個位錯咗，身向前傾嗰陣條腿會差成 15 度，跑步即刻好硬。
6. **腳踩實地**（`plant()`）：逐隻腳搵佢腳底嗰點嘅高度同斜度，用兩節 IK 搬條腿過去，低嗰隻腳決定個身落幾多。膝頭永遠向大髀面對嗰邊開。跑得快就收返細啲，如果唔係會好似黐住地。
7. **企住都唔會停。** 呼吸令膊頭郁 0.7 度，個頭好慢咁漂，重心由錄低嘅人自己換腳。
8. **塊面永遠有嘢郁。** 眨眼時間唔平均（2 至 6 秒，間中連眨兩下），眼珠係跳去再停，唔係滑過去，講嘢嗰陣下巴先郁。

## 貼圖同材質點解似真

1. **污糟由地下上嚟。** 靴最多，小腿少啲，膝頭同手肘另外有一撻。成身平均噴灰一定假。`soil()` 就係咁計。
2. **冇一件衫係得一隻色。** 大片（10 cm）、中片（3 cm）、細（6 mm）三層明暗一齊乘落去，先似洗過著過。
3. **粗糙度要有圖。** 新同舊、油同乾係靠反光分，唔係靠顏色。太空衣用 `suit_r.jpg`，皮膚用 noise 令 T 位同面頰唔同。
4. **皮膚：紅光行得遠。** 光同影交界嗰條邊要紅，唔係直接變黑。做法：漫射光逐隻色包過去少少（紅 0.34、綠 0.11、藍 0.05）。**只可以改漫射，唔好改高光**，如果唔係輪廓邊會爆紅點。
5. **毛孔、布紋係「高度」，唔係黑點。** 用高度去郁法線，離遠自動收返，唔會閃。
6. **布嘅邊要起毛。** 側面睇嗰陣光一啲，啲布先唔似膠。
7. **頭髮** 係頭皮重複 18 層，每層淨低幼啲疏啲嘅髮絲。

## 點解有電影感：光

同一個人，放喺平均嘅光入面即刻變返公仔。示範頁嘅數：

| | 數值 |
|---|---|
| 主光（得一粒，低，斜後方，暖） | `DirectionalLight(0xffbe8a, 2.9)`，影 2048，`bias -0.0004`，`normalBias 0.02` |
| 天光（弱，凍） | `HemisphereLight(0x8f9aa8, 0x4a3c32, 0.67)`。再高就會平 |
| 反射 | `makeEnv()` 用返同一個太陽方向整環境圖，`gain 0.65` |
| 曝光 | ACES，1.1 |
| 後期 | bloom 0.34（淨係過 1.0 先發光）、暗角 0.3、菲林粒 0.03、影偏凍光偏暖 |
| 霧 | 有少少塵，光穿過窗先見到形狀 |

要訣：**主光同補光差 4 倍以上；光一定要有來源（窗、門、爛咗嘅屋頂）；行過光同影嘅交界，人先有體積。** 鏡頭用 30 至 36 度，企喺膊頭或者腰嘅高度，行嗰陣有 6 mm 嘅手震。

## 俾 AFTER ZERO（零夜）嘅建議

- **攞：** `look.js` 全部、企同講嘢、慢行、起身、光同後期嗰張表。
- **揀住攞：** 行、緩跑、跑。你嗰邊已經有對稱好嘅步法，想試呢邊嘅，唔使用 `human.js`：`clips21/` 已經整好你嗰種格式（21 條骨、每格 89 個數、腳有冇掂地都寫埋），已經喺零夜條骨架上面試過。將兩個檔案放入 `data/`，喺 `loadBody()` 最尾加：

```js
const [j2, b2] = await Promise.all([json('data/bth_body.json'), bin('data/bth_body.bin')]), n0 = BODY.q.length / W;
const all = new Int16Array(BODY.q.length + b2.byteLength / 2); all.set(BODY.q); all.set(new Int16Array(b2), BODY.q.length); BODY.q = all;
for (const k in j2.clips) BODY.c[k] = { ...j2.clips[k], o: j2.clips[k].o + n0 };
// 之後就有 bslow、bwalk、bjog、brun、bidle、btalk（循環）同 bup（由地下起身，8.8 秒）
```

- **唔好換：** 零夜嘅招式。嗰啲係跟 Jason 自己嘅參考片做，繼續用你嗰套。
- 呢邊嘅便服同頭髮係最弱嗰兩樣，唔好照抄。太空衣、皮膚、動作、光先係值得學嘅。

## 授權

- 動作：CMU Graphics Lab Motion Capture Database（mocap.cs.cmu.edu，NSF EIA-0196217）。可以用喺賣錢嘅遊戲，但動作資料本身唔可以再賣。
- 太空衣：NASA 3D Resources 嘅 Z2，已經換走標誌。NASA 冇為遊戲背書。
- 人體：MakeHuman，CC0。面、皮膚、頭髮、衫同所有 shader 係自己整。
