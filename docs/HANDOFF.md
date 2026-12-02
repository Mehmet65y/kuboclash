# KuboClash — Teknik Devir & Tespit Notları (HANDOFF)

> **Güncelleyen:** Ajan 2 (Tasarım Sistemi Mimarı)  
> **Amaç:** Ajan 1 tarafından tespit edilen teknik borçların hangilerinin Ajan 2 (GATE 2) kapsamında çözüldüğünü ve hangilerinin Ajan 3 / Ajan 4 / Ajan 5 kapsamına devredildiğini kanıtlarıyla belgelemek.

---

## A. Ajan 2 (GATE 2) Tarafından Tamamlanan Sözleşmeler
1. **Tek Doğru Kaynak & CSS `--kc-*` Köprüsü:** `src/design/tokens.ts` tüm renk, tahta ızgarası (`BOARD_GRID_TOKENS`), 3D yükselme gölgeleri (`ELEVATION_SHADOW_TOKENS`), `Fredoka` + `Nunito` ölçeği (`TYPOGRAPHY_TOKENS`), ikon politikası (`ICON_TOKENS`), `4/8px` spacing & `>=44/48px` dokunma alanı (`SPACING_TOKENS`), farklılaşmış köşe yarıçapları (`RADIUS_TOKENS`), `80–400ms` olay bazlı animasyonlar (`ANIMATION_TOKENS`) ve Tema 3B kataloğu (`CURATED_THEME_IDS`, `THEME_MIGRATION_MAP`) ile güncellendi.
2. **Runtime Enjeksiyon:** `applyDesignTokensToRoot()` `src/main.tsx` içinde başlangıca bağlandı; `src/styles.css` `:root` değişkenleri `--kc-*` köprüsüyle hizalandı ve `index.html` Google Fonts `Fredoka` + `Nunito` ikilisine geçirildi.
3. **Fever Gold/Amber Token Kilidi:** `getStreakTierVisual` ve `FEVER_PHASE_TOKENS` içindeki mor-pembe neon değerler Kraliyet Altını / Sıcak Amber / Safir skalasına çekildi.
4. **Stil Önizleme Sahnesi:** `?preview=style` (`#style-preview`) rotasında %100 `--kc-*` token'larıyla çalışan `src/ui/StylePreviewScene.tsx` + `src/design/stylePreview.css` kuruldu.

---

## B. Ajan 3 / Ajan 4 / Ajan 5'e Devredilen Alan Dışı Teknik Borçlar

### 1. Tema 3B Katalog Uygulaması (`src/systems/themes.ts` & `ShopScreen.tsx`)
- **Tamamlanan (`src/systems/themes.ts`, Ajan 3):** `getCuratedThemes()`, `getReservePaintedThemes()`, `getShowcaseThemes()`, `isCuratedThemeId()`, `isRetiredThemeId()` ve `resolveCuratedThemeId` köprüleri eklendi; `normalizeThemeId()` eski kayıtlardaki 7 emekli `.svg` tema ID'sini otomatik olarak imza `.jpg` karşılıklarına yönlendiriyor.
- **Kalan (`src/ui/ShopScreen.tsx` — Ajan 4/5):** Mağaza vitrininde `GAME_THEMES` yerine `getCuratedThemes()` / `getShowcaseThemes()` kullanılacak.

### 2. Glassmorphism, Saf Siyah & Saf Beyaz Kalıntıları (Normal Oyun Ekranları)
- **`src/styles.css:3095`:** `.modal-backdrop` üzerindeki `backdrop-filter: blur(5px)` kaldırılıp `var(--kc-scrim-backdrop)` ile değiştirilecek.
- **Tamamlanan (`src/systems/themes.ts:563–588`, Ajan 3):** `classic` ve `pixel` blok skinlerindeki `rgba(0, 0, 0, ...)` gölgeler `SHADOW_TOKENS.blockCastShadow` ve `SHADOW_TOKENS.boardDropShadow` koyu lacivert tonlarına taşındı.
- **`src/ui/GameIcons.tsx:53, 81`:** `CrownArt` ve `LeagueShieldArt` içindeki `rgba(0,0,0,0.28)` / `rgba(0,0,0,0.18)` dolguları `var(--kc-shadow-outline)` / koyu lacivert tonuna çevrilecek.
- **`src/ui/LeaderboardScreen.tsx:395` & `src/ui/ShopScreen.tsx:748, 838`:** `rgba(0,0,0,...)` satır içi `drop-shadow` değerleri temizlenecek.

### 3. Dokunma Hedefi (Touch Target ≥ 44dp) İhlalleri
- **`src/styles.css:3309–3324`:** `.pin-btn` `min-height: 36px` → `var(--kc-touch-min)` (`44px`).
- **`src/styles.css:3133–3148`:** `.modal-inline-close` `38px × 38px` → `var(--kc-touch-min)` (`44px`).
- **`src/ui/App.tsx` (`room-close-mini`)** ve diğer mini kapsül butonlar `44px` hitbox standardına çıkarılacak.

### 4. Mor-Pembe Neon Faz Atmosferi CSS Kalıntıları (`src/styles.css`) — **Tamamlandı (Ajan 4)**
- **Tamamlanan (`src/styles.css`, `src/render/vfx.ts`, `src/render/audio.ts`, `src/ui/PlayArena.tsx`):** `.arena-phase-atmosphere.phase-2..5`, `novaFieldPulse` (`filter: brightness()`) ve `.combo-chip.combo-tier-3..5` mor-pembe neon kalıntıları tamamen kaldırılıp Kraliyet Altını / Sıcak Amber / Safir enerjiye geçirildi; `"Faz"` ifadeleri `"Seri" / "Alev"` yapıldı; `vfx.ts` zaman tabanlı (`dtMs`) sıralı dalga kırılma koreografisi ve `audio.ts` katmanlı ses senkronu tamamlandı.

### 5. İkon Stili Birleştirme (`GameIcons.tsx` ↔ `lucide-react`)
- **`src/ui/HomeScreen.tsx`, `src/ui/App.tsx`, `src/ui/PlayArena.tsx`:** Tüm stok `lucide-react` ikonları (`Home`, `ShoppingBag`, `Map`, `Award`, `Flame`, `Infinity`, `Sparkles`, `Timer`, `Pause`, `ArrowLeft`, `Volume2`, `VolumeX`, `Music`) `ICON_TOKENS` ölçülerine uygun `GameIcons.tsx` 3D vektör setiyle değiştirilecek.

---

## C. Ajan 3 & Ajan 4 Tarafından Tamamlanan / Aktarılan Notlar
- **Tamamlanan (`src/render/vfx.ts`, Ajan 4):** `clearAnims`, `particles`, `shockwaves`, `flares`, `lineSweeps` ve `popups` akışlarının tamamı `dtMs` gerçek zaman tabanına ve lineer olmayan easing eğrilerine (`easeOutCubic`, `easeOutBack`, `easeInCubic`) taşındı; `getAndDecayShake()` de `performance.now()` delta tabanlı sönümlemeye geçirildi.
- **`src/styles.css:3095` & `ShopScreen.tsx` & `GameIcons.tsx`:** Ajan 3 ve Ajan 4 yalnızca kendi kapsamlarındaki CSS/oynanış katmanlarına dokunmuş; menü/modal/mağaza vitrini (`getCuratedThemes()`), `.modal-backdrop` blur kaldırma, `>=44dp` buton hedefleri ve `lucide-react` → `GameIcons.tsx` birleşimi Ajan 5 kapsamına bırakılmıştır.
