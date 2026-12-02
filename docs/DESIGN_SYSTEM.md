# KuboClash — Tasarım Sistemi Anayasası (`DESIGN_SYSTEM.md`)

> **Sürüm:** 1.0 (GATE 1 Kilitli Kararlar Doğrultusunda)  
> **Sorumlu Uzman:** Ajan 2 — Tasarım Sistemi Mimarı  
> **Tek Doğru Kaynak:** [`src/design/tokens.ts`](../src/design/tokens.ts) → `--kc-*` CSS Custom Property Köprüsü ([`src/main.tsx`](../src/main.tsx))  
> **Stil Önizleme Sahnesi:** [`src/ui/StylePreviewScene.tsx`](../src/ui/StylePreviewScene.tsx) (`?preview=style` veya `#style-preview`)

---

## 0. ÖNCE DÜŞÜN, SONRA YAP

### (a) Hedef
GATE 1'de onaylanan **Mat Stylized 3D ("Toy-Crafted Seramik & Taş")** görsel yönünü; hem HTML5 Canvas 2D oyun motorunun hem React/CSS arayüzünün besleneceği tek merkezli bir token sistemine (`src/design/tokens.ts` + `--kc-*` CSS custom property köprüsü) dönüştürmek, `Fredoka` + `Nunito` ikili tipografi geçişini tamamlamak, **8 imza boyama `.jpg` tema** vitrini (3B kararı) ile **7 emekli `.svg` tema** eşleme kuralını kilitlemek ve tamamı token'lardan beslenen etkileşimli **Stil Önizleme Sahnesi**ni (`?preview=style`) sunmaktır.

### (b) Kısıtlar
1. **Tek Doğru Kaynak (Rule 5):** Renk, gölge, spacing (`4/8px`), köşe yarıçapı, tipografi ölçeği, ikon standartları, süre (`80–400ms`), easing ve tema kürasyon kuralları yalnızca `src/design/tokens.ts` içinde tanımlanır.
2. **Sert Görsel Yasaklar:** Sıfır saf siyah (`#000000` / `rgba(0,0,0,...)`), sıfır `backdrop-filter: blur`, sıfır mor-pembe neon glow/filtre, kart zeminlerinde sıfır `#FFFFFF`, en fazla 2 font (`Fredoka` + `Nunito`).
3. **Ergonomi & Mobil:** `max-width: 440px` dikey portre (`9:16`), minimum dokunma alanı `44px` (`touchPreferred: 48px`), sayılarda `tabular-nums`, `prefers-reduced-motion` desteği.
4. **Geriye Dönük Uyumluluk:** `drawBlock.ts`, `BoardCanvas.tsx`, `vfx.ts` ve `PlayArena.tsx` içindeki mevcut token sembolleri (`BLOCK_PALETTE_TOKENS`, `SHADOW_TOKENS`, `SURFACE_TOKENS`, `SPACING_TOKENS`, `VFX_BUDGET_TOKENS`, `getStreakTierVisual`, `getPraiseForClear`, `getThemeVfxProfile`) kırılmadan korunur; normal oyun ekranları (`HomeScreen`, `PlayArena` vb.) bu aşamada değiştirilmez.

### (c) Değerlendirilen Alternatif Çözümler
1. **Alternatif 1 — Ayrı Statik CSS Dosyası + Manuel Senkron:** `tokens.ts` yanında sabit hex/px değerleri içeren ayrı bir `tokens.css` tutmak. *Reddedildi:* Zamanla `tokens.ts` ile CSS arasında değer kayması (`drift`) yaratır (`docs/HANDOFF.md` #1).
2. **Alternatif 2 — `tokens.ts` Tek Kaynak + `applyDesignTokensToRoot()` Runtime Köprüsü + `:root` Fallback Sync *(Seçilen)*:** Tüm token'ları `src/design/tokens.ts` içinde tutup `toCssTokenEntries()` ile deterministik `--kc-*` CSS custom property listesi üretmek ve `src/main.tsx` başlangıcında `:root` üzerine enjekte etmek; `src/styles.css` `:root` değişkenlerini `var(--kc-..., fallback)` köprüsüne bağlamak.

### (d) Seçilen Çözüm ve Nedeni
**Alternatif 2** seçilmiştir çünkü Canvas 2D ile React/CSS UI katmanlarını aynı bellekteki tek veri sözlüğüne kilitler, Vitest birim testleriyle (`tokens.test.ts`) saf siyah/neon/süre/font ihlallerini otomatik yakalamayı mümkün kılar ve mevcut oyun CSS'ini kırmadan sonraki ajanların sıfır hard-coded değerle ekranları yenilemesini sağlar.

### (e) Olası Riskler
1. `Plus Jakarta Sans` → `Nunito` geçişinde satır içi metin genişliği hafifçe değişebilir → `tabular-nums` ve ölçekli satır yükseklikleriyle dengelenir.
2. Emekli 7 `.svg` tema mevcut oyuncu kayıtlarında (`activeTheme`) seçili olabilir → Ajan 3/5 için `THEME_MIGRATION_MAP` ve `resolveCuratedThemeId()` köprü fonksiyonu sağlanmıştır.
3. Normal oyun ekranlarına `?preview=style` sızıntısı riski → `App.tsx` yalnızca URL parametresi `preview=style` veya hash `#style-preview` olduğunda izole `StylePreviewScene` döndürür.

---

## 1. Kilitli Görsel Kurallar & Işık Anayasası (GATE 1)

| Kural | Kilitli Değer | CSS / TS Referansı |
| :--- | :--- | :--- |
| **Ana Stil** | Mat Stylized 3D ("Toy-Crafted Seramik & Taş") | `SURFACE_TOKENS`, `BLOCK_PALETTE_TOKENS` |
| **Tek Işık Yönü** | Sol-üst `135°` (`vectorX: -0.707`, `vectorY: -0.707`) | `LIGHT_SOURCE` |
| **Gölge Politikası** | Koyu lacivert / safir (`#09102a` bazlı) veya palet `bottomShadow`; `#000000` ve `rgba(0,0,0,...)` YASAK | `SHADOW_TOKENS`, `ELEVATION_SHADOW_TOKENS` |
| **Overlay / Modal** | `backdrop-filter: blur` YASAK; sade koyu safir scrim `rgba(8, 14, 36, 0.78)` | `--kc-scrim-backdrop` |
| **Fever Fazları** | Mor-pembe neon YASAK; **Kraliyet Altını / Sıcak Amber / Safir** | `FEVER_PHASE_TOKENS`, `getStreakTierVisual` |
| **İkonografi** | Stok `lucide-react` yasaklanacak; tüm ikonlar `GameIcons.tsx` 3D vektör setine taşınacak | `ICON_TOKENS` (`sizes: 16/20/24/32/46`, `outer: 1.8px`) |
| **Aktif Mantık Skill'leri** | `kuboclash-block-puzzle` + `game-feel` + `game-ui-design` + `3d-ui` | `ANIMATION_TOKENS`, `VFX_BUDGET_TOKENS` |

---

## 2. Blok Paleti Tokenları (`BLOCK_PALETTE_TOKENS` — 7 × 4 Ton)

Her blok rengi sol-üst `135°` 4 yüzeyli seramik eğim (bevel) ve renk körlüğü destekli mikro-amblem içerir:

| ID | Ad | `surface` | `topHighlight` | `bottomShadow` | `clearGlow` | Mikro-Amblem |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `sky` | Gök Safir | `#38bdf8` | `#bae6fd` | `#0369a1` | `#7dd3fc` | `dot` |
| `rose` | Mercan Gül | `#fb7185` | `#fecdd3` | `#be123c` | `#fda4af` | `diamond` |
| `amber` | Kraliyet Altını | `#fbbf24` | `#fef08a` | `#b45309` | `#fde047` | `bar` |
| `emerald` | Zümrüt Yeşili | `#34d399` | `#a7f3d0` | `#047857` | `#6ee7b7` | `ring` |
| `violet` | Ametist Taşı | `#a78bfa` | `#ddd6fe` | `#6d28d9` | `#c4b5fd` | `cross` |
| `orange` | Kehribar Turuncu | `#fb923c` | `#fed7aa` | `#c2410c` | `#fdba74` | `chevron` |
| `teal` | Turkuaz Seramik | `#2dd4bf` | `#99f6e4` | `#0f766e` | `#5eead4` | `twin` |

---

## 3. Tahta Izgarası & Yüzey Tokenları

### `BOARD_GRID_TOKENS`
- **Dış Bezel:** `--kc-board-bezel-top` (`#273c75`) → `--kc-board-bezel-bottom` (`#182752`), kenarlık `--kc-board-bezel-border` (`#60a5fa`), üst parıltı `--kc-board-bezel-highlight`
- **Oyuk Tabla & Boş Hücre:** `--kc-board-recess` (`#111c40`), `--kc-cell-empty` (`#1b2a59`), `--kc-cell-empty-inner` (`#132047`), iç gölge `--kc-cell-inner-shadow` (`rgba(9, 16, 42, 0.48)`)
- **4×4 Kadran Ayracı:** `--kc-quadrant-divider` (`rgba(147, 197, 253, 0.08)`)
- **Sürükleme & Temizleme Geri Bildirimi:** Geçerli hayalet (`rgba(125, 211, 252, 0.45)`), Geçersiz mercan (`rgba(244, 63, 94, 0.28)` + `#fb7185`), Ön-temizleme altın vurgu (`rgba(253, 224, 71, 0.36)` + `#fde047`)

### `SURFACE_TOKENS` & `ELEVATION_SHADOW_TOKENS`
- **Mat Slate-Stone Kart:** `--kc-surface-slate-top` (`#dce6f7`) → `--kc-surface-slate-bottom` (`#c7d6ee`), iç yuva `--kc-surface-slate-inset` (`#bfd0ec`), kenar `--kc-surface-slate-border` (`#93add8`), dudak `--kc-surface-slate-lip` (`#6c89bd`)
- **Kraliyet Mavisi Sahne:** `--kc-royal-top` (`#1d4ed8`) → `--kc-royal-mid` (`#153494`) → `--kc-royal-bottom` (`#0e1e4d`) → `--kc-royal-deep` (`#091436`)
- **Aksiyon Butonları (3D `lip`):**
  - Altın: `#fde047` → `#f59e0b` (lip `#b45309`, `--kc-shadow-btn-gold`)
  - Kraliyet Mavisi: `#38bdf8` → `#2563eb` (lip `#1d4ed8`, `--kc-shadow-btn-royal`)
  - Zümrüt: `#4ade80` → `#16a34a` (lip `#15803d`, `--kc-shadow-btn-emerald`)
  - Mercan: `#fb923c` → `#e11d48` (lip `#9f1239`, `--kc-shadow-btn-coral`)

### `FEVER_PHASE_TOKENS` (Altın / Amber Enerji Skalası)
- **Seri 1 (Klasik Ritim):** `#38bdf8` / `#e0f2fe`
- **Seri 2 (Alev Modu):** `#fbbf24` / `#fef9c3`
- **Seri 3 (Süper Ateş):** `#f59e0b` / `#fde047`
- **Seri 4 (Yüksek Ateş):** `#fb923c` / `#fef08a`
- **Seri 5 (Altın Fırtına):** `#facc15` / `#fef9c3`

---

## 4. Tipografi Ölçeği (`Fredoka` + `Nunito`)

- **İzinli Aileler:** Yalnızca `Fredoka` (display/başlık/buton/skor) ve `Nunito` (gövde/açıklama/ikincil etiket).
- **Sayısal Kararlılık:** Tüm skor, kupa, MMR ve geri sayımlarda `font-variant-numeric: tabular-nums`.

| Token | Font Ailesi | Boyut (`px`) | Satır Yüksekliği | Ağırlık | CSS Değişkeni |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `hero` | `Fredoka` | `38` | `1.05` | `700` | `--kc-text-hero-size` |
| `2xl` | `Fredoka` | `30` | `1.12` | `700` | `--kc-text-2xl-size` |
| `xl` | `Fredoka` | `24` | `1.18` | `700` | `--kc-text-xl-size` |
| `lg` | `Fredoka` | `20` | `1.25` | `600` | `--kc-text-lg-size` |
| `md` | `Nunito` | `16` | `1.45` | `700` | `--kc-text-md-size` |
| `sm` | `Nunito` | `14` | `1.40` | `700` | `--kc-text-sm-size` |
| `xs` | `Nunito` | `12` | `1.35` | `700` | `--kc-text-xs-size` |

---

## 5. Spacing (`4/8px`), Ergonomi & Köşe Yarıçapları

- **Spacing Ölçeği:** `s4 (4px)`, `s8 (8px)`, `s12 (12px)`, `s16 (16px)`, `s20 (20px)`, `s24 (24px)`, `s32 (32px)`, `s40 (40px)` → `--kc-space-*`
- **Dokunma Hedefleri:** Minimum `--kc-touch-min` (`44px`), tercih edilen `--kc-touch-preferred` (`48px`), portre maksimum genişlik `--kc-viewport-max-width` (`440px`).
- **Köşe Yarıçapı Hiyerarşisi (`RADIUS_TOKENS`):**
  - `cell`: `7px` (`--kc-radius-cell`)
  - `chip`: `8px` (`--kc-radius-chip`)
  - `button`: `14px` (`--kc-radius-button`)
  - `card`: `18px` (`--kc-radius-card`)
  - `board`: `22px` (`--kc-radius-board`)
  - `panel`: `24px` (`--kc-radius-panel`)
  - `pill`: `999px` (`--kc-radius-pill`)

---

## 6. Olay Bazlı Animasyon Tablosu (`ANIMATION_TOKENS`, `80–400ms`)

| Olay Anahtarı | Süre (`ms`) | Easing Eğrisi | Tetikleyici | Hedef Katman | Hareket |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `buttonPress` | `85ms` | `cubic-bezier(0.2, 0.8, 0.3, 1)` | Pointer basma | 3D GameButton | `translateY(3px)` + lip sıkışması |
| `cellFlash` | `90ms` | `ease-out` | Temizlik başlangıcı | Hedef hücreler | Sıcak altın/beyaz flash |
| `placeSquash` | `180ms` | `cubic-bezier(0.22, 1.4, 0.36, 1)` | Parça bırakıldı | Yerleşen bloklar | Squash-and-stretch |
| `lineBreak` | `220ms` | `cubic-bezier(0.34, 1.56, 0.64, 1)` | Hücre kırılma dalgası | Temizlenen satır/sütun | Sıralı daralma + parçacık |
| `scoreTick` | `240ms` | `cubic-bezier(0.22, 1.25, 0.36, 1)` | Skor / Kupa artışı | Tabular sayaç | Dikey nabız |
| `modalEnter` | `260ms` | `cubic-bezier(0.2, 1.25, 0.35, 1)` | Diyalog açılışı | Mat Slate-Stone kart | `0.94 -> 1.0` spring girişi |
| `traySpawn` | `320ms` | `cubic-bezier(0.22, 1.38, 0.36, 1)` | Yeni 3'lü tepsi | Alt tepsi slotları | Staggered spring pop-in |
| `comboCallout` | `380ms` | `cubic-bezier(0.18, 1.48, 0.32, 1)` | Kombo / Övgü | HARİKA / EFSANE rozeti | Overshoot pop + süzülme |

---

## 7. Tema Kapsamı — 3B Odaklı İmza Seti & Emekli SVG Haritası

GATE 1 kararı doğrultusunda mağaza vitrini **8 yüksek kaliteli boyama `.jpg` tema** üzerine oturtulur:

1. **Birincil İmza Vitrin (`CURATED_THEME_IDS` — 8 `.jpg`):**
   - `classic-arena` (`classic-arena.jpg`)
   - `crafted-wood` (`crafted-wood.jpg`)
   - `candy-kingdom` (`candy-kingdom.jpg`)
   - `emerald-palace` (`emerald-palace.jpg`)
   - `ocean-reef` (`ocean-reef.jpg`)
   - `glacier-peak` (`glacier-peak.jpg`)
   - `sky-citadel` (`sky-citadel.jpg`)
   - `golden-empire` (`golden-empire.jpg`)
2. **Sezonluk Rezerv (`RESERVE_PAINTED_THEME_IDS` — 3 `.jpg`):**
   - `volcanic-core`, `desert-mirage`, `cyber-tokyo`
3. **Emekliye Ayrılan / Gizlenecek `.svg` Temalar (`THEME_MIGRATION_MAP` — 7 `.svg`):**
   - `sakura-shrine` → `candy-kingdom`
   - `bamboo-zen` → `emerald-palace`
   - `pirate-cove` → `ocean-reef`
   - `pharaoh-tomb` → `golden-empire`
   - `viking-fjord` → `glacier-peak`
   - `moonlit-witch` → `sky-citadel`
   - `galactic-core` → `sky-citadel`

> **Ajan 3/5 Uygulama Kuralı:** `ShopScreen` ve profil tema yükleme katmanı yeni vitrinde yalnızca `CURATED_THEME_IDS` (ve sezonluk rezervi) gösterecek, eski kayıtlarda 7 SVG temadan biri aktifse `resolveCuratedThemeId(id)` üzerinden kayıpsız şekilde karşılık gelen imza `.jpg` temaya geçirilecektir.

---

## 8. CSS `--kc-*` Kullanım Sözleşmesi

Sonraki ajanlar (`Ajan 3`, `Ajan 4`, `Ajan 5`) yeni yazdıkları veya yeniledikleri tüm CSS/TSX bileşenlerinde:
1. Sabit hex renk, `rgba(0,0,0,...)`, sabit `ms` süresi veya keyfi `border-radius` yazmayacaktır.
2. Tüm değerleri `var(--kc-...)` custom property'lerinden (veya Canvas 2D'de doğrudan `src/design/tokens.ts` sabitlerinden) okuyacaktır.
3. Görsel doğrulama için `?preview=style` adresindeki **Stil Önizleme Sahnesi**ni referans alacaktır.
