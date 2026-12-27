# 視界之外 · Beyond the Horizon：專案交接文件

呢份文件係俾下一個對話（或者下一個人）接手用。擺入 Claude 專案嘅「專案知識」，再開新對話，就可以由呢度繼續，唔使由頭講過。

## 一眼睇晒

| | |
|---|---|
| 玩 | https://pschanwkca.github.io/beyond-the-horizon/ |
| 程式碼 | https://github.com/pschanwkca/beyond-the-horizon （`main`，推上去就自動出街） |
| 平台 | 瀏覽器。手機打橫、電腦都得。Three.js r182，純 ES modules，冇 build 步驟 |
| 版本 | v0.25（2026 年 12 月 27 日） |
| 之後 | 網頁版做到滿意先轉 Unreal Engine。Steam 暫時唔理 |

## 做呢隻 game 嘅規矩

1. **真實行先。** 地形、重力、天空、太陽角度、大氣、數字，全部跟量度到嘅資料。冇人量度過嘅，照鄰近嘅資料推，唔好扮有。
2. **唔係打怪獸。** 係去、係睇、係搞清楚發生咩事。遇到嘢，企定，俾佢睇清楚你。打係最後先發生，而且係玩家自己揀。
3. **每次都真係由太空跌到地面。** 冇黑畫面、冇 loading 遮住。每個世界有自己嘅重力、步法、聲、光。
4. **畫面標準係 The Last of Us 嗰種寫實。** 發光線條、霓虹、遊戲感嘅圓圈，一律唔要。光要有來源。
5. **人要似人。** 動作用真人錄低嘅動作做底，腳要踩實地。**維加同萊拉嘅樣係 Jason 揀定咗嘅（`mdl/people.bin`、`tex/vega_*`、`tex/lyra_*`），唔好換人。** 試過用相片人物（Microsoft Rocketbox）代替，佢唔要，已經成個攞走。**就算淨係整靚啲佢兩個（皮膚、頭髮、太空衣），都要先俾相佢睇，佢話得先可以推上去。**
6. **故事同畫面都係原創。** 可以有《星際啟示錄》嘅精神，唔可以抄佢嘅場面、角色、對白、音樂。
7. **每次更新，GitHub 同 Claude artifact 兩邊一齊更新。** 推之前行 `python3 tools/stamp.py`，等玩家部機唔會新舊檔案撈埋。
8. **電話一定係打橫玩。** 直揸電話，`index.html` 開頭嗰段 `STAGE` 會自己將成個畫面轉 90 度；新加嘅字、掣、觸控都要用返 `innerWidth／innerHeight` 同 CSS 嘅 vw／vh，唔好自己讀 `screen`。
9. 同 Jason 講嘢用繁體中文（廣東話口語），短啲，講結果。

## 故事（有劇透）

**一句：** 一個人飛過八個世界去搵佢細妹留低嘅聲，最後發現自己唔係嗰個人。

- **序章　地球，3385。** 流浪者（黑洞）拆緊地球。維加攞太空衣、去發射站、自己飛上太空，由屋頂到一百公里一鏡到底。腳下面個地裂開，跟住睇住地球俾拉長、拉斷。
- **第一章　火星。** 搵到萊拉個中繼站同萊拉本人。落地底，見到守熱者，敲返個節奏，攞到第一塊界碑碎片。完場一句：「木星嗰邊嘅訊號，仲響緊。」
- **第二章　八支中繼樁。** 醒返，有人敲門。六分儀話佢瞓咗好耐。萊拉喺八個世界各留低一支樁，每支有一段錄音。玩家自己揀次序。
  - 線索：錄音日子對唔上；啲人叫佢做「你」唔叫佢做「哥」；歐羅巴冰下面有嘢識敲同一個節奏。
- **崔頓　真相。** 真正嘅維加喺歐羅巴冰下面死咗。冰下面嗰個存在接住咗佢嘅記憶同個樣，行咗上嚟。你就係佢。
  - 選擇：A「收到。我喺度。」 B「我唔係你阿哥。不過你敲門，我聽到。」
- **第一次接觸。** 外星人唔係喺遠處搵到。係玩家自己。
- **尾聲　屋企。** 3358 年嘅地球存檔，一個島，天未光。行上小路，喺細個嗰間屋敲門。細路女：「哥？」「……唔係。」「我識敲，係因為你教我。」「噉你入嚟啦。出面凍。」門開，太陽由海面升起。

**角色：** 維加（主角）、萊拉（細妹）、六分儀（船上嘅 AI）、晨星號（艘船）、流浪者（黑洞）、築界者（留低界碑嘅）、收割者（守住界碑嘅）、守熱者（火星地底）、深淵之母。

**主題：時間，同埋有人應門。** 每隻音樂、艾奧嘅震動、克拉肯嘅浪、冰下面嘅光、火星嗰個守熱者、屋企嗰道門，用嘅都係同一個敲門節奏：`[0, 0.55, 1.1, 2.0, 2.35, 3.3]` 秒。

## 顏色同字

底 `#000000`，字 `#EDEBE6`，細字 `#8E8A84`，船上時間 `#FFC27A`，宇宙時間 `#8EC9FF`，警告 `#FF5A3C`。字體 Michroma（英文、數字）同 Noto Sans TC（中文）。

## 程式點砌

| 檔案 | 做咩 |
|---|---|
| `index.html` | 頁、選單、HUD、樣式、章節之間點跳（`openWorlds`、`world`、`heard`、`MASTS`） |
| `js/game.js` | 序章同第一章嘅主循環、檢查點、暫停、鏡頭、`EYE` 第一人稱 |
| `js/city.js` `js/paris.js` `js/classic.js` | 地球條街：真實樓面同街道嘢（`paris.js`） |
| `js/rooms.js` | 讀入同畫出「預先計好光」嘅地方（太空衣舖、07 號樓、發射站、海角、熔岩管） |
| `js/lab.js` `js/site.js` | 07 號樓實驗室；發射站空地、倒數鐘、火、液氧霧、濕地、會塌嘅發射架。`js/nasa.js` 係後備 |
| `js/tube.js` | 火星地底嗰條熔岩管（`js/cave.js` 係後備） |
| `js/look.js` | 皮膚、布、皮革、泥，加喺任何材質上面。其他遊戲都用得 |
| `js/contact.js` | 腳底同身下面嗰撻暗位 |
| `js/lights.js` | 場景可以有三十盞燈，但係每格畫面只揀最緊要嗰幾盞真係計，手機先行得順 |
| `js/ruin.js` | 樓房損毀、瓦礫、樹、車、馬路 |
| `js/plss.js` | 主角背囊 |
| `js/merge.js` | 將唔郁嘅嘢合埋一齊畫，手機先行得順 |
| `js/flight.js` `js/meteors.js` | 升空、隕石 |
| `js/atmos.js` | 大氣：光喺空氣入面點散，預先計成表。成個升空過程嘅天色、霧、日落都由佢出 |
| `js/coast.js` `js/cloud.js` `js/plume.js` | 卡納維拉爾角真實海岸線同城市、可以飛入去嘅立體雲、會食光嘅煙 |
| `js/highsky.js` `js/milky.js` | 真星圖、真銀河相、黑洞、月球解體。地球、太空、去火星途中、火星都用同一個天 |
| `js/finale.js` `js/breakup.js` `js/rift.js` | 地球瓦解。`breakup.js` 讀 `mdl/flow.bin`（真係計出嚟嘅潮汐撕裂模擬）同 `mdl/crust.bin`（真實板塊邊界）；分鏡喺 `finale.js` 個 `SHOTS`；`rift.js` 係離地一百公里望落去嘅裂縫 |
| `js/ship.js` `js/voyage.js` | 晨星號、去火星 |
| `js/mars.js` `js/explore.js` `js/cave.js` | 第一章火星：由 400 公里一鏡到底跌到停機坪（`fallTick`）、兄妹重逢（`reunionTick`，分鏡表喺入面）、中繼站、熔岩管 |
| `js/jezero.js` | 第一章火星嘅真地面：NASA／USGS 量度嘅耶澤羅隕石坑。喺船上已經開始載入（`prepareJezero`）；載唔到就自動用返舊地面 |
| `js/base.js` | 萊拉中繼站 |
| `js/post.js` | 畫面最後處理（光暈、色調、顆粒）。全部場景共用一套緩衝區，每個場景只係有自己嘅設定 |
| `js/creatures.js` `js/combat.js` | 火星地底嘅生物：`watch` → `calm` 或者 `chase`；玩家先動手先會打 |
| `js/world/world.js` | 第二章每個世界嘅主循環：降落、行、升返上去、近景遠景兩次畫 |
| `js/world/terrain.js` | 地面引擎（下面有講） |
| `js/journey.js` | 無縫：將太空（`sol.js`）同地面（`world.js`）駁埋做一段飛行。未到就喺背後整好地面，到咗交接高度兩個畫面由同一對眼畫，1.3 秒溶過去；返上去一樣 |
| `js/cruise.js` | 交接高度（`HAND`，公里）、飛行速度、太空座標同地面座標互換 |
| `js/world/ship.js` | 架夜隼喺地面上空：飛、自己着陸、落機、上機、起飛、入大氣層嘅火 |
| `js/world/wild.js` | 落喺未量度過嘅地方：用軌道相加嗰個世界嘅地質推算出嚟，畫面會講明 |
| `js/world/sites.js` | 每個世界嘅數字：座標、重力、大氣、日照、用邊幾塊地 |
| `js/world/play.js` | 每個世界發生嘅事同對白 |
| `js/world/sky.js` | 真實嘅天：18,850 粒星、行星、衛星，按日子計 |
| `js/world/stones.js` `dust.js` `props.js` `holo.js` | 石、塵、道具、全息錄音 |
| `js/world/abyss.js` | 歐羅巴冰下面 |
| `js/world/home.js` | 尾聲：黎明嘅天、海、草、樹、間屋 |
| `js/motion.js` + `mdl/motion.bin` | 真人動作、低重力步法、腳踩實地 |
| `js/player.js` | 主角個模型、太空衣、動作狀態、再入等離子（`setShield`） |
| `js/body.js` + `mdl/people.bin` | 兩兄妹嘅身體同塊面。眨眼、講嘢郁口、眼神喺 `FACE_VS`；`st.say = 1` 就會講嘢 |
| `js/helm.js` + `mdl/helm.bin` | 晨星號艦橋。太陽光同火星嘅光只會由圓頂、地窗、六個舷窗入嚟 |
| `js/eye.js` | 第一人稱同頭盔玻璃 |
| `js/music.js` + `snd/` | 配樂、55 種聲、六分儀把聲 |
| `js/gargantua.js` | 黑洞：逐條光線追 |
| `js/sol.js` `js/survey.js` `js/ephem.js` | 真實太陽系、落去睇地球、行星位置 |
| `tools/` | 所有自己生成嘅嘢嘅原始碼：地磚、島、動作、音樂、人 |
| `kit/` | 可以拎去其他 game 用嘅部分 |

### 地面引擎

- 地面 = 幾個高度場相加：有衛星量度過就用真地形（`macro`），再加無縫地磚用幾個大細鋪（`layers`）。同一條式，GPU 用嚟畫，CPU 用嚟計腳踩邊度，所以唔會浮空或者插入地。
- 圍住鏡頭畫一圈圈方環，每圈粗一倍，跟住星球嘅真曲率彎。由 26 公里高一路跌到地面都係同一塊地。
- 每塊地磚烘一次「向住太陽嘅最高角度」，所以由 4 公里高嘅山到一粒石仔嘅影都啱，而每粒像素只使讀一次貼圖。
- 近景同遠景分兩次畫（`post.render(near, cam, W, H, t, {scene: far, cam: camF})`），所以 2 厘米同 100 公里都唔會閃。

### 耶澤羅（第一章火星）

- 三塊真地形疊埋：`jz_far`（82 公里闊，80 米一格）、`jz_near`（20 公里，20 米一格）、`jz_site`（400 米，0.78 米一格）。原點 = 毅力號 2021 年落地嘅位置（北緯 18.4447、東經 77.4508），x 向東、z 向南，單位米。
- 點由原始數據整出嚟：`tools/jezero.py`。
- 站嘅地面磨平咗半徑 96 米，嗰度高度 = 0。所有嘢問高度都用 `groundH(x, z)`。
- 改顏色、石頭、霧：`js/world/sites.js` 嘅 `jezero`。

### 預先計好光嘅地方（`tools/rooms/`）

電影同 The Last of Us 嘅室內靚，係因為光係預先計好：每盞燈、每扇窗嘅光彈完幾次先落到牆度。呢度用返同一個方法。

1. 每個地方一個 Python 檔：`shop.py`、`lab.py`、`yard.py`（空地）、`cape.py`（遠景）、`tube.py`（熔岩管）。用 `kit.py` 嘅 `box`、`bar`、`tube`、`panel` 砌，用 `props.py` 擺 NASA 真模型。
2. 物料由 `tex.py` 生成（`python3 tex.py <資料夾> [名]`），招牌海報由 `art.py` 畫。
3. 睇樣：`stage.py` 嘅 `shoot`，用 Blender（`pip install bpy`）影一張。
4. 計光同打包：`python3 bake.py lab <貼圖資料夾> <game 資料夾> 144 96`。出 `mdl/lab.bin` 同 `tex/rooms/lab_*.jpg`。光分三組（主光、火、閃燈），喺 game 入面可以各自變暗、閃。
5. `js/rooms.js` 嘅 `createRoom(renderer, root, 'lab')` 擺入場景。牆唔使計任何燈；真燈只照人。

### 地球瓦解點計出嚟（`tools/finale/`）

1. `tde.c`：十萬粒「鐵同岩石」，有自己嘅引力、壓力、摩擦，喺黑洞撕裂距離入面兜圈。`gcc -O3 -march=native -ffast-math -fopenmp tde.c -o tde -lm`，`./tde 100000 100000 67 10.96 35 0.15 c.bin 180 0.08`，大約四分鐘。
2. `fit.py c.bin flow.bin`：將結果變成「地球入面任何一點、任何時間去咗邊」，得 306 KB。
3. `plates.py PB2002_plates.json crust.bin`：真實板塊邊界，每塊再碎做六百幾塊。
4. 鏡頭：`js/finale.js` 嘅 `SHOTS`，每行係 `[秒, 鏡頭 x y z, 望住 x y z, 視角]`，x 向黑洞、y 係畫面向下、z 係太陽嗰邊，一個單位一千公里。

### 加一個新世界

1. 喺 `js/world/sites.js` 抄一個最似嘅，改 `lat lon R g`、`macro`、`layers`、`color`、大氣。
2. 要新地形就喺 `tools/macros.c` 加，用 `tools/packtile.py` 壓成 `data/tiles/m_xxx.bin`。
3. 喺 `js/world/play.js` 寫嗰度發生咩事。
4. 喺 `index.html` 嘅 `PLACES` 加一行，影張 `img/world/xxx.jpg`。

### 換或者加樓

1. `tools/paris.py` 由 [zeux/niagara_bistro](https://github.com/zeux/niagara_bistro) 抽樓同街道嘢出嚟，轉向、對齊、整貼圖；`tools/paris.mjs` 減面、壓細，變成 `mdl/paris.bin`。
2. 喺 `js/city.js` 嘅 `H('hotel', x0, x1, 'N')` 一行一棟咁擺；`dressStreet` 擺街上嘅嘢。
3. 爛位喺 `js/ruin.js` 嘅 `BITES`：x、y、z、半徑。

## 喺自己部機行

```
git clone https://github.com/pschanwkca/beyond-the-horizon
cd beyond-the-horizon && python3 -m http.server 8765
```

開 `http://localhost:8765/`。改完儲存，重新整理就見到。

**試嘢用嘅開關（瀏覽器主控台）**

- 直接去一個世界：`BTHworld('moon', {at:'ground'})`，`at` 可以係 `space`、`fall`、`ground`。名：`moon mercury venus io europa enceladus titan kraken triton mars abyss home`。
- 直接去序章或者第一章某一段：`localStorage.setItem('bth.cp2', JSON.stringify({cp:'shop', timeLeft:200}))` 再㩒「繼續旅程」。`cp` 可以係 `wake shop nasa space voyage orbit mars marsx`。
- 畫質：`localStorage['bth.q']` = 0、1、2。第一人稱：`bth.fp`。音樂：`bth.music`。把聲：`bth.voice`。

## 未做、想做

0. 無縫飛行：地球同四個巨行星未駁（地球仲係撳「落去睇下」；氣體行星冇地面）。試法：`node tools/play/fly.cjs --lib <node_modules 嘅上一層> --out <資料夾> --worlds moon,mars`。一行入面唔好用 `//` 註解，後面嗰截會冇晒。

1. 發射站近地嗰片草地同建築，由半空望落去仲係平。
2. 木衛三、木衛四：地形已經有（`m_ganymede.bin`、`m_callisto.bin`），未有故事同道具。
3. 木星、土星：飛入雲入面。
4. 冥王星：冇可以商用嘅地圖，要自己由 NASA 原圖整。
5. 配樂同聲效只係用頻譜同音量檢查過，未有人耳聽過，要 Jason 聽完講邊首唔啱。
6. iPhone 真機未試過 v0.20 之後嘅版本，要留意載入時間、流暢度同記憶體。
7. 收費之前要換或者確認授權嘅嘢，全部寫咗喺 `CREDITS.md`，粗體嗰啲。

## 轉 Unreal 嗰陣

- **帶得走：** 故事、對白、分鏡、數字、`data/tiles`（解開係高度圖，入 Landscape 或者 Nanite displacement）、`snd/`、天文計算（`js/ephem.js`）、黑洞嘅式。
- **唔使帶：** 地面引擎、天空、動作。Unreal 自己有 Nanite、Lumen、Sky Atmosphere、Motion Matching，做得更好。
- **注意：** CMU 動作可以擺入賣錢嘅 game，但係唔可以將動作資料本身再賣。
