# KuboClash — Final Görsel & Teknik Kalite Denetim Raporu (`QA_REPORT.md`)

> **Denetçi:** Ajan 7 — Kalite Denetçisi (AI Hissi Dedektifi)  
> **Tarih:** 2026-12-02 (**Tur 2 Final Doğrulama**)  
> **Denetlenen Kapsam:** Ajan 1–6 çıktıları + Tur 1 Rework Düzeltmeleri (Statik kod taraması + `390×844` mobil tarayıcı QA + `vitest` / `vite build` doğrulaması)  
> **Kullanılan Skill'ler:** `kuboclash-block-puzzle`, `game-ui-design`, `antigravity-design-expert`, `game-ui-ux`  
> **Referans Anayasalar:** `docs/ART_BIBLE.md`, `docs/DESIGN_SYSTEM.md`, `docs/PERFORMANCE.md`, `docs/STATE.md`  
> **Genel Karar:** **ONAYLANDI (FINAL PASS — TÜM EKRANLAR `>= 8 / 10`)** — Tur 1'de `<8/10` puanla geri gönderilen 5 ekran + 1 modal ve 2 opsiyonel cila kalemi Ajan 2, 3, 5A, 5B ve 6 tarafından eksiksiz kapatılmıştır; canlı `390×844` mobil ölçümler, statik sızıntı taramaları (`0` aktif kalıntı), `vitest` (`29/29`) ve `tsc -b && vite build` (`0` hata) tam onay vermiştir.

---

## 0. ÖNCE DÜŞÜN, SONRA YAP — Tur 2 Denetim Çerçevesi

### (a) Hedef
Tur 1 denetiminde `<8/10` puanla sorumlu ajanlara iade edilen tüm dokunma hedefi (`<44px`), iç içe/üst üste buton, metin sıkışma/kesilme, neon hex sızıntısı, ışık açısı sapması, renk körlüğü mikro-amblem eşiği ve GPU sürükleme katmanı kalemlerinin gerçekten **sıfır kalıntı** kalacak şekilde kapatıldığını bağımsız statik tarama, satır-satır kod incelemesi, build/test kapısı ve `390×844` canlı mobil doğrulama verileriyle kanıtlamak ve nihai puanları kilitlemektir.

### (b) Kısıtlar
1. **Salt Okunur Denetim:** Ajan 7 hiçbir `.ts`, `.tsx`, `.css` veya varlık dosyasında değişiklik yapmaz; yalnızca doğrulama yapar ve `docs/QA_REPORT.md` + `docs/STATE.md` dosyalarını günceller.
2. **Sıfır Tolerans Eşikleri:** `<44px` dokunma hedefleri, kesilen/kırpılan kullanıcı metinleri, iç içe tıklanabilir elemanlar, saf siyah (`#000000` / `rgba(0,0,0,...)`), `backdrop-filter: blur`, `lucide-react` kaynak importları, `#a855f7/#e879f9/#f472b6` neon hexleri, `145deg`/`110deg` açı sapmaları ve düz `ease` geçişleri sıfır toleransla kontrol edilir.
3. **Platform Gerçekliği:** `390×844` mobil portre görünüm alanı, `devicePixelRatio <= 2`, Capacitor 8 Android WebView uyumluluğu ve gerçek `vitest run` / `vite build` çıktıları esas alınır.

### (c) Değerlendirilen Denetim Metodolojisi Alternatifleri
1. **Alternatif 1 — Yalnızca Tur 1 Değişiklik Özetine Güvenmek:** *Reddedildi.* Bağımsız statik tarama ve kaynak satırı doğrulaması yapılmadan "0 kalıntı" onayı verilemez.
2. **Alternatif 2 — Bağımsız Statik Tarama + Kaynak Satırı Kontrolü + Build/Test Kapısı + `390×844` Canlı Tarayıcı Ölçümlerinin Çapraz Doğrulaması *(Seçilen)*:** Her yasak desenin PowerShell `Select-String` ile tüm `src/` üzerinde sıfırlanmasının kanıtlanması, ilgili bileşen satırlarının okunması, `pnpm.cmd test` + `pnpm.cmd run build` çalıştırılması ve `390×844` canlı piksel ölçümleriyle teyit edilmesi.

### (d) Seçilen Yöntem ve Nedeni
**Alternatif 2** seçilmiştir; çünkü hem statik sızıntıların (ör. `themes.ts`, `styles.css`, `PlayArena.tsx`, `drawBlock.ts`) sıfırlandığını dosya+satır düzeyinde kanıtlar hem de `390×844` canlı görünümdeki gerçek piksel kutularını (`44px`, `168.6×126px`, `366.4×366.4px`, `SKOR 0 → 40`) eşleştirir.

### (e) Denetim Riskleri
- **Kullanılmayan Bağımlılık İzleri:** `package.json:23` içinde `"lucide-react": "^0.511.0"` satırı hâlâ durmaktadır; ancak `src/` içinde **0 import** bulunduğu ve `vite build` çıktılarına dahil edilmediği (`0` byte etki) doğrulanmıştır.
- **Canlı Ölçüm Kapsamı:** Canlı `390×844` ölçümler doğrudan ana akışlar (Ana Menü, 1v1 VS Lobi, Sıralama `VS Ligi`, Klasik Mod sürükle-bırak, `?preview=style`) üzerinden alınmış; ikincil modal içi butonlar (`.mini-link-btn`, `.player-id-chip`, `.vs-room-code-display`) ise CSS/TSX kaynak satırlarından (`min-height: 44px`) teyit edilmiştir.

---

## 1. Acımasız Denetim Soruları — Tur 2 Final Değerlendirmesi

### 1. Bu ekran AI şablonu gibi mi? Hangi öğe ele veriyor?
- **Hayır.** Tüm ekranlarda Kraliyet Mavisi sahne, mat slate-stone paneller (`#dce6f7 -> #c7d6ee`), 3D alt dudaklı butonlar, `135°` tek yönlü ışık ve özel `GameIcons.tsx` 3D vektör seti tek stüdyo elinden çıkmış bütünlük sunuyor.
- Tur 1'de AI/şablon hissi veren 5 bulgu da kapatıldı:
  - `HomeScreen.tsx:90-124`: Üst üste binen `arena-showcase-hit` kaldırıldı; `.arena-league-trigger` ve `.arena-swap-trigger` kardeş başlık satırına taşındı.
  - `App.tsx:718-776`: `.room-waiting-bar` iç içe `role="button"` olmaktan çıkarılarak kardeş `<button className="room-waiting-trigger">` + `.room-bar-actions` flex düzenine geçirildi.
  - `VsLobbyScreen.tsx:163-176`: `"1v1"` ve `"VS Arenası"` arası net `6.0px` boşluk ve `wordSpacing: '0.14em'` sağlandı; 4 `.vs-tier-card` kartının tamamı eşit **`168.6 × 126px`** oldu.
  - `LeaderboardScreen.tsx:218-246`: `"MMR • Aralık 2026"` tam ve kesintisiz görünüyor (`Lig Yolu` `148.4×44px`, `Lobi` `154×44px`).
  - `StylePreviewScene.tsx:469-479` & `stylePreview.css:629-659`: `.kc-theme-grid` 2 sütuna geçirilip 8 tam Türkçe tema adı kırpılmadan sunuldu.

### 2. Işık yönü (`135°`), palet, köşe yarıçapı, gölge (`rgba(9,16,42,...)`), ikon stili (`GameIcons.tsx`) her yerde aynı mı?
- **Evet — Tam Tutarlılık:**
  - `lucide-react` (`src/`): **0 kalıntı**.
  - `#a855f7`, `#e879f9`, `#f472b6` (`src/`): **0 aktif kalıntı** (`themes.ts` tamamen temiz; yalnızca `tokens.test.ts:111` yasak listesi testinde geçiyor).
  - `rgba(0,0,0` / `#000000` (`src/`, `__tests__` ve yorum/etiket dışı): **0 aktif kalıntı**.
  - `backdrop-filter` (`src/`): **0 aktif kalıntı**.
  - `145deg`, `110deg`, `role="button"`, `arena-showcase-hit` (`src/styles.css`, `src/ui/`): **0 kalıntı** (`.home-float-cube` ve `.champ-showcase-card` dahil tüm açılar `135°` / `180°`).
  - `src/styles.css` içinde `#ffffff`: **0 kalıntı** (`App.tsx:642`, `RankRoadmapModal.tsx:94`, `RoomWaitingModal.tsx:82,129,151,242` `var(--kc-ink-on-dark, #f8fafc)` tokenına geçirildi; `GameIcons.tsx` içinde yalnızca SVG specular parlama noktaları ve varsayılan ikon dolgu rengi mevcut).

### 3. Detay yoğunluğu tutarlı mı?
- **Evet.** Oyun tahtası, Ana Menü (`home-logo-lockup` + 2 bölgeli `arena-showcase-pedestal` + `home-action-deck`), 1v1 VS Lobi, Sıralama ve Modallar dengeli nefes alanına sahip. Mağaza `Temalar` sekmesi tamamen boyama `.jpg` (11 tema, 0 `.svg`) standardında. *(Düşük öncelikli estetik not: `Paketler` sekmesindeki `BundlePackArtwork` vektör sandık SVG'leri ile `.jpg` tema kapakları arası hafif detay farkı korunmaktadır; ancak stüdyo tutarlılığını bozacak düzeyde değildir.)*

### 4. Küçük ekranda blok renkleri ayırt ediliyor mu? Renk körlüğü mikro-amblemleri çalışıyor mu?
- **Evet.**
  - `src/render/drawBlock.ts:510-519`: Mikro-amblem eşiği **`bs >= 10`** olarak güncellendi; `hold-slot` ve 5 hücreli `tray-slot` dahil küçük parçalarda dahi deterministik 7 mikro-amblem çiziliyor. `magma`, `cyber` ve `obsidian` line-art skinlerinde `bs >= 24` iken köşe (`0.62`), `10 <= bs < 24` iken tam merkezde (`0.9` ölçek) net basılıyor.
  - `src/systems/themes.ts:620-645`: `gold` (`Kraliyet Altını`) skininin paleti `BLOCK_PALETTE_TOKENS[2,1,0,3,4,5,6].surface` ve `.bottomShadow` değerlerine bağlanarak altının yanında safir/zümrüt/yakut/ametist/turkuaz renk ayrımı netleştirildi.

### 5. Animasyonlar canlı mı, mekanik mi? Hepsi aynı easing mi?
- **Canlı ve Çeşitli.**
  - `BoardCanvas.tsx` (hacim koruyan 3 aşamalı `180ms` squash), `vfx.ts` (`90ms` flash → `19ms` sıralı dalga → `220ms` lineBreak → `380ms` overshoot övgü rozeti) ve `PlayArena.tsx` (`displayScore` `easeOutCubic` rAF sayımı).
  - `src/ui/PlayArena.tsx:1579-1594`: `.drag-overlay.lifted` artık `left: 0; top: 0;` sabitlenip **`transform: translate3d(${dragX}px, ${dragY}px, 0) translate(-50%, -50%) scale(...)`** ile tamamen GPU compositor katmanında taşınıyor.
  - `src/styles.css`: `.tab-btn`, `.progress-fill`, `.rank-progress-fill` vb. mekanik `ease` geçişleri `--kc-anim-button-press-easing` ve `--kc-anim-score-tick-easing` `cubic-bezier` eğrilerine geçirildi (**0** düz `ease` kalıntısı).

### 6. Referans oyunun (Block Blast / Royal Match / Woodoku) yanına koyunca fark nerede?
- **Stüdyo Standardına Ulaştı:** 8×8 oyulmuş tahta derinliği, 4 yüzeyli seramik bloklar, `translate3d` sürükleme, sıralı dalga + WebAudio pentatonik kombo tırmanışı, `>=44px` başparmak dostu üst bar ve alt navigasyon, eşit boyutlu `168.6×126px` VS kartları ve sıfır kesilen Türkçe başlıklarla Block Blast / Royal Match kalitesini yakalamıştır.

### 7. Anlamsız dekoratif süs, bozuk sahte yazı, kesik başlık, `<44px` dokunma hedefi, jenerik ikon var mı?
- **Kesik Başlık:** **Yok** (`MMR • Aralık 2026`, `1v1 VS Arenası`, 8 tam Türkçe tema adı ve alt bar `"Ana Menü"` tek satırda taşmasız).
- **`<44px` Dokunma Hedefi:** **Yok** (`.player-chip` `139×44px`, `.trophy-pill` `97.8×44px`, `.arena-league-trigger` `167.7×44px`, `.arena-swap-pill` `85×44px`, `.mini-link-btn` `min-height: 44px`, `.player-id-chip` `min-height: 44px`, `.vs-room-code-display` `minHeight: 44`, `Lig Yolu` `148.4×44px`, `Lobi` `154×44px`, `.tab-btn` `min-height: 44px`, `.nav-item` `min-height: 44px`).
- **İç İçe Tıklanabilir Eleman / Jenerik İkon / Bozuk Yazı:** **Yok.**

---

## 2. Tur 2 Statik Kod, Kaynak & Build Kanıtları (Doğrudan Çalıştırılan Çıktılar)

| Denetim Kalemi | Kapsam / Komut | Tur 1 Sonucu | Tur 2 Sonucu | Doğrulanan Kanıt |
| :--- | :--- | :---: | :---: | :--- |
| `lucide-react` import taraması | `src/` tamamı | `0` import | **`0` import** | `Select-String` `0` eşleşme (`package.json:23` kullanılmayan dev/dep kaydı bundle'a girmiyor) |
| Neon hexleri (`#a855f7`, `#e879f9`, `#f472b6`) | `src/` tamamı | `14` satır (`themes.ts`) | **`0` aktif eşleşme** | Yalnızca `src/design/__tests__/tokens.test.ts:111` yasak liste testi |
| `#000000` / `rgba(0,0,0` | `src/` (`__tests__` dışı) | `0` aktif | **`0` aktif eşleşme** | Yalnızca `tokens.ts:8,122,138`, `drawBlock.ts:735` yorum ve `StylePreviewScene.tsx:285` etiket metni |
| `backdrop-filter` | `src/` tamamı | `0` aktif | **`0` aktif eşleşme** | Yalnızca `src/design/__tests__/tokens.test.ts:188` assert'i |
| `#ffffff` / `145deg` / `110deg` / `role="button"` / `arena-showcase-hit` | `src/styles.css` & `src/ui/` | CSS + TSX sızıntıları var | **`0` kalıntı** (`styles.css` & TSX UI) | `145deg`, `110deg`, `role="button"`, `arena-showcase-hit` `0`; `styles.css` `#ffffff` `0` *(yalnız `GameIcons.tsx` SVG parlama/varsayılan beyaz ikon propu)* |
| Düz `ease` geçişleri | `src/styles.css` | `4+` kural | **`0` düz `ease`** | Tüm UI geçişleri `cubic-bezier` tokenlarına bağlı (`.progress-fill:3054`, `.tab-btn:1031`) |
| Mikro-amblem eşiği & `gold` skin | `drawBlock.ts`, `themes.ts` | `bs >= 15` / `bs >= 24`; tek ton `gold` | **`bs >= 10` & 7 mücevher tonu** | `drawBlock.ts:510-519` (`bs >= 10` tüm skinler); `themes.ts:625-642` (`BLOCK_PALETTE_TOKENS`) |
| `.drag-overlay` GPU konumu | `PlayArena.tsx` | `left/top` inline | **`translate3d` GPU** | `PlayArena.tsx:1585-1589` (`left: 0, top: 0, transform: translate3d(...)`) |
| `pnpm.cmd test` (`vitest run`) | 5 test dosyası | `29/29` geçti | **`29/29` geçti** | `tokens.test.ts` (7), `monetization.test.ts` (4), `leaderboardStore.test.ts` (3), `matchmaker.test.ts` (2), `engine.test.ts` (13) |
| `pnpm.cmd run build` (`tsc -b && vite build`) | Tüm proje | `0` hata | **`0` hata / `0` uyarı** | `index-ukY6mXah.js` `315.42 kB`, `react-vendor` `223.22 kB`, `capacitor-vendor` `12.33 kB`, CSS `89.16 kB` (`1.24s`) |

---

## 3. Canlı Mobil (`390×844`) Tarayıcı QA Ölçüm Özeti (Tur 2)

- **Ana Menü:** `0` konsol/sayfa hatası, `0` yatay taşma. `.player-chip` (`139×44px`), `.trophy-pill` (`97.8×44px`), `.arena-league-trigger` (`167.7×44px`), `.arena-swap-pill` (`85×44px`), `.arena-showcase-window` (`341.6×112px`). İç içe/üst üste buton **`0`**. Alt bar ilk sekme `"Ana Menü"` tek satırda taşmasız.
- **1v1 VS Lobi:** `0` taşma. `"1v1"` ve `"VS Arenası"` arası net **`6.0px`** boşluk. 4 `.vs-tier-card` kartının tamamı eşit **`168.6 × 126px`**.
- **Sıralama (`VS Ligi`):** `"MMR • Aralık 2026"` kesilmeden tam görünüyor; `Lig Yolu` (`148.4×44px`) ve `Lobi` (`154×44px`).
- **Klasik Mod:** `366.4×366.4px` tahta, tepsi `translate3d` sürükle-bırak doğrulandı (**`SKOR 0 → 40`**), `0` hata.
- **Stil Önizleme (`?preview=style`):** 2 sütun `.kc-theme-grid`, 8 tam Türkçe tema adı (`Kraliyet Arenası`, `Ahşap Atölye`, `Şeker Kalesi`, `Zümrüt Saray`, `Derin Mercan`, `Buzul Zirvesi`, `Gökyüzü Tapınağı`, `Altın İmparatorluk`), **`0` ellipsis kırpılması**.

---

## 4. Tur 1 → Tur 2 Ekran Puan Tablosu (1–10 Ölçeği — Nihai Onay)

| # | Ekran / Modül | Tur 1 | Tur 2 Final | Durum | Tur 2 Doğrulama Özeti |
| :-: | :--- | :-: | :-: | :--- | :--- |
| 1 | **Ana Menü** (`HomeScreen.tsx` + Top Bar + `App.tsx`) | 7 / 10 | **9 / 10** | **GEÇTİ** | Tüm üst bar & vitrin dokunma hedefleri `>=44px` (`139×44`, `97.8×44`, `167.7×44`, `85×44`), `0` iç içe/üst üste buton, `.room-waiting-bar` ayrıştırıldı, `"Ana Menü"` tek satır, `0` yatay taşma. |
| 2 | **Klasik Mod** (`PlayArena.tsx` + `BoardCanvas` + `drawBlock` + `vfx`) | 8 / 10 | **9 / 10** | **GEÇTİ** | `366.4×366.4` tahta, `.drag-overlay` `translate3d` GPU sürükle-bırak (`SKOR 0 → 40`), `bs >= 10` mikro-amblem eşiği (tepsi/rezerv dahil), sıralı dalga VFX + WebAudio, `0` hata. |
| 3 | **1v1 VS Oyun Sahnesi** (`PlayArena.tsx` VS HUD) | 8 / 10 | **9 / 10** | **GEÇTİ** | Kompakt tek-satır `vs-top-row`, canlı rakip `mini-board`, `.progress-fill` spring `--kc-anim-score-tick-easing` eğrisine geçirildi, `0` taşma. |
| 4 | **Pause / Ayarlar & Game Over Modalları** (`PlayArena.tsx`) | 9 / 10 | **9 / 10** | **GEÇTİ** | Sıfır `backdrop-filter`, `44–52px` dokunma hedefleri, mat slate-stone yüzey, `tabular-nums`, `0` hata. |
| 5 | **1v1 VS Lobi** (`VsLobbyScreen.tsx` + `RoomWaitingModal.tsx`) | 6 / 10 | **9 / 10** | **GEÇTİ** | `"1v1"` / `"VS Arenası"` arası net `6.0px` boşluk, 4 `.vs-tier-card` eşit **`168.6×126px`**, üst bar + `.mini-link-btn` + `.vs-room-code-display` `>=44px`, `0` taşma. |
| 6 | **Mağaza** (`ShopScreen.tsx` + `themes.ts`) | 7 / 10 | **8 / 10** | **GEÇTİ** | Paylaşılan üst bar `44px`, `themes.ts` neon hexleri `0`, `gold` skini 7 mücevher rengine ayrıştırıldı, yalnızca boyama `.jpg` tema vitrini. *(Paketler `BundlePackArtwork` vektör detayı minör not olarak kaldı.)* |
| 7 | **Sıralama** (`LeaderboardScreen.tsx`) | 7 / 10 | **9 / 10** | **GEÇTİ** | `"MMR • Aralık 2026"` kesintisiz tam görünüyor, `Lig Yolu` (`148.4×44`) & `Lobi` (`154×44`), `.champ-showcase-card` `135deg` hizalı, 3 sekme (`Haftalık`, `Global`, `VS Ligi`) kusursuz. |
| 8 | **Stil Önizleme** (`StylePreviewScene.tsx` + `stylePreview.css`) | 7 / 10 | **9 / 10** | **GEÇTİ** | 2 sütun `.kc-theme-grid` içinde 8 tam Türkçe tema adı, `0` ellipsis kırpılması, %100 `--kc-*` token kanıtı. |
| 9 | **Profil & Lig Yolu Modalları** (`ProfileModal.tsx` + `RankRoadmapModal.tsx`) | 7 / 10 | **9 / 10** | **GEÇTİ** | `.player-id-chip` `min-height: 44px`, `RankRoadmapModal.tsx:94` ve modal metinleri `var(--kc-ink-on-dark, #f8fafc)` tokenına geçirildi. |

---

## 5. Kalan Minör Bilgi Notları (`<8/10` Bloker Yok)

1. **`package.json:23` (`"lucide-react": "^0.511.0"`):** `src/` içinde **0** importu kalmıştır ve Vite üretim paketine girmemektedir; sonraki temizlikte `pnpm remove lucide-react` ile `package.json` sadeleştirilebilir.
2. **`ShopScreen` Paketler (`GameIcons.tsx` `BundlePackArtwork`):** Temalar sekmesindeki `.jpg` kartların yanında sandık/kese vektörleri hafifçe daha yalın kalmaktadır; puan `8/10` olduğundan yayın engeli değildir.

**Nihai Denetim Kararı:** Tüm 9 ekran/modül **`8–9 / 10`** puan ile geçmiştir. KuboClash üretim & yayın adayı kalite kapısı **ONAYLANDI**.

---

## 6. Tur 3 — Artışlı Kalite & Regresyon Denetimi (2026-12-03)

- **Denetlenen 16 Dosya:** `src/ui/RewardRevealModal.tsx`, `src/ui/KuboPassModal.tsx`, `src/ui/App.tsx`, `src/styles.css`, `src/systems/storeBundles.ts`, `server/index.ts`, `src/ui/ProfileModal.tsx`, `src/ui/ShopScreen.tsx`, `src/ui/VsLobbyScreen.tsx`, `src/ui/RankRoadmapModal.tsx`, `src/ui/RoomWaitingModal.tsx`, `src/ui/HomeScreen.tsx`, `src/ui/ClubModal.tsx`, `src/ui/DailyHubModal.tsx`, `src/ui/LeaderboardScreen.tsx`, `src/ui/PlayArena.tsx`.
- **Statik Denetim Sonuçları:**
  1. `#000000` / `rgba(0,0,0`: **PASS** (`0` eşleşme).
  2. `backdrop-filter` / yasaklı neon (`#a855f7`, `#e879f9`, `#f472b6`): **PASS** (`0` eşleşme).
  3. `lucide-react` importları: **PASS** (`0` eşleşme).
  4. `Fredoka` ağırlık disiplini (`500`/`600`/`700`, `800`/`900` yok): **PASS** (`styles.css` ve TSX içinde `Fredoka` + `800/900` çakışması `0`; `.combo-mult-tag`, `.level-moves-chip`, `.price-strike` `styles.css:5703-5708` üzerinde açıkça `Nunito` 800 kullanır).
  5. `prefers-reduced-motion: reduce`: **PASS** (`styles.css:5760-5792` içinde `.tab-stage`, `.trophy-pill.is-bumping`, `.toast-banner`, `.reward-reveal-rays`, `.reward-reveal-ring`, `.reward-spark`, `.reward-reveal-hero-icon`, `.reward-reveal-chip`, `.adventure-map-panel`, `.adventure-win-star-item`, `.modal-backdrop`, `.modal-card` kapsanmıştır).
  6. Dokunma hedefleri `>=44px` & `tabular-nums`: **PASS** (`.btn-game:277`, `.vault-close-btn:828`, `.pass-pedestal:1061`, `.weekly-ribbon:698`, `.mini-link-btn:3218`, `.shop-filter-pill:2300`, `.vs-emote-btn:4831`, `.room-minimize-btn:3401`, `.room-close-mini:3168`, `.tab-btn:2245` tamamı `>=44px`; dinamik sayaçlar `tabular-nums` ile sarılı).
- **Test & Build Doğrulaması:** `pnpm.cmd test` (**12 test dosyası / 40 test geçti**), `pnpm.cmd run build` (`tsc -b && vite build` — **0 hata**, `index` `418.49 kB`, `react-vendor` `223.22 kB`, `capacitor-vendor` `12.33 kB`, CSS `123.17 kB`).
