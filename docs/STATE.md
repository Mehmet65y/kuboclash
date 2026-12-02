# KuboClash — Proje Durumu (STATE)

> **Son Güncelleme:** 2026-12-02  
> **Aktif Aşama:** **TAMAMLANDI — Aşama 7 Final Kalite Denetimi (Tur 2) ONAYLANDI (Tüm Ekranlar `>= 8/10`)**  
> **Aktif Ajan:** Ajan 7: Kalite Denetçisi (AI Hissi Dedektifi)

---

## 1. Onaylanan GATE 1 Kararları (Kilitli)
1. **Referanslar:** Mevcut `.jpg` tema sahneleri + `docs/ART_BIBLE.md` Block Blast / Royal Match standardı (`/references` eklenmeden devam).
2. **Ana Blok Yüzeyi (`2 -> A`):** **Mat Stylized 3D ("Toy-Crafted Seramik & Taş")**.
3. **Tema Kapsamı (`3 -> 3B`):** **Odaklı İmza Seti** — 8 imza boyama `.jpg` tema ana vitrin (`CURATED_THEME_IDS`), 7 ilkel `.svg` tema emekli/gizli (`THEME_MIGRATION_MAP`).
4. **Tipografi:** Maks. 2 font -> **Fredoka** + **Nunito** (`Plus Jakarta Sans` kaldırıldı).
5. **İkonografi:** Stok `lucide-react` ikonları `GameIcons.tsx` 3D vektör setiyle değiştirildi (`ICON_TOKENS`).
6. **Fever Fazları:** Mor-pembe neon yasak; **Kraliyet Altını / Sıcak Amber / Safir** (`FEVER_PHASE_TOKENS`).
7. **`[MANTIK_SKILL_ADI]`:** `kuboclash-block-puzzle` + `game-feel` + `game-ui-design` + `3d-ui`.

## 2. Tamamlanan Ajan 2 Çıktıları
- [x] `src/design/tokens.ts` — Tek Doğru Kaynak (`BLOCK_PALETTE_TOKENS`, `BOARD_GRID_TOKENS`, `SURFACE_TOKENS`, `SHADOW_TOKENS`, `ELEVATION_SHADOW_TOKENS`, `TYPOGRAPHY_TOKENS`, `ICON_TOKENS`, `SPACING_TOKENS`, `RADIUS_TOKENS`, `ANIMATION_TOKENS`, `FEVER_PHASE_TOKENS`, `CURATED_THEME_IDS`, `THEME_MIGRATION_MAP`, `toCssTokenEntries()`, `applyDesignTokensToRoot()`).
- [x] `src/main.tsx` + `src/styles.css` (`:root`) — `--kc-*` CSS custom property enjeksiyonu ve köprüsü.
- [x] `index.html` — Google Fonts `Fredoka` + `Nunito` geçişi.
- [x] `src/ui/StylePreviewScene.tsx` + `src/design/stylePreview.css` + `src/ui/App.tsx` (`?preview=style` / `#style-preview`) — %100 token'lı, `440px` portre mobil Stil Önizleme Sahnesi (Tur 2'de 2 sütun `.kc-theme-grid` + 8 tam Türkçe tema adına güncellendi).
- [x] `docs/DESIGN_SYSTEM.md`, `docs/ART_BIBLE.md`, `docs/HANDOFF.md` güncellendi.
- [x] `src/design/__tests__/tokens.test.ts` — Otomatik kalite denetimleri (`7/7` test geçiyor).

## 3. Tamamlanan Ajan 3 Çıktıları
- [x] `src/systems/themes.ts` — `classic`/`pixel` ve tüm temalar `SHADOW_TOKENS` lacivert gölgelerine taşındı; `sky-citadel`, `candy-kingdom`, `pixel`, `galaxy`, `candy`, `cyber` ve emekli kayıtlarındaki neon `#a855f7/#e879f9/#f472b6` kalıntıları sıfırlandı; `gold` skini `BLOCK_PALETTE_TOKENS` 7 mücevher rengine ayrıştırıldı; `CURATED_THEME_IDS` & `THEME_MIGRATION_MAP` köprüleri kuruldu.
- [x] `src/render/drawBlock.ts` — 4 katmanlı **Mat Stylized 3D ("Toy-Crafted Seramik & Taş")** yüzey, `135°` tek ışık, offscreen seramik mikro-doku, hücre içi kırpılmış gölge, `1.35px` koyu lacivert kontur, **`bs >= 10`** renk körlüğü mikro-amblemleri (tüm skinler ve tepsi/rezerv boyutları dahil) ve `ice` / `bomb` / `prism` özel blokları.
- [x] `src/render/BoardCanvas.tsx` — `BOARD_GRID_TOKENS` & `RADIUS_TOKENS` ile oyulmuş 8×8 yuva hissi, `180ms` hacim koruyan squash & stretch, hayalet/ön-temizleme/geçersiz yerleştirme geri bildirimleri.
- [x] `src/render/PieceMini.tsx` & `src/styles.css` — `fitPieceCellSize` taşma koruması, `.tray-piece-enter` stagger spring ve `>=48px` konfor alanı.

## 4. Tamamlanan Ajan 4 Çıktıları
- [x] `src/design/tokens.ts`, `src/ui/StylePreviewScene.tsx`, `src/ui/PlayArena.tsx`, `docs/DESIGN_SYSTEM.md` — Tüm `"Faz"` terimleri Türkçe **`Seri` / `Alev`** (`SERİ 1..5`, `ALEV 2..5`) ifadelerine geçirildi; `VFX_BUDGET_TOKENS.waveStepDelayMs: 19` eklendi.
- [x] `src/render/vfx.ts` — `performance.now()` / `dtMs` tabanlı sıralı temizleme dalgası (`90ms` `cellFlash` → `19ms` adım → `220ms` `lineBreak` daralma + parçacık), `380ms` overshoot övgü rozeti ve `triggerGameOverVfx`.
- [x] `src/render/audio.ts` — `playClear`, `playLineWave`, pentatonik kombo ölçeği, `playStreakStep`, `playLose` / `playGameOver` ve `DynamicsCompressorNode`.
- [x] `src/ui/PlayArena.tsx` & `src/styles.css` — `displayScore` rAF `easeOutCubic` sayımı, Fever Faz 2–5 Kraliyet Altını / Sıcak Amber / Safir enerjisi (sıfır mor-pembe neon, sıfır sürekli `filter` animasyonu).

## 5. Tamamlanan Ajan 5A & 5B Çıktıları
- [x] `src/ui/GameIcons.tsx` — `src/` genelinde `lucide-react` importları **0** kalıntıya indirildi; tüm ekranlar kalın `#0c183e` konturlu + `135°` specular vurgulu özel 3D vektör ikon ailesini kullanıyor.
- [x] `src/ui/components/StudioUI.tsx` & `src/styles.css` — Sıfır `backdrop-filter: blur`, koyu safir `--kc-scrim-backdrop`, `>=44px` dokunma hedefleri (`.player-chip`, `.trophy-pill`, `.arena-league-trigger`, `.arena-swap-pill`, `.mini-link-btn`, `.player-id-chip`, `.tab-btn`, `.nav-item`, `.circle-btn`, `.pin-btn`, `.modal-inline-close`, `.room-close-mini`, `.room-minimize-btn`), `0` düz `ease` geçişi, `0` `145deg`/`110deg` sapması, `0` CSS `#ffffff`.
- [x] `src/ui/HomeScreen.tsx` & `src/ui/App.tsx` — Kardeş `.arena-league-trigger` & `.arena-swap-trigger` üst satırı (`arena-showcase-hit` kaldırıldı), `.room-waiting-bar` ayrıştırılmış flex butonları (`role="button"` kaldırıldı), tek satır `"Ana Menü"` alt barı, `KLASİK OYNA` Hero CTA.
- [x] `src/ui/VsLobbyScreen.tsx` & `src/ui/RoomWaitingModal.tsx` — `"1v1"` / `"VS Arenası"` arası net `6.0px` boşluk, 4 eşit **`168.6 × 126px`** `.vs-tier-card`, `>=44px` `.vs-room-code-display` ve `.mini-link-btn`.
- [x] `src/ui/LeaderboardScreen.tsx`, `src/ui/ShopScreen.tsx`, `src/ui/PlayArena.tsx`, `src/ui/ProfileModal.tsx`, `src/ui/RankRoadmapModal.tsx` — `VS Ligi` `"MMR • Aralık 2026"` kesintisiz başlık + `Lig Yolu` (`148.4×44`) / `Lobi` (`154×44`), `.champ-showcase-card` `135deg`, Mağaza 11 boyama `.jpg` vitrini (`0` `.svg`), `var(--kc-ink-on-dark)` token uyumu.

## 6. Tamamlanan Ajan 6 Çıktıları (Teknik Sanat & Performans)
- [x] `src/render/BoardCanvas.tsx` — `boardBaseCanvas` offscreen statik tahta cache (`~192+` şekil / `64` `clip()` → `1` `drawImage()`), akıllı idle-sleep `rAF` + pasif 30 FPS throttle, sıfır-allocation 8-bit `clearRowMask`/`clearColMask` bitmask.
- [x] `src/render/drawBlock.ts` — `MAX_TILE_SPRITES = 256` O(1) LRU sprite cache + `width=0; height=0` bitmap temizliği + hızlı blit yolu.
- [x] `src/render/vfx.ts` — Sıfır `shadowBlur` 3-katmanlı prizma halo + in-place `compactInPlace()` havuzu.
- [x] `src/ui/PlayArena.tsx` & `src/styles.css` — `.drag-overlay.lifted` (`left: 0; top: 0; transform: translate3d(...)`) tam GPU compositor sürükleme, `.btn-shine-sweep::after` / `.room-radar-dot::after` compositor animasyonları, `.ambient-layer` `contain: strict`.
- [x] `vite.config.ts` & `docs/PERFORMANCE.md` — `react-vendor` (`223.22 kB`), `capacitor-vendor` (`12.33 kB`), `index` (`315.42 kB`), `0` chunk uyarısı.

## 7. Tamamlanan Ajan 7 Çıktıları — Tur 2 Final Doğrulama (KAPATILDI)
- [x] **Statik Taramalar (`src/`):** `lucide-react` (`0`), `#a855f7/#e879f9/#f472b6` (`0` aktif), `rgba(0,0,0` / `#000000` (`0` aktif), `backdrop-filter` (`0` aktif), `#ffffff`/`145deg`/`110deg`/`role="button"`/`arena-showcase-hit` (`0` CSS/UI kalıntısı), düz `ease` (`0`).
- [x] **Test & Build:** `pnpm.cmd test` (`vitest run` — **5 dosya / 29 test geçti**); `pnpm.cmd run build` (`tsc -b && vite build` — **0 hata, 0 uyarı**).
- [x] **Canlı Mobil (`390×844`) QA Doğrulaması:**
  - `Ana Menü`: **9 / 10** (`0` hata/taşma, `44px` hedefler, `0` iç içe buton)
  - `Klasik Mod`: **9 / 10** (`366.4×366.4` tahta, `translate3d` `SKOR 0 → 40`, `bs >= 10` mikro-amblemler)
  - `1v1 VS Oyun Sahnesi`: **9 / 10**
  - `Pause / Ayarlar & Game Over`: **9 / 10**
  - `1v1 VS Lobi`: **9 / 10** (`6.0px` boşluk, 4 eşit `168.6×126px` kart)
  - `Mağaza`: **8 / 10**
  - `Sıralama`: **9 / 10** (`"MMR • Aralık 2026"` tam, `148.4×44` / `154×44`)
  - `Stil Önizleme (?preview=style)`: **9 / 10** (2 sütun, 8 tam Türkçe tema adı, `0` ellipsis)
  - `Profil & Lig Yolu Modalları`: **9 / 10**
- [x] **`docs/QA_REPORT.md` & `docs/STATE.md` Güncellendi — Proje Yayın Kalitesi Onaylandı.**
