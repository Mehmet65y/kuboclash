# KuboClash — Master Plan v2 Agent, Model & Skill Envanteri (`AGENT_PLAN.md`)

> **Güncelleme:** 2026-12-15 (Faz 0 Envanter Doğrulaması)  
> **Yönetim Kuralları:** Aynı dosyada aynı anda yalnızca **1 agent** yazar. `src/ui/App.tsx`, `src/ui/PlayArena.tsx` ve `src/styles/` için **sıra kilidi** uygulanır. Aynı anda en fazla **4 subagent** çalışır. Kodu yazan agent kendi işini onaylayamaz; 2 denemede çözülemeyen iş üst modele yükseltilir.

---

## 1. Kullanılabilir Model Menüsü & Atama Politikası

| Sistemdeki Gerçek Model ID | Rol Sınıfı | Kullanım Alanı (Faz 1–7) |
|---|---|---|
| **`pro`** *(En Üst Akıl Yürütme)* | Mimari, güvenlik, ödeme, oyun matematiği/ekonomi, zor hata kök nedeni, faz sonu bağımsız QA onayı | Faz 1 (IAP/Android/Play verify, sunucu otoritesi), Faz 2 (`tools/sim/` matematik & ekonomi modeli), Faz 6 (mimari bölme), Faz 7 (yayın öncesi güvenlik & QA denetimi) |
| **`inherit`** *(Güçlü Kodlama / Varsayılan Orkestra)* | Özellik geliştirme, büyük refactor, birim/entegrasyon testleri, Blender Python scriptleri | Faz 1 (client state/WS fix), Faz 2 (parça/skor/level/ekonomi uygulaması), Faz 3 (Blender üretim scriptleri), Faz 4 (UI/ses/erişilebilirlik), Faz 6 (refactor) |
| **`flash`** *(Hızlı / Görsel & Hafif İş)* | Görsel tarayıcı (`browser`) QA, i18n çeviri tamamlama, belge senkronizasyonu, basit CSS temizliği, tekrarlı dışa aktarma | Faz 0/3/4/7 `browser` ekran görüntüsü ve render karşılaştırması, Faz 4/6 `i18n` anahtar taşıma |
| **`flash_lite`** *(Ultra Hızlı / Tekrarlı)* | Küçük JSON/metin şablon doğrulamaları, dosya envanteri taramaları | Yalnızca yüksek hacimli basit tarama işleri |

---

## 2. Erişilebilir Tüm Subagent Envanteri (49 Uzman + 4 Yerleşik = 53)

### 2.1 Projede Görevlendirilecek Aktif Ekipler ve Dosya Sahipliği

| Ekip | Agent Adı | Model | Aktif Fazlar | Dosya Sahipliği (Sıra Kilidi Korumalı) |
|---|---|---|---|---|
| **Yönetim** | `Ana Orkestratör`, `producer`, `lead-programmer` | `pro` / `inherit` | Faz 0–7 | `docs/AGENT_PLAN.md`, `docs/BACKLOG.md`, `docs/STATE.md`, `docs/PROVENANCE.md` |
| **Güvenlik & Hata** | `security-engineer`, `network-programmer` | `pro` | Faz 1, Faz 5, Faz 7 | `server/index.ts`, `server/sessionAuth.ts`, `server/leaderboardStore.ts`, `server/matchmaker.ts`, `server/cloudKv.ts`, `src/systems/multiplayer.ts`, `android/app/src/main/AndroidManifest.xml`, `android/app/proguard-rules.pro` |
| **Ödeme & Ekonomi** | `security-engineer`, `gameplay-programmer`, `economy-designer` | `pro` / `inherit` | Faz 1, Faz 2, Faz 5 | `android/.../KuboBillingPlugin.java`, `server/billingVerifier.ts`, `src/systems/billing.ts`, `src/ui/app/useBillingFlow.ts`, `src/systems/economy.ts`, `src/systems/piggyBank.ts`, `src/systems/kuboPass.ts`, `src/systems/luckyWheel.ts`, `src/systems/rewardedAds.ts`, `src/systems/storeBundles.ts` |
| **Oyun Matematiği** | `systems-designer`, `game-designer`, `level-designer` | `pro` / `inherit` | Faz 2, Faz 5 | `src/engine/pieces.ts`, `src/engine/scoring.ts`, `src/engine/board.ts`, `src/systems/levels.ts`, `src/systems/vsBot.ts`, `src/systems/vsModes.ts`, `src/systems/dailyQuests.ts`, `src/systems/dailyTournament.ts`, `src/systems/liveEvents.ts`, `tools/sim/**` |
| **Sanat (Blender)** | `art-director`, `technical-artist` | `inherit` | Faz 3, Faz 4 | `art-source/**`, `public/assets/3d/**`, `public/themes/**`, `src/render/drawBlock.ts`, `src/ui/GameIcons.tsx` |
| **UI / UX & Erişilebilirlik** | `ux-designer`, `ui-programmer`, `accessibility-specialist`, `localization-lead`, `writer` | `inherit` / `flash` | Faz 3, Faz 4, Faz 5, Faz 6 | `index.html`, `src/design/tokens.ts`, `src/ui/HomeScreen.tsx`, `src/ui/ShopScreen.tsx`, `src/ui/SettingsModal.tsx`, `src/ui/VsLobbyScreen.tsx`, `src/ui/LeaderboardScreen.tsx`, `src/ui/*Modal.tsx`, `src/ui/App.tsx` *(kilitli)*, `src/ui/PlayArena.tsx` *(kilitli)*, `src/styles/**` *(kilitli)*, `src/systems/i18n.ts`, `src/systems/locales/**` |
| **Ses & His** | `audio-director`, `sound-designer` | `inherit` | Faz 4 | `src/render/audio.ts`, `src/render/vfx.ts`, `src/systems/haptics.ts`, `src/systems/preferences.ts` |
| **Performans** | `performance-analyst`, `engine-programmer` | `pro` / `inherit` | Faz 6 | `vite.config.ts`, `src/render/BoardCanvas.tsx`, `src/ui/App.tsx` *(kilitli)*, `src/ui/PlayArena.tsx` *(kilitli)*, `src/styles/**` *(kilitli)* |
| **QA & Yayın** | `qa-lead`, `qa-tester`, `browser`, `release-manager`, `devops-engineer` | `pro` / `flash` | Faz 0–7 | `src/**/__tests__/**`, `server/__tests__/**`, `android/app/build.gradle`, `docs/QA_REPORT.md`, `docs/ANDROID_QA_CHECKLIST.md`, `render.yaml` |

### 2.2 Kapsam Dışı / İhtiyaç Halinde Çağrılacak Diğer Erişilebilir Agentlar
React 19 + Canvas + Capacitor 8 projesi olduğu için aşağıdaki motor/altyapı uzmanları varsayılan olarak çalıştırılmaz:
- **Godot (5):** `godot-specialist`, `godot-gdscript-specialist`, `godot-csharp-specialist`, `godot-gdextension-specialist`, `godot-shader-specialist`
- **Unity (5):** `unity-specialist`, `unity-dots-specialist`, `unity-addressables-specialist`, `unity-shader-specialist`, `unity-ui-specialist`
- **Unreal (5):** `unreal-specialist`, `ue-blueprint-specialist`, `ue-gas-specialist`, `ue-replication-specialist`, `ue-umg-specialist`
- **İsteğe Bağlı / İkincil (14):** `ai-programmer`, `analytics-engineer` *(Faz 5 telemetri/huni gereksiniminde çağrılabilir)*, `community-manager` *(Faz 7 yama/mağaza metni)*, `creative-director`, `image-generator` *(Blender MCP tercih edildiği için yalnızca konsept taslak)*, `live-ops-designer` *(Faz 5 live event/sezon düzeninde)*, `narrative-director`, `prototyper`, `research` *(Faz 5 Play politika doğrulaması)*, `self`, `technical-director`, `tools-programmer`, `world-builder`.

---

## 3. `.agents/skills/` Altındaki Yerel Skill Envanteri (61 Skill)

Doğrudan dizin taramasıyla doğrulanmış tam **61** yerel skill listesi:

| Alan | Skill Adları | Kullanılacağı Faz |
|---|---|---|
| **Ödeme, Güvenlik & Ağ (4)** | `capacitor-in-app-purchases`, `mobile-security-coder`, `hunt-websocket`, `websocket-realtime` | Faz 1, Faz 5, Faz 7 |
| **Oyun Tasarımı & Matematik (6)** | `kuboclash-block-puzzle`, `puzzle-design`, `puzzle-genre`, `level-design`, `procedural-gen`, `game-engine` | Faz 2 |
| **3D Sanat & Blender (10)** | `3d-ui`, `create-game-assets`, `ai-game-art-generation`, `texture-art`, `canvas-design`, `algorithmic-art`, `threejs-3d-graphics`, `shader-dev`, `shader-programming`, `shaders` | Faz 3 |
| **UI / UX & Hareket (11)** | `game-ui-design`, `game-ui-ux`, `game-feel`, `motion-design`, `animation-vocabulary`, `animation-performance`, `fixing-motion-performance`, `animejs-animation`, `antigravity-design-expert`, `ai-visual-effects`, `vfx-realtime` | Faz 3, Faz 4, Faz 6 |
| **Girdi & Ses (6)** | `input-systems`, `audio-design`, `game-audio`, `sound-effects`, `ai-audio-production`, `ai-music-audio` | Faz 4 |
| **Capacitor, Mobil & Performans (15)** | `capacitor-accessibility`, `capacitor-android-dex-optimization`, `capacitor-best-practices`, `capacitor-ci-cd`, `capacitor-expert`, `capacitor-foldable`, `capacitor-offline-first`, `capacitor-performance`, `capacitor-react`, `capacitor-splash-screen`, `ionic-app-icon-splash`, `ionic-in-app-review`, `ionic-native-essentials`, `mobile-developer`, `mobile-game-dev` | Faz 1, Faz 4, Faz 6, Faz 7 |
| **Performans, Kod Kalitesi, Test & ASO (6)** | `gamedev-performance`, `typescript-strict`, `react-patterns`, `react-state-management`, `android-ui-journey-testing`, `app-store-optimization` | Faz 1, Faz 6, Faz 7 |
| **Orkestrasyon (3)** | `antigravity-skill-orchestrator`, `antigravity-skills-manager`, `antigravity-workflows` | Faz 0 |
