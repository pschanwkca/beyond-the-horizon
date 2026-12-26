# 搬去 Unreal Engine 用嘅檔案

| 檔案 | 係咩 | 點用 |
|---|---|---|
| `MS07.glb` | 飛船模型，單位係米，機頭向 −Z。材質分 7 組：body、alu、dark、rcc、bell、glass、foil | Unreal 用 Interchange 直接匯入。隔熱磚同隔熱毯嘅花紋係網頁 shader 畫，唔喺檔案入面，要喺 Unreal 材質重做（做法見 `js/craft.js` 嘅 `skin()`） |
| `../data/sol.json` | 17 個星球嘅真實軌道、自轉、大氣參數，同埋所有檔案文字 | 用 Data Table 或者 JSON 讀入。軌道公式見 `js/sol.js` 開頭 |
| `../tex/sol/*.jpg` | 星球貼圖（等距圓柱投影，經度 0 喺正中） | 直接匯入。`_n` 係法線圖（斜度放大咗 4 倍，藍色通道冇用），`earth_x`：紅=雲、綠=水、藍=高度 |
| `../tex/sol/stars.bin` | 18,850 粒真星，每粒 4 個 int16：赤經×180、赤緯×360、星等×1000、B−V×1000 | 可以用 Niagara 畫 |
| `../mdl/asteroids.bin` | Eros、Itokawa、Bennu 真實形狀 | 格式見 `js/craft.js` 嘅 `loadAsteroids()` |

Unreal 開 Large World Coordinates，1 單位 = 1 厘米。成個太陽系唔好用真距離放落 Level，要跟 `js/sol.js` 嘅 `scene()`：以鏡頭做原點，遠嘅星球按比例縮近。
