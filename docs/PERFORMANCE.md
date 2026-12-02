# KuboClash — Teknik Sanat & Performans Raporu (`PERFORMANCE.md`)

> **Sorumlu Ajan:** Ajan 6 — Teknik Sanatçı / Performans Ajanı  
> **Hedef Platform:** Düşük/Orta Seviye Android WebView (Capacitor 8) & Mobil Tarayıcılar — Kararlı **60 FPS** (`16.67 ms` kare bütçesi)  
> **Görsel Kalite İlkesi:** Tüm optimizasyonlar `docs/ART_BIBLE.md` ve `docs/DESIGN_SYSTEM.md` kurallarındaki görsel kaliteyi (135° bevel, seramik mikro-doku, Fever fazları, özel blok okunabilirliği) **hiç düşürmeden** uygulanmıştır.

---

## 1. ÖNCE DÜŞÜN, SONRA YAP — Analitik Karar Özeti

- **(a) Hedef:** Düşük ve orta seviye Android WebView cihazlarda 8×8 tahta render maliyetini, bellek ayak izini, VFX/CSS GPU katman yükünü ve başlangıç JS paket boyutunu azaltarak kararlı 60 FPS ve minimum boşta pil tüketimi sağlamak.
- **(b) Kısıtlar:** `docs/ART_BIBLE.md` (`135°` tek ışık, sıfır saf siyah, sıfır `backdrop-filter: blur`), `VFX_BUDGET_TOKENS` (`maxParticles: 136`, `maxPopupCount: 4`), `devicePixelRatio <= 2`, görsel kaliteyi koruma ve UI yerleşimine dokunmama.
- **(c) Değerlendirilen Alternatifler:**
  1. Her karede 64 soket + sonsuz 60Hz `rAF` çalıştırmak *(Reddedildi: bekleme anlarında Android GPU/batarya tüketimi ve gereksiz raster maliyeti)*.
  2. Offscreen statik tahta tabanı + akıllı idle-sleep/30fps pasif nabız + LRU sprite cache + sıfır `shadowBlur` + GPU-composited CSS + Vite `manualChunks` *(Seçilen)*.
- **(d) Seçilen Çözüm:** Canvas tarafında tekrarlanan statik işleri önbelleğe alıp yalnızca değişen anlarda tam 60 FPS çalıştırmak, CSS animasyonlarını tamamen `transform`/`opacity` compositor katmanına taşımak ve React/Capacitor bağımlılıklarını ayrı chunk'lara bölmek.
- **(e) Riskler & Önlemler:** `boardBaseCanvas` invalidation (`cssSize:dpr:themeId` anahtarı), idle-sleep uyanma kaçırma riski (`ResizeObserver`, `visibilitychange`, prop `useEffect` ve `effectEvent` üzerinden `requestRender()`) ve `vfx` `dtMs` sıçraması (`resetFrameClock()`).

---

## 2. Uygulanan Optimizasyonlar ve Sınırların Nedenleri (1 Cümle / Karar)

| Alan / Dosya | Optimizasyon veya Sınır | 1 Cümlelik Teknik Neden |
| :--- | :--- | :--- |
| **Statik Tahta Cache**<br>`src/render/BoardCanvas.tsx` | Dış gölge, 3D bezel, üst key-light, oyuk taban, 4×4 kadran ayracı ve 64 oyulmuş boş soket `boardBaseCanvas` offscreen bitmap'ine pişirilir; her karede tek `ctx.drawImage()` basılır. | Her karede ~192+ şekil ve 64 `clip()` maliyetini tek bir offscreen `drawImage()` çağrısına indirerek mid/low-end Android WebView'larda Canvas CPU/raster süresini dramatik biçimde düşürür. |
| **Akıllı Idle-Sleep `rAF`**<br>`src/render/BoardCanvas.tsx` | Aktif sürükleme, `vfx.hasActiveEffects()`, `placeSquash` (`180ms`) veya `bombTargetMode` yokken 60Hz `requestAnimationFrame` döngüsü durdurulur (`ResizeObserver` / `visibilitychange` / prop değişiminde `requestRender()` ile uyanır). | Oyuncunun düşündüğü bekleme anlarında gereksiz 60Hz yeniden çizimi keserek Android WebView'da boşta GPU kullanımını ve pil tüketimini neredeyse sıfıra indirir. |
| **Pasif Nabız 30 FPS Throttle**<br>`src/render/BoardCanvas.tsx` | Tahtada yalnızca pasif `bomb`/`prism`/`galaxy` parıltısı veya `streak >= 3` kenar nabzı varken (sürükleme/VFX yokken) çizim `32ms` (~30 FPS) aralığına kısılır; `prefers-reduced-motion: reduce` altında pasif döngü tamamen kapatılır. | Yavaş sinüzoidal parıltılarda 60 FPS ile görsel olarak ayırt edilemeyen 30 FPS throttle kullanarak aktif etkileşim dışı GPU/batarya yükünü yarıya düşürür. |
| **Zero-Alloc Bitmask & Hızlı Yol**<br>`src/render/BoardCanvas.tsx`, `src/render/drawBlock.ts` | Satır/sütun temizleme kontrolü `new Set()` yerine 8-bit bitmask (`clearRowMask`/`clearColMask`) ile yapılır ve normal bloklarda `ctx.save()`/`ctx.restore()` yığın çağrısı atlanır. | Her karede tekrarlanan küme nesnesi ayırmalarını ve 64 blok için gereksiz Canvas durum yığını kopyalamalarını ortadan kaldırarak GC duraksamalarını önler. |
| **DPR Üst Sınırı (`dpr <= 2`)**<br>`src/render/BoardCanvas.tsx`, `src/render/drawBlock.ts`, `src/render/PieceMini.tsx`, `src/render/ThemePreviewBoard.tsx` | Canvas piksel oranı `Math.min(window.devicePixelRatio || 1, 2)` ile sınırlandırılır. | 3x–4x yoğunluklu mobil ekranlarda 2x'in üzerindeki çözünürlük kullanıcı gözüne ek netlik katmadan piksel dolgu alanını (fill-rate) %125–%300 artırdığı için 2x sınırı GPU darboğazını engeller. |
| **LRU Sprite Cache (`MAX_TILE_SPRITES = 256`)**<br>`src/render/drawBlock.ts` | `tileSpriteCache` Map sırası üzerinden O(1) LRU yenileme/atma uygular ve atılan veya temizlenen canvas'ların `width = 0; height = 0;` ile bitmap belleğini sıfırlar. | `clear()` kaynaklı ani 64-blok yeniden pişirme takılmalarını (frame spike) önlerken farklı skin ve boyut geçişlerinde WebView GPU/RAM belleğinin şişmesini sınırlar. |
| **VFX `shadowBlur` Kaldırma & In-Place Havuz**<br>`src/render/vfx.ts` | Prizma zincirindeki `ctx.shadowBlur = 10` üç katmanlı yarı-saydam double-draw halo ile değiştirildi; tüm efekt listeleri her karede `.filter()` yerine `compactInPlace()` ile yerinde sıkıştırılır. | Android WebView software/tile-based GPU'larda en pahalı işlem olan Canvas `shadowBlur` filtresini ve kare başına 8 dizi ayırması üreten GC baskısını sıfırlar. |
| **VFX Parçacık & Popup Bütçesi**<br>`src/design/tokens.ts`, `src/render/vfx.ts` | `VFX_BUDGET_TOKENS` (`maxParticles: 136`, `maxPopupCount: 4`, `particlesPerClearedCell: 5`) sınırları korunur. | Çoklu satır/kombo patlamalarında bile parçacık sayısını sabit bütçede tutarak alt segment cihazlarda 16.67 ms kare süresinin aşılmasını önler. |
| **GPU-Composited CSS Animasyonları**<br>`src/styles.css` | `.btn-shine-sweep::after` (`left` → `transform: translate3d() + opacity`), `.room-radar-dot` (`box-shadow` → `::after` `transform: scale() + opacity`), `.drag-overlay` (`will-change: left, top` → `will-change: transform`) ve `.ambient-layer` (`contain: strict`) optimize edildi. | Layout ve paint tetikleyen `left`/`box-shadow` animasyonlarını yalnızca compositor thread'de çalışan `transform`/`opacity` katmanlarına taşıyarak ana iş parçacığı yükünü ortadan kaldırır. |
| **Vite Chunk Ayrıştırma**<br>`vite.config.ts` | `build.rollupOptions.output.manualChunks` ile `react-vendor` (`react`, `react-dom`, `scheduler`) ve `capacitor-vendor` (`@capacitor/*`) chunk'ları ayrıldı. | `546.14 kB` tekil JS paketini `314.61 kB` ana uygulama + `223.22 kB` React + `12.33 kB` Capacitor parçalarına bölerek `> 500 kB` uyarısını kaldırır ve Android WebView'da paralel parse ile ilk açılışı hızlandırır. |

---

## 3. Ölçülen Build & Doğrulama Sonuçları

### Bundle Boyutları (`pnpm.cmd run build` — `tsc -b && vite build`)

| Çıktı Dosyası | Önce (Baseline) | Sonra (Chunked) | Değişim |
| :--- | :--- | :--- | :--- |
| `dist/assets/index-*.js` | `546.14 kB` (`gzip: 159.64 kB`) *(>500 kB uyarısı)* | **`314.61 kB`** (`gzip: 86.95 kB`) | **`-42.4%`** (Uyarı temizlendi) |
| `dist/assets/react-vendor-*.js` | *(index içinde gömülü)* | **`223.22 kB`** (`gzip: 69.24 kB`) | Bağımsız önbelleklenen vendor chunk |
| `dist/assets/capacitor-vendor-*.js` | *(index + küçük parçalar)* | **`12.33 kB`** (`gzip: 4.75 kB`) | Native köprü proxy'leri tek chunk |
| `dist/assets/index-*.css` | `85.82 kB` (`gzip: 15.19 kB`) | **`86.14 kB`** (`gzip: 15.23 kB`) | GPU-composited keyframe güncellemeleri |

### Test & Mobil Senkronizasyon Doğrulaması
- `pnpm.cmd test` (`vitest run`): **5 test dosyası / 29 test geçti (0 hata)**.
- `pnpm.cmd run build` (`tsc -b && vite build`): **0 TypeScript / Vite hatası, 0 chunk boyut uyarısı**.
- `pnpm.cmd run android:sync` (`cap sync android`): **0 hata ile Android `assets/public` güncellendi**.
