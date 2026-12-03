# KuboClash — Project Context & Handoff Guide

> **Son Güncelleme:** 2026-12-02  
> **Masaüstü Antigravity / Yeni Oturum İlk Mesajı:**  
> *"PROJECT_CONTEXT.md, docs/STATE.md ve docs/ART_BIBLE.md dosyalarını oku. KuboClash projesine kaldığımız yerden devam edelim."*

---

## 1. Proje Özeti & GitHub Senkronizasyonu
- **Oyun Adı:** KuboClash (`com.kuboclash.game`)
- **GitHub Deposu:** `https://github.com/Mehmet65y/kuboclash.git` (`main` dalı güncel)
- **Mevcut Çalışma Klasörü (Bu Makinede):** `C:\Users\taha\.gemini\antigravity\scratch\kuboclash`
- **Teknoloji Yığını:** Vite 6 + React 19 + TypeScript 5.8 + HTML5 Canvas (60 FPS) + Node.js HTTP/WebSocket (`ws` + `tsx`) + Vitest + Capacitor 8 (Android native)
- **Workspace Yetenekleri (`.agents/skills/`):** Projede **61** yerel skill klasörü hazır (proje klasörü workspace olarak açıldığında Antigravity tarafından otomatik keşfedilir).
- **Mevcut Durum:** Studio Quality Overhaul (Ajan 1–7 pipeline, `docs/QA_REPORT.md` 8–9/10 onayı), 8 kademeli lig & rütbe rozet/tag sistemi, tıklanabilir sıralama oyuncu profilleri & arkadaşlık, 1v1 VS canlı ifadeler (emote) + rakip radarı + anında rövanş, günlük görevler & 7 günlük giriş serisi sandığı, 20 bölümlük 3 dünyalı Macera Modu (3 yıldız & yıldız sandıkları) ve ilk giriş rehberi + görsel Skor/Rank Kartı paylaşımı tamamlandı (`pnpm.cmd test`: **8 dosya / 35 test geçti**, `pnpm.cmd run build` & `pnpm.cmd run android:sync` temiz).

---

## 2. Hızlı Başlatma Komutları

### Yeni Bilgisayarda İlk Kurulum
```powershell
pnpm.cmd install      # Paket bağımlılıklarını yükler (ZIP içinde node_modules yoktur)
```

### Geliştirme Sunucuları (Ayrı Terminallerde)
```powershell
pnpm.cmd run server   # Çok oyunculu HTTP + WebSocket sunucusu (http://127.0.0.1:8787)
pnpm.cmd run dev      # Vite web istemcisi (http://127.0.0.1:5174)
```

### Doğrulama & Android
```powershell
pnpm.cmd test           # Vitest birim testleri (8 dosya / 35 test)
pnpm.cmd run build      # TypeScript + Vite production build (tsc -b && vite build)
pnpm.cmd run android:sync   # Production build + Capacitor Android senkronizasyonu
pnpm.cmd run android:open   # Android Studio ile android/ projesini açar
```

### Stil Önizleme Sahnesi
- Geliştirme sunucusu açıkken tarayıcıda `?preview=style` veya `#style-preview` ile token önizleme sahnesi (`src/ui/StylePreviewScene.tsx`) açılabilir.

---

## 3. Son Yapılan Büyük Güncellemeler
1. **Studio Quality Overhaul (Ajan 1–7 Pipeline):**
   - `docs/ART_BIBLE.md`, `docs/DESIGN_SYSTEM.md`, `docs/PERFORMANCE.md`, `docs/QA_REPORT.md` ve `docs/STATE.md` oluşturuldu.
   - `src/design/tokens.ts` üzerinden Tek Doğru Kaynak tasarım token sistemi (`--kc-*` CSS custom properties), **Fredoka + Nunito** tipografi, `GameIcons.tsx` özel 3D vektör ikonları (sıfır `lucide-react`), `44px+` dokunma hedefleri ve offscreen tahta/sprite LRU önbellekli 60 FPS optimizasyonları eklendi.
   - Ana blok stili **Mat Stylized 3D ("Toy-Crafted Seramik & Taş")** olarak yenilendi (`135°` tek ışık, mikro pütür dokusu, `bs >= 10` renk körlüğü mikro-amblemleri).
2. **8 Kademeli Lig Sistemi, Amblemler ve Prestij Tag'leri:**
   - `src/engine/scoring.ts` (`LEAGUE_TIERS`): `Bronz Ligi` (`0`), `Gümüş Ligi` (`300`), `Altın Ligi` (`700`), `Elmas Ligi` (`1200`), `Usta Ligi` (`1800`), `Büyük Usta` (`2500`), `Efsane Ligi` (`3300`), `İmparator Ligi` (`4200`).
   - `src/ui/GameIcons.tsx` (`LeagueShieldArt`) her kademe için özel armaya sahip; `src/ui/components/StudioUI.tsx` (`RankTagPill`) 1v1 VS HUD, Oda Bekleme, VS Lobi, Sıralama ve Profil ekranlarında rütbe plakası + kuşanılmış taç gösteriyor.
3. **Sıralamadan Oyuncu Profili & Arkadaş Ekleme:**
   - `LeaderboardScreen.tsx` üzerinden oyunculara tıklayarak kamu profili görüntüleme (`GET /api/players/profile`) ve arkadaş ekleme/çıkarma + `✓ Arkadaş` rozeti desteği eklendi.
4. **1v1 VS Canlı İfadeler, Rakip Mini-Radarı ve Anında Rövanş:**
   - `VsEmoteArt` özel 3D vektör ifadeleri (`İyi!`, `Alev!`, `Eyvah!`, `GG` + susturma tuşu), `KOMBO!` / `SON DÜZLÜK!` / `KURTARMA!` uyarılı canlı mini-radar ve WebSocket + Bot destekli **Rövanş İste** (`vs:rematch_request`) sistemi eklendi.
5. **Günlük Görevler, 7 Günlük Giriş Serisi, 20 Bölümlük Macera & Skor Kartı Paylaşımı:**
   - `dailyQuests.ts` + `DailyHubModal.tsx` ile her gün yenilenen 3 görev, 3/3 büyük sandık ve 7 günlük giriş serisi kuruldu.
   - `levels.ts` 3 temalı dünyaya (*Buzul Zirvesi*, *Volkan Çekirdeği*, *Zümrüt Saray*), 20 bölüme, hamle sınırlı bulmacalara, 1–3 yıldız derecelendirmesine ve 4 yıldız sandığına genişletildi.
   - `PlayArena.tsx` içine ilk giriş 2 adımlı ipucu rehberi ve `shareScoreCard.ts` ile `720×900` PNG Skor/Rank Kartı paylaşımı eklendi.

---

## 4. Önemli Klasörler ve Dosyalar
- **Motor & Mantık (`src/engine/`):** Çekirdek 8×8 blok yerleştirme, satır/sütun/kombo kuralları, `scoring.ts` (`LEAGUE_TIERS`, `getLeagueForRating`), `__tests__/engine.test.ts` (13 test).
- **Sistemler (`src/systems/`):** `themes.ts` (8 ana boyama `.jpg` imza tema vitrini + mağazada 11 boyama tema), `storeBundles.ts`, `billing.ts` (Google Play Billing v7+ Capacitor köprüsü), `rewardedAds.ts`, `vsModes.ts`, `achievements.ts`, `economy.ts` (`kuboclash_profile_v1`), `leaderboard.ts`, `levels.ts`, `vsBot.ts`, `haptics.ts`, `mobilePlatform.ts`, `__tests__/monetization.test.ts` (4 test).
- **Tasarım Sistemi (`src/design/`):** `tokens.ts`, `stylePreview.css`, `__tests__/tokens.test.ts` (7 test).
- **Render & Ses (`src/render/`):** `drawBlock.ts`, `vfx.ts` (`BoardVfxEngine`), `BoardCanvas.tsx`, `PieceMini.tsx`, `ThemePreviewBoard.tsx`, `audio.ts`.
- **Arayüz (`src/ui/`):** `App.tsx`, `HomeScreen.tsx`, `PlayArena.tsx`, `VsLobbyScreen.tsx`, `RoomWaitingModal.tsx`, `ShopScreen.tsx`, `LeaderboardScreen.tsx`, `ProfileModal.tsx`, `RankRoadmapModal.tsx`, `StylePreviewScene.tsx`, `GameIcons.tsx`, `components/StudioUI.tsx`.
- **Çok Oyunculu Sunucu (`server/`):**
  - `server/index.ts` (`/api/health`, `/api/vs/presence`, `/api/players/profile`, `/api/leaderboard`, `/api/leaderboard/submit`, `/api/billing/verify`, `/ws`)
  - `server/__tests__/leaderboardStore.test.ts` (3 test), `server/__tests__/matchmaker.test.ts` (2 test)
  - Not: `server/data/leaderboard.json` ve `server/data/players.json` yerel test trafiği sırasında güncellenir; Git commit'lerinde gereksiz çalışma verisi olarak bırakılmamalıdır.
- **Rehberler (`docs/`):** `ART_BIBLE.md`, `DESIGN_SYSTEM.md`, `PERFORMANCE.md`, `QA_REPORT.md`, `STATE.md`, `HANDOFF.md`, `game_design_and_architecture.md`, `play_store_release_guide.md`, `render_upstash_deploy_guide.md`, `oracle_cloud_deploy_guide.md`.

---

## 5. Kalan İsteğe Bağlı Adımlar
1. **Play Store Yayını:** `docs/play_store_release_guide.md` adımlarını izleyerek upload keystore oluşturma, `./gradlew bundleRelease` ile imzalı AAB alma ve Google Play Console'a yükleme.
