# KuboClash — Agent, Skill & Model Dağıtım Planı (`AGENT_PLAN.md`)

> **Faz:** Faz 0 (Keşif & Planlama)  
> **Kural:** Aynı dosyada aynı anda yalnızca **1 agent** yazar. `src/ui/App.tsx`, `src/ui/PlayArena.tsx` ve `src/styles.css` için **sıra kilidi** uygulanır. Aynı anda en fazla **4 agent** çalıştırılır. Kodu yazan agent kendi işini onaylayamaz.

---

## 1. Model Menüsü ve Görev Atama Politikası

| Model Seçeneği | Rolü | Kullanım Alanı |
| :--- | :--- | :--- |
| **En Güçlü Akıl Yürütme (`pro`)** | Planlama, mimari, güvenlik, ödeme, zor hatalar, final denetim | Faz 1 (IAP/Google Play verify, sunucu güvenliği), Faz 2 (ekonomi simülasyonu), Faz 6 (mimari bölme), Faz 7 (final QA/onay) |
| **Dengeli Kodlama (`inherit`)** | Özellik geliştirme, refactor, birim/entegrasyon testleri | Faz 1 (state/race fix, hata avı), Faz 2 (FTUE/akış), Faz 4 (UI/UX, ses/haptics), Faz 6 (kod bölme, performans) |
| **Hızlı / Ucuz (`flash` / `flash_lite`)** | Metin, çeviri, envanter, basit CSS, tekrarlı varlık dışa aktarma | Faz 4 (i18n taşma/metin), Faz 5 (mağaza metin/oran etiketleri), Faz 0/4/7 rutin kontroller |
| **Görsel Yetenekli (`browser` + `flash` / `inherit`)** | Ekran görüntüsü denetimi, Blender render karşılaştırması | Faz 0, Faz 3 (Blender MCP render kalitesi), Faz 4 (360×640, 390×844, 768×1024 görsel QA) |

---

## 2. Erişilebilir Agent Envanteri (49 Agent + Builtin)

### Aktif Kullanılacak Çekirdek Ekipler (Gereksiz agent çalıştırılmaz)

| Ekip | Agent(lar) | Model | Sorumlu Faz(lar) | Dosya Sahipliği |
| :--- | :--- | :--- | :--- | :--- |
| **Yönetim** | `Orkestratör (Ana Ajan)`, `producer`, `lead-programmer` | `pro` / `inherit` | Faz 0–7 | `docs/AGENT_PLAN.md`, `docs/BACKLOG.md`, `docs/STATE.md` |
| **Hata & Güvenlik** | `security-engineer`, `network-programmer` | `pro` | Faz 1, Faz 5, Faz 7 | `server/index.ts`, `server/leaderboardStore.ts`, `server/matchmaker.ts`, `server/ws*` |
| **Ödeme (IAP)** | `security-engineer`, `gameplay-programmer` | `pro` / `inherit` | Faz 1, Faz 5, Faz 7 | `android/.../KuboBillingPlugin.java`, `src/systems/billing.ts`, `src/systems/piggyBank.ts`, `src/systems/kuboPass.ts`, `src/systems/luckyWheel.ts`, `src/ui/App.tsx` *(sıra kilidi)* |
| **Oyun Tasarımı** | `game-designer`, `economy-designer`, `systems-designer`, `level-designer` | `pro` / `inherit` | Faz 2, Faz 5 | `src/engine/pieces.ts`, `src/systems/levels.ts`, `src/systems/dailyQuests.ts`, `src/systems/kuboPass.ts`, `src/systems/economy.ts` |
| **Sanat (Blender)** | `art-director`, `technical-artist` | `inherit` | Faz 3 | `art-source/**`, `public/icons/**`, `src/render/drawBlock.ts`, `src/ui/GameIcons.tsx` |
| **UI / UX & Metin** | `ux-designer`, `ui-programmer`, `accessibility-specialist`, `localization-lead`, `writer` | `inherit` / `flash` | Faz 2, Faz 4, Faz 5 | `src/ui/HomeScreen.tsx`, `src/ui/VsLobbyScreen.tsx`, `src/ui/ShopScreen.tsx`, `src/ui/ClubModal.tsx`, `src/styles/**`, `src/systems/i18n.ts` |
| **Ses & His** | `audio-director`, `sound-designer` | `inherit` | Faz 4 | `src/render/audio.ts`, `src/render/vfx.ts`, `src/systems/haptics.ts` |
| **Performans** | `performance-analyst`, `engine-programmer` | `pro` / `inherit` | Faz 6 | `vite.config.ts`, `src/render/BoardCanvas.tsx`, `src/ui/App.tsx` *(sıra kilidi)*, `src/ui/PlayArena.tsx` *(sıra kilidi)*, `src/styles.css` *(sıra kilidi)* |
| **QA & Yayın** | `qa-lead`, `qa-tester`, `browser`, `release-manager`, `devops-engineer` | `pro` / `flash` | Faz 0–7 | `src/**/__tests__/**`, `server/__tests__/**`, `android/app/build.gradle`, `docs/QA_REPORT.md` |

### Kullanılmayacak Motor-Özel Agentlar (Kapsam Dışı)
Proje **React + Canvas + Capacitor 8** kullandığı için aşağıdaki motor-özel agentlar **çalıştırılmayacaktır**:
- Godot: `godot-specialist`, `godot-gdscript-specialist`, `godot-csharp-specialist`, `godot-gdextension-specialist`, `godot-shader-specialist`
- Unity: `unity-specialist`, `unity-dots-specialist`, `unity-addressables-specialist`, `unity-shader-specialist`, `unity-ui-specialist`
- Unreal: `unreal-specialist`, `ue-blueprint-specialist`, `ue-gas-specialist`, `ue-replication-specialist`, `ue-umg-specialist`
- Diğer kapsam dışı / ikincil: `ai-programmer`, `analytics-engineer`, `community-manager`, `creative-director`, `live-ops-designer`, `narrative-director`, `prototyper`, `technical-director`, `tools-programmer`, `world-builder`, `image-generator`, `research` (yalnızca gerektiğinde)

---

## 3. `.agents/skills/` Altındaki Proje Yetenekleri (64 Skill)

| Kategori | Skill Adları | Kullanılacağı Faz |
| :--- | :--- | :--- |
| **Ödeme & Güvenlik** | `capacitor-in-app-purchases`, `mobile-security-coder`, `websocket-realtime`, `hunt-websocket` | Faz 1, Faz 5, Faz 7 |
| **Oyun & Bulmaca Tasarımı** | `kuboclash-block-puzzle`, `puzzle-design`, `puzzle-genre`, `level-design`, `procedural-gen`, `game-engine` | Faz 2 |
| **Sanat & Blender / 3D** | `3d-ui`, `create-game-assets`, `ai-game-art-generation`, `texture-art`, `canvas-design`, `algorithmic-art`, `threejs-3d-graphics`, `shader-dev`, `shader-programming`, `shaders` | Faz 3 |
| **UI / UX, Hareket & His** | `game-ui-design`, `game-ui-ux`, `game-feel`, `motion-design`, `animation-vocabulary`, `animation-performance`, `fixing-motion-performance`, `animejs-animation`, `antigravity-design-expert`, `ai-visual-effects`, `vfx-realtime`, `input-systems` | Faz 2, Faz 3, Faz 4 |
| **Ses & Müzik** | `audio-design`, `game-audio`, `sound-effects`, `ai-audio-production`, `ai-music-audio` | Faz 4 |
| **Capacitor, Performans & Mobil** | `capacitor-best-practices`, `capacitor-performance`, `capacitor-offline-first`, `capacitor-accessibility`, `capacitor-android-dex-optimization`, `capacitor-expert`, `capacitor-foldable`, `capacitor-react`, `capacitor-splash-screen`, `ionic-app-icon-splash`, `ionic-in-app-review`, `ionic-native-essentials`, `mobile-developer`, `mobile-game-dev`, `gamedev-performance` | Faz 1, Faz 4, Faz 6, Faz 7 |
| **Kod Kalitesi, Test & Mağaza** | `typescript-strict`, `react-patterns`, `react-state-management`, `android-ui-journey-testing`, `capacitor-ci-cd`, `app-store-optimization` | Faz 1, Faz 6, Faz 7 |
| **Orkestrasyon (Meta)** | `antigravity-skill-orchestrator`, `antigravity-skills-manager`, `antigravity-workflows` | Faz 0 |

---

## 4. Görev Kartı Şablonu (Faz 1–7)

Her görev aşağıdaki alanlarla açılır:
- **Amaç:** Tek cümlelik hedef
- **Agent & Model:** Yazar agent + onaylayıcı bağımsız QA/denetçi agent
- **Dokunacağı Dosyalar:** Net dosya listesi (sıra kilidi kontrolü)
- **Bağımlılık:** Önceki görev/commit
- **Kabul Ölçütü:** Ölçülebilir çıktı
- **Test:** Çalıştırılacak test dosyası + `pnpm test` + `pnpm run build`
