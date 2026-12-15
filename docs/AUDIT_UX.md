# KuboClash — Faz 0 UI/UX, Erişilebilirlik, i18n ve Mimari Denetimi (`AUDIT_UX.md`)

> **Denetim Tarihi:** 2026-12-15 (`overhaul/v2` taban `6494835`)  
> **Kapsam:** `docs/ART_BIBLE.md`, `docs/DESIGN_SYSTEM.md`, `src/design/tokens.ts`, `src/ui/**`, `src/render/**`, `src/systems/i18n.ts`, `src/styles/**` ve `360×640` / `390×844` / `768×1024` canlı ekran gözlemleri.

---

## 0. Görsel Dil & Belge Sapmaları (3 Çelişen Stil)

Kod tabanında aynı anda **3 farklı yüzey dili** yaşamaktadır:
1. `tokens.ts:137-155`: Sıcak Krem (`#FFFDF5 → #F3EAD8`), gerçekte font `'Baloo 2' + 'Nunito'`.
2. `.vault-modal` / `.profile-sheet` & `SettingsModal.tsx:129-133`: Koyu Lacivert (`#0b1638 → #112250`), `SettingsModal` içinde ayrıca `backdropFilter: blur(8px)`, `rgba(0,0,0,0.85)`, `#ffffff` ve 13 adet `lucide-react` ikonu var (`ART_BIBLE.md` ihlali).
3. `ART_BIBLE.md` & `DESIGN_SYSTEM.md`: Hala eski `Fredoka + Nunito`, Mat Slate-Stone (`#dce6f7`), 3 sekmeli Sıralama (`LeaderboardScreen` gerçekte 4 sekmeli) ve `18` tema (`themes.ts` gerçekte `20` tema, `16` skin) tarif ediyor.

---

## 1. Bilgi Mimarisi & İlk Açılış (FTUE)

| ID | Bulgu | Öncelik | Kanıt |
|---|---|---|---|
| **UX-001** | **Ana Menü Bilişsel Yükü:** 3+ oyundan sonra Ana Menü'de aynı anda **21 tıklanabilir öğe/kart** (`top-bar` 4 + sol yan ray 3 + sağ yan ray 3 + vitrin kartı 4 + eylem alanı 3 + alt bar 4) ve **13 modal tetikleyicisi** yarışıyor. | **P1** | `HomeScreen.tsx`, `App.tsx:508-523,1399-1444` |
| **UX-002** | **Run 0 FTUE Sızıntısı & Erken Kapanma Hatası:** İlk açılışta (`totalRuns = 0`) hala **13** hedef görünüyor ve **Kumbara (paralı IAP)** `arena-piggy-pill` gizlenmemiş. Ayrıca `App.tsx:1697-1699` oyuncunun tek blok bile koymadan tahtadan çıkmasında `ftueCompleted = true` yazıyor; `.tutorial-floating-hand` hedef hücre yerine altta sabit (`left: 50%`) duruyor. | **P1** | `HomeScreen.tsx:117-119`, `App.tsx:1697-1699`, `PlayArena.tsx:912-942,2090-2126` |

---

## 2. Çoklu Ekran Boyutu, Dokunma Hedefleri & Güvenli Alanlar

| Ekran / Kontrol | Bulgu | Öncelik | Kanıt |
|---|---|---|---|
| **Pinch-to-Zoom Kilidi** | `index.html:7` `maximum-scale=1.0, user-scalable=no` içeriyor (WCAG 1.4.4 ihlali). | **P0** | `index.html:7` |
| **`360×640` Küçük Ekran** | `"Kraliyet Arenası"` -> `"Kraliyet Are..."` kesiliyor; sol `"Günlük"` butonu kart kenarına hafif biniyor; `.bottom-nav` yüksekliği iki CSS kuralı arasında (`64px` vs `68px`) çakışıyor. | **P1** | Canlı tarayıcı doğrulaması, `mobile/shell.css:314`, `mobile/screens.css:182` |
| **`390×844` Standart** | `"Kraliyet Arenası"` önizleme kartı `200px` dar kaldığı için hala `"Kraliyet Are..."` kısaltması görünüyor. | **P1** | Canlı tarayıcı doğrulaması |
| **`768×1024` Tablet** | `PlayArena.tsx:341` 8×8 tahtayı `408px` (`372px` VS) ile sınırlandırıp tahta ile tepsi arasında büyük boşluk bırakıyor; `HEMEN OYNA` (`650×63`) aşırı uzuyor; `.game-over-collapsed-dock` `440px`'de kalıyor; sürükleme sınırı tüm viewport genişliğini kullanıyor. | **P1** | `baseline_tablet_768x1024.png`, `PlayArena.tsx:341,1368,2247`, `modals.css:2235` |
| **< 44px Dokunma Hedefleri** | `SettingsModal` grafik butonları (`38px`), `SwitchPill` (`32px`/`40px`), ses slider'ı, `LeaderboardScreen` `Önizle`/`Taçlar` (`36px`), `.ach-filter-pill` (`36px`), `LuckyWheel` `Envanter` (`40px`), `.home-stat-cell-btn` (`min-height` yok). | **P1** | `SettingsModal.tsx:331,597,664,689`, `LeaderboardScreen.tsx:607,614`, `modals.css:730`, `LuckyWheelModal.tsx:186` |
| **Safe-Area Çakışması** | `shell.css` Android için `--kc-safe-top: 0px` ayarlasa da `base.css:424`, `arena.css`, `modals.css`, `mobile/screens.css` doğrudan ham `env(safe-area-inset-top)` okuyor. | **P1** | `mobilePlatform.ts`, `mobile/shell.css:162-172`, `base.css:424` |

---

## 3. Erişilebilirlik, Oyun Hissi & Ses

| ID | Bulgu | Öncelik | Kanıt |
|---|---|---|---|
| **A11Y-001** | **Varsayılan `classic` Blender Karolarında Eksik Ayar & Tek Renk İkonu:** 7 Blender `.webp` karosu üzerinde sabit kabartma sembolü (`dot..twin`) pişirilmiş **ancak** `drawBlock.ts:364` erken `return` ettiği için yüksek kontrast / özel stroke artırma imkânı yok ve `SettingsModal`'da "Yüksek Kontrast / Renk Körü Modu" düğmesi yok. (`classic` dışındaki fallback skinlerde de opaklık `%15`). | **P0** | `src/render/drawBlock.ts:110-112,356-366` |
| **A11Y-002** | **`prefers-reduced-motion` Eksikliği:** `vfx.ts` `reducedMotion` etkinken hala `40`'a kadar parçacık, şok dalgası, dönen flare ve kenar flaşı çiziyor; `LuckyWheelModal.tsx:144-247` 5 turluk (`1800deg`) animasyonu azaltmıyor. | **P1** | `vfx.ts:355-791`, `BoardCanvas.tsx:257-261`, `LuckyWheelModal.tsx:144-247` |
| **UX-003** | **Bayat Haptics/Ses Durumu:** `App.tsx:210` ve `PlayArena.tsx:259` birbirinden kopuk `haptics.enabled` state'i tutuyor; oyun içindeki Ayarlar değişikliği Pause menüsünde senkron kalmıyor. | **P1** | `src/ui/App.tsx:210`, `src/ui/PlayArena.tsx:259` |
| **AUD-001** | **%100 Sentetik Web Audio + `setInterval` Zamanlama:** Repoda hiç kayıtlı ses/müzik dosyası yok; BGM `ctx.currentTime` lookahead yerine `window.setInterval` (`230ms`/`234ms`) kullandığı için ana iş parçacığı yükünde ritim kayması oluyor. | **P2** | `src/render/audio.ts:1-1289,660-746` |

---

## 4. Yerelleştirme (`i18n`) & Tipografi

| ID | Bulgu | Öncelik | Kanıt |
|---|---|---|---|
| **I18N-001** | **12 Modal + Çekirdek Modülde Sabit Türkçe Metin:** `ProfileModal`, `DailyHubModal`, `BundleInspectorModal`, `ClubModal`, `KuboPassModal`, `PiggyBankModal`, `InventoryModal`, `LuckyWheelModal`, `RankRoadmapModal`, `ReviewPromptModal`, `RoomWaitingModal`, `PlayArenaEndModal` ve `tokens.ts` (`Altın Fırtına`, `TAM TEMİZLİK!`), `vsModes.ts`, `storeBundles.ts` (`₺`), `StudioUI.tsx`, `LeaderboardScreen.tsx` dil seçimine uymuyor. `App.tsx:290` hata rengini Türkçe regex ile ayırıyor! `ShopScreen.tsx` ise 9 dili İngilizce/Türkçe ikilisine düşürüyor. | **P0** | `src/design/tokens.ts:413,500-532`, `src/ui/*Modal.tsx`, `src/ui/App.tsx:290`, `index.html:2,49` |
| **I18N-002** | **Eksik Kiril, Arapça & CJK Font Alt Kümeleri:** `public/fonts/` yalnız `latin` ve `latin-ext` `.woff2` içeriyor. Offline Android'de Rusça (`ru`), Arapça (`ar`), Japonca (`ja`), Korece (`ko`) ve Çince (`zh`) sistem sans-serif fontuna düşüyor. | **P0** | `public/fonts/`, `src/styles/mobile/shell.css:6-157` |
| **I18N-003** | **Kırık RTL Seçicileri & Dar Ekran Taşmaları:** `[dir="rtl"]` kuralları `base.css` içinde var olmayan `.board-canvas-wrap` ve `.tray` sınıflarını hedefliyor; `.vs-mmr-seg-btn` `white-space: nowrap` (taşma gizlemesiz) DE/RU dillerinde yatay taşıyor. | **P1** | `src/styles/base.css`, `src/styles/mobile/screens.css:1248,1691-1714` |

---

## 5. Kod Modülerliği & Atıl Varlıklar

- **Monolit Dosyalar:** `src/ui/App.tsx` (**2,036 satır**), `src/ui/PlayArena.tsx` (**2,564 satır**), toplam CSS (**10,421 satır**; `home.css` `3,379` + `modals.css` `2,053` içinde ölü seçiciler `.home-top-ribbons`, `.weekly-ribbon`, `.hold-slot`, `.board-canvas-wrap`).
- **Karışık Varlık Boru Hattı:** `public/themes/*.svg` (`7` emekli SVG) hala `themes.ts` & `storeBundles.ts` içinde referanslı; `public/icons/3d-gem.png` (`110 KB`) Blender `.webp` boru hattı dışında duruyor; `lucide-react` halen 3 dosyada yüklü.
