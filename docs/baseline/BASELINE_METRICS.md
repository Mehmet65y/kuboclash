# KuboClash — Faz 0 Taban Ölçüm Raporu (`BASELINE_METRICS.md`)

> **Tarih:** 2026-12-15  
> **Git Taban Etiketi / Dal:** `v1-baseline` (`6494835`) → `overhaul/v2`  
> **Durum:** Değişiklik öncesi ölçülmüş ham gerçekler (kod değiştirilmedi)

---

## 1. Test, Build & Paket Boyutları

| Ölçüm | Taban Değeri | Not / Kanıt |
|---|---|---|
| **Birim / Entegrasyon Testleri (`pnpm test`)** | **20 dosya, 97/97 test geçti** (`7.28s–10.66s`) | `vitest run` (`drawBlock.test.ts` dahil) |
| **TypeScript + Vite Build (`pnpm run build`)** | **0 hata** (`14.91s`), **1,782 modül** | `tsc -b && vite build` |
| **Ana Giriş JS (`dist/assets/index-*.js`)** | `305.82 kB` (gzip `85.34 kB`) | Bölünmüş chunk |
| **React Vendor (`dist/assets/react-vendor-*.js`)** | `223.21 kB` (gzip `69.25 kB`) | Ayrı vendor chunk |
| **PlayArena Chunk (`dist/assets/PlayArena-*.js`)** | `101.53 kB` (gzip `31.87 kB`) | Lazy modül |
| **Locales Chunk (`dist/assets/locales-*.js`)** | `81.56 kB` (gzip `28.94 kB`) | 11 dil sözlüğü (yalnız kısmi kullanım) |
| **CSS Toplamı (`dist/assets/index-*.css`)** | `209.58 kB` (gzip `36.77 kB`) | Kaynakta **10,421 satır** tüm `.css` dosyaları |
| **İmzalı Release AAB (`v1.0.6`, `versionCode 8`)** | **`11,165,083 byte` (`10.65 MB`)** | `android/app/build/outputs/bundle/release/app-release.aab` |
| **3D Blender WebP Varlıkları (`public/assets/3d/`)** | **26 WebP = `283,578 byte` (`~277 KB`)** | `art-source/render_aaa_all.py` |

## 2. Büyük Monolit Dosya Satır Sayıları

| Dosya / Klasör | Gerçek Satır Sayısı | Belge İddiası (Drift) |
|---|---|---|
| `src/ui/App.tsx` | **2,036 satır** | `src/App.tsx` olarak eski belgelerde geçiyordu (`src/App.tsx` yok) |
| `src/ui/PlayArena.tsx` | **2,564 satır** | Eski planda ~3,000 |
| `src/styles/` + alt modüller (toplam CSS) | **10,421 satır** | `src/styles.css` ~8,100 olarak geçiyordu (`home.css` 3,379, `modals.css` 2,053, `mobile/screens.css` 1,742, `arena.css` 1,296, `base.css` 512, `mobile/shell.css` 455, `mobile/arena.css` 391) |
| `server/*.ts` (testler hariç) | **2,957 satır** | `matchmaker.ts` 1,025, `billingVerifier.ts` 706, `index.ts` 538, `leaderboardStore.ts` 346, `sessionAuth.ts` 311, `cloudKv.ts` 63 |

## 3. Blender MCP Canlı Bağlantı Testi

- **Sunucu:** `mcp-for-blender_blender` (`Blender 5.3.1`, port `9876`, addon v2.3)
- **Test:** Yeni temiz sahnede küp (`primitive_cube_add`), kamera ve alan ışığı kurularak `512×512` şeffaf RGBA WebP render alındı.
- **Kanıt:** [blender_mcp_test.webp](./blender_mcp_test.webp) (`7,086 byte`), görsel olarak doğrulandı.

## 4. Çoklu Ekran Boyutu Tarayıcı Taban Ölçümü (`http://127.0.0.1:5174/`)

| Viewport | İlk Yükleme (`gotoMs` / `networkidle`) | Konsol / Ağ Hataları | Gözlenen Temel Kusurlar |
|---|---|---|---|
| **Küçük Mobil (`360×640`)** | `774 ms` / `936 ms` | 0 konsol, 0 HTTP 4xx/5xx | `"Kraliyet Arenası"` -> `"Kraliyet Are..."` kesiliyor; sol yüzen `"Günlük"` butonu merkez kart sol kenarına hafif biniyor; Ayarlar modalı dar dikey kaydırmayla alt barın hemen üstüne sıkışıyor. |
| **Standart Mobil (`390×844`)** | `541 ms` / `820 ms` (`ttiMs: 652 ms` + ~1s splash fade) | 0 konsol, 0 HTTP 4xx/5xx | Merkez kart `200px` genişlikte kaldığı için `"Kraliyet Arenası"` hala `"Kraliyet Are..."` kesiliyor; Play Arena ve Mağaza taşmasız. |
| **Tablet (`768×1024`)** | `564 ms` / `2068 ms` (splash dahil) | 0 konsol, 0 HTTP 4xx/5xx | Konteyner `~678px` genişliğe gerilirken `HEMEN OYNA` (`650×63`) ve lig rozeti aşırı uzuyor; Play Arena tahtası büyümediği için tahta ile tepsi arasında büyük dikey boşluk ve yanlarda koyu boş şerit kalıyor. |

- **Doğrulanan Referans Ekran Görüntüleri:**
  - [baseline_mobile_390x844_play.png](./baseline_mobile_390x844_play.png) (`200,089 byte` — 8×8 Play Arena `classic` Blender 3D karoları)
  - [baseline_tablet_768x1024.png](./baseline_tablet_768x1024.png) (`561,516 byte` — Tablet 768×1024 Play Arena yerleşim boşluğu)
