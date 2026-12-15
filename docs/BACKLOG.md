# KuboClash — Master Plan v2 Öncelikli İş Listesi & Görev Kartları (`BACKLOG.md`)

> **Taban:** `overhaul/v2` (`6494835`) | **Kural:** Her görev kartı sonraki fazda (Faz 1–7) tek tek veya kilit sırasıyla (max 4 paralel agent) uygulanır.

---

## Öncelik Özeti & Tahmini Efor / Maliyet (Faz 1–7)

| Faz | Kapsam | Tahmini Görev Sayısı | Önerilen Model Ağırlığı | Tahmini Süre |
|---|---|---|---|---|
| **Faz 1** | Güvenlik, IAP/Restore, Sunucu Otoritesi & Hata Avı | **6 İş Paketi** (`P0`: 4, `P1`: 2) | `pro` (sunucu/ödeme) + `inherit` (client/test) | ~3–4 oturum |
| **Faz 2** | `tools/sim/`, Bulmaca/VS/Macera Matematiği & Ekonomi | **4 İş Paketi** (`P0`: 2, `P1`: 2) | `pro` (simülasyon/denge) + `inherit` (uygulama) | ~2–3 oturum |
| **Faz 3** | Sanat Anayasası 2 Alternatif, Dikey Dilim & Tam Blender Üretimi | **4 İş Paketi** (`P1`: 4) | `inherit` (Blender) + `flash` (`browser` QA) | ~2–3 oturum |
| **Faz 4** | Arayüz, FTUE, Erişilebilirlik, i18n, Fontlar & Ses/Müzik | **5 İş Paketi** (`P0`: 2, `P1`: 3) | `inherit` (UI/Audio) + `flash` (i18n/CSS/QA) | ~3–4 oturum |
| **Faz 5** | Gelir Modeli, İsteğe Bağlı Reklam/SSV, Telemetri & Play Uyum | **3 İş Paketi** (`P1`: 2, `P2`: 1) | `pro` (ekonomi/uyum) + `inherit` (UI/event) | ~2 oturum |
| **Faz 6** | Kod Bölme (`App`/`PlayArena`/`CSS`), Performans, 60 FPS & Temizlik | **3 İş Paketi** (`P1`: 2, `P2`: 1) | `pro` (mimari) + `inherit` (refactor/bench) | ~2–3 oturum |
| **Faz 7** | Gerçek Cihaz Testi, Yük Testi, Store Paket & Yayın | **2 İş Paketi** (`P0`: 1, `P1`: 1) | `pro` (QA onay) + `flash` (ASO/kayıt) | ~1–2 oturum |

---

## Görev Kartları (P0 → P1 → P2)

### [P0-1] Ödeme, Geri Yükleme & Kalıcı Token Güvenliği (`Faz 1A`)
- **Amaç:** `BIL-001..006` açıklarını kapatmak: her satın alma/geri yüklemeyi sunucu doğrulamasına zorlamak, Kumbara `< 250` kupa tüketim kaybını önlemek, `consumptionState`/`orderId` kontrolü eklemek, Upstash/disk kaydını fail-closed `await` yapmak ve `KuboBillingPlugin.java` kopma kilidini çözmek.
- **Agent & Model:** Yazar: `security-engineer` (`pro`) + `gameplay-programmer` (`inherit`) | Onay: `qa-lead` (`pro`).
- **Dokunacağı Dosyalar:** `android/app/src/main/java/com/kuboclash/game/KuboBillingPlugin.java`, `server/billingVerifier.ts`, `server/index.ts`, `server/cloudKv.ts`, `src/systems/billing.ts`, `src/systems/piggyBank.ts`, `src/ui/app/useBillingFlow.ts`.
- **Bağımlılık:** Yok (Faz 1 ilk paketi).
- **Kabul Ölçütü:** Sandbox fallback yalnız `DEV && !isNative`; `localStorage` makbuzu tek başına ürün açmaz; `restoreCheck` consume edilmiş tokenı tekrar vermez; Kumbara her durumda ödeme alındıysa kupa verir ve consume edilmeden kaybolmaz.
- **Test:** `server/__tests__/securityAndBilling.test.ts` + yeni `src/systems/__tests__/billingRestore.test.ts` + `pnpm test` + `pnpm run build`.
- **Geri Alma Yolu:** `git revert <commit>`.

### [P0-2] Sunucu Otoritesi, Anti-Cheat, AdMob & Saat Koruması (`Faz 1B`)
- **Amaç:** `SEC-001..008` gidermek: VS skor/hamle doğrulaması (veya seed+hamle replay doğrulaması, `5000` zeminini kaldırma), `/api/session` cihaz anahtarı/imza bağlama, `REQUIRE_SESSION_AUTH` varsayılan sıkılaştırma, CORS + WS `maxPayload` + Origin/rate-limit, `rewardedAds`/`luckyWheel`/`potions` sunucu saati & tek-gün kilidi, `localStorage` profil imza/sunucu yetkisi ve `server/data/*.json` un-track etme.
- **Agent & Model:** Yazar: `security-engineer` (`pro`) + `network-programmer` (`pro`) | Onay: `qa-lead` (`pro`).
- **Dokunacağı Dosyalar:** `server/index.ts`, `server/sessionAuth.ts`, `server/matchmaker.ts`, `server/leaderboardStore.ts`, `src/systems/economy.ts`, `src/systems/rewardedAds.ts`, `src/systems/luckyWheel.ts`, `src/systems/potions.ts`, `.env.production.example`, `android/app/proguard-rules.pro`.
- **Bağımlılık:** `P0-1`.
- **Kabul Ölçütü:** Forged `vs:progress { score: 4000 }`, `playerId` taklitli `/api/leaderboard/submit`, geri/ileri tarih değiştirme ile çark/reklam tekrarı ve sahte `X-Forwarded-For` tümü `401/403/429` ile reddedilir. `.env.production.example` gerçek/ayrı placeholder şablon kullanır.
- **Test:** `server/__tests__/matchmaker.test.ts`, `server/__tests__/securityAndBilling.test.ts`, yeni `src/systems/__tests__/antiTamper.test.ts`.
- **Geri Alma Yolu:** `git revert <commit>`.

### [P0-3] VS Bağlantı/Çift-Mount & İstemci State Yarışı Düzeltmesi (`Faz 1C`)
- **Amaç:** `BUG-001..008` çözmek: `<PlayArena key>` çift-mount yarışını bitirmek, sunucu/istemci 12sn yeniden bağlanma penceresi eklemek, `App.tsx` `useEffect([profile])` `hello` fırtınasını kesmek, mağaza/yetenek harcamalarını fonksiyonel state updater içine almak, çark `2750ms` zamanlayıcısını kapatmada temizlemek, çoklu dokunuş `pointerId` kontrolü ve Android Geri tuşunu alt modallara bağlamak.
- **Agent & Model:** Yazar: `gameplay-programmer` (`inherit`) | Onay: `security-engineer` (`pro`).
- **Dokunacağı Dosyalar:** `src/ui/App.tsx` *(sıra kilidi)*, `src/ui/PlayArena.tsx` *(sıra kilidi)*, `src/ui/SettingsModal.tsx`, `src/systems/multiplayer.ts`, `src/systems/dailyTournament.ts`, `src/systems/economy.ts`.
- **Bağımlılık:** `P0-2` (yeni VS mesajlaşma/yetkiyle uyumlu olması için).
- **Kabul Ölçütü:** Çift dokunuşta `-` kupa oluşmaz; VS kopmasında 12sn geri bağlanma çalışır; Back tuşu önce iç onay kutusunu kapatır.
- **Test:** Yeni `src/ui/__tests__/stateSafety.test.ts` + `pnpm test` + `pnpm run build`.
- **Geri Alma Yolu:** `git revert <commit>`.

### [P0-4] Liderlik İzolasyonu, VS Kötüye Kullanım & Bundle SVG/Pass Düzeltmesi (`Faz 2A-B`)
- **Amaç:** `MATH-001..005` kapatmak: `bomb_rain` ve `score_surge_25` koşularını sıralamalı Klasik tablosundan ayırmak; VS bot erken-ölüm zaferi açığını ve `higher_challenge` aşağı eşleşme hatasını kapatmak (`minMmrRequired` sunucuda); 5 IAP paketindeki emekli `.svg` temaları temizleyip `golden-empire` ayrıcalığını korumak; Kubo Pass Altın'ın `+270`🏆 arbitrajını gidermek.
- **Agent & Model:** Yazar: `systems-designer` (`pro`) + `economy-designer` (`pro`) + `gameplay-programmer` (`inherit`) | Onay: `qa-lead` (`pro`).
- **Dokunacağı Dosyalar:** `src/systems/storeBundles.ts`, `src/systems/kuboPass.ts`, `src/systems/vsModes.ts`, `src/systems/economy.ts`, `server/matchmaker.ts`, `src/ui/App.tsx` *(sıra kilidi)*, `src/ui/PlayArena.tsx` *(sıra kilidi)*.
- **Bağımlılık:** Faz 1 tamamlanması & `tools/sim/` taban verisi.
- **Kabul Ölçütü:** `score_surge` ve `bomb_rain` Global/Weekly tabloya şişirilmiş skor yazmaz; hiçbir IAP paketi emekli SVG veya Haftalık #1 ödülü satmaz; Pass Altın kupa arbitrajı vermez.
- **Test:** `src/systems/__tests__/monetization.test.ts`, `kuboPass.test.ts`, `economySimulation.test.ts`.
- **Geri Alma Yolu:** `git revert <commit>`.

### [P0-5] Erişilebilirlik & Küresel i18n / Font Düzeltmesi (`Faz 4`)
- **Amaç:** `index.html:7` pinch-to-zoom açmak (`A11Y`), `I18N-001` (12+ modal + çekirdek modüllerdeki sabit Türkçe metinler, `₺` formatı, `App.tsx:290` Türkçe regex), `I18N-002` (`ru` Kiril ve `ar`/`ja`/`ko`/`zh` font desteği), `A11Y-001` (`drawBlock.ts` yüksek kontrast/renk körlüğü ayarı) sorunlarını çözmek.
- **Agent & Model:** Yazar: `localization-lead` (`inherit`) + `writer` (`flash`) + `accessibility-specialist` (`inherit`) | Onay: `browser` (`flash`) + `qa-lead` (`pro`).
- **Dokunacağı Dosyalar:** `index.html`, `public/fonts/**`, `src/styles/mobile/shell.css`, `src/styles/base.css`, `src/systems/locales/**`, `src/ui/*Modal.tsx`, `src/ui/LeaderboardScreen.tsx`, `src/ui/ShopScreen.tsx`, `src/ui/VsLobbyScreen.tsx`, `src/design/tokens.ts`, `src/render/drawBlock.ts`.
- **Bağımlılık:** Faz 3 görsel dil kararı.
- **Kabul Ölçütü:** 11 dilde kritik ekranlarda 0 Türkçe kalıntısı, `ru`/`ar` fontları doğru yüklenir, DE/RU `360×640`'ta yatay taşma 0, renk körü modu testle kanıtlı.
- **Test:** `src/systems/__tests__/i18n.test.ts` (hardcoded UI & anahtar kapsama kontrolü) + `browser` çoklu dil ekran görüntüleri.
- **Geri Alma Yolu:** `git revert <commit>`.

### [P1-1] `tools/sim/` Simülasyon Paketi, 3'lü Dalga & Skor/Macera/MMR Kalibrasyonu (`Faz 2`)
- **Amaç:** `tools/sim/{puzzleSim,adventureSim,vsMmrSim,economySim}.ts` kurmak; `S_3` 3-parça çözülebilirlik ölçümü ve düzeltmesi, `30×` seri eğrisi kalibrasyonu, 20 Macera bölümünün (özellikle Lv 20) çözülebilirlik + yıldız eşiği doğrulaması, Replay ödül UI hatası, MMR enflasyonu/bot üst kademeleri ve 365 günlük ekonomi dengelemesi için `docs/ECONOMY.md` üretmek.
- **Agent & Model:** Yazar: `systems-designer` (`pro`) + `level-designer` (`inherit`) | Onay: `economy-designer` (`pro`).
- **Dokunacağı Dosyalar:** `tools/sim/**`, `src/engine/pieces.ts`, `src/engine/scoring.ts`, `src/engine/board.ts`, `src/systems/levels.ts`, `src/systems/vsBot.ts`, `src/ui/RankRoadmapModal.tsx`, `docs/ECONOMY.md`.
- **Bağımlılık:** Kullanıcı Faz 2 simülasyon sonuçlarını onaylamalı.
- **Kabul Ölçütü:** Lv 1–20 simüle edilerek >= %45 makul geçiş oranı doğrulanır; şans çarkı EV ve reklam oranları dengelenir.
- **Test:** `pnpm test` + `tools/sim` çalıştırma çıktıları.
- **Geri Alma Yolu:** `git revert <commit>`.

### [P1-2] Blender Sanat Yönü Seçimi, Dikey Dilim & Tema/UI İkon Tamamlanması (`Faz 3`)
- **Amaç:** Mevcut "Toy-Crafted Seramik" stilini güçlendiren 2 alternatif sanat önerisini örnek renderla kullanıcı seçimine sunmak; onaylı dikey dilim sonrası eksik kalan mağaza vitrinleri, tema sahneleri (7 emekli SVG yerine tam boyalı `.webp` sahneler veya kataloğun temizlenip yenilenmesi), uygulama ikonu, mağaza görselleri ve tüm UI `lucide-react` ikonlarını 1x/2x standartta Blender/vektör ile tamamlamak (`docs/PROVENANCE.md` güncel).
- **Agent & Model:** Yazar: `art-director` (`inherit`) + `technical-artist` (`inherit`) | Onay: `browser` (`flash`) + kullanıcı dikey dilim onayı.
- **Dokunacağı Dosyalar:** `art-source/**`, `public/themes/**`, `public/assets/3d/**`, `public/icons/**`, `src/ui/GameIcons.tsx`, `docs/PROVENANCE.md`, `docs/ART_BIBLE.md`.
- **Bağımlılık:** Faz 2 tamamlanması ve kullanıcı sanat seçimi + dikey dilim onayı.
- **Kabul Ölçütü:** AAB bütçesi korunur (`<= 18 MB`), `lucide-react` 0'a iner, her varlığın `PROVENANCE.md` kaydı tamdır.
- **Test:** `tokens.test.ts`, görsel önce/sonra karşılaştırma.
- **Geri Alma Yolu:** `git revert <commit>`.

### [P1-3] Ana Menü Sadeleştirme, Tablet/360px Yanıt Verme, `reduced-motion` & Ses/Müzik (`Faz 4`)
- **Amaç:** `UX-001..003`, 44/48px dokunma hedefleri, `safe-area` token birliği, Tablet `768×1024` tahta ölçeklenmesi (`520px+`), `360×640` etiket kesilmeleri, `SettingsModal` stil birleşimi, `vfx.ts` & `LuckyWheelModal` gerçek `prefers-reduced-motion`, `ctx.currentTime` tabanlı müzik zamanlayıcı ve belgeli ses/müzik varlıkları eklemek.
- **Agent & Model:** Yazar: `ux-designer` (`inherit`) + `ui-programmer` (`inherit`) + `audio-director` (`inherit`) | Onay: `browser` (`flash`) + `qa-lead` (`pro`).
- **Dokunacağı Dosyalar:** `src/ui/HomeScreen.tsx`, `src/ui/SettingsModal.tsx`, `src/ui/PlayArena.tsx` *(sıra kilidi)*, `src/render/vfx.ts`, `src/render/audio.ts`, `src/styles/**` *(sıra kilidi)*, `docs/PROVENANCE.md`.
- **Bağımlılık:** `P1-2` ve `P0-5`.
- **Kabul Ölçütü:** Run 0 etkileşim öğesi `<= 7`; tüm butonlar `>= 44px`; `360×640`/`390×844`/`768×1024` taşma/kesilme `0`.
- **Test:** Çoklu viewport `browser` QA + `pnpm test`.
- **Geri Alma Yolu:** `git revert <commit>`.

### [P1-4] Dürüst Gelir Modeli, İsteğe Bağlı Reklam/SSV, Telemetri & Play Uyum (`Faz 5`)
- **Amaç:** Teklif/fiyat/olasılık şeffaflığı (sahte sayaç/indirim sıfır), teklif sıklık sınırı, bot şeffaflığı ve eşleşme iyileştirmesi, gizlilik uyumlu huni olay günlüğü (`telemetry`) + A/B bayrakları ve resmi Google Play Politikası / UMP / Veri Silme doğrulaması.
- **Agent & Model:** Yazar: `economy-designer` (`pro`) + `analytics-engineer` (`inherit`) + `research` (`flash`) | Onay: `qa-lead` (`pro`).
- **Dokunacağı Dosyalar:** `src/systems/storeBundles.ts`, `src/systems/telemetry.ts`, `src/systems/rewardedAds.ts`, `public/privacy.html`, `src/ui/ShopScreen.tsx`.
- **Bağımlılık:** Faz 4.
- **Kabul Ölçütü:** Tüm olasılıklar/fiyatlar açık; bot açıkça etiketli; olay şeması GDPR/Play uyumlu.
- **Test:** Birim testler + manuel Play UMP/gizlilik kontrol listesi.
- **Geri Alma Yolu:** `git revert <commit>`.

### [P1-5] Kod Bölme, Performans Bütçesi & Atıl Varlık Temizliği (`Faz 6`)
- **Amaç:** `App.tsx` (2,036 satır), `PlayArena.tsx` (2,564 satır) ve `src/styles/` (10,421 satır) modüllere bölmek; atıl CSS/PNG/`lucide-react` temizlemek; soğuk açılış, 60 FPS ve AAB bütçesini ölçmek.
- **Agent & Model:** Yazar: `engine-programmer` (`pro`) + `performance-analyst` (`inherit`) | Onay: `lead-programmer` (`pro`).
- **Dokunacağı Dosyalar:** `src/ui/App.tsx`, `src/ui/PlayArena.tsx`, `src/ui/app/**`, `src/ui/arena/**`, `src/styles/**`, `vite.config.ts`, `package.json`.
- **Bağımlılık:** Faz 5.
- **Kabul Ölçütü:** Ana modüller `<= 600` satır hedefli; `lucide-react` bağımlılığı kaldırılmış; CSS boyutu anlamlı düşmüş; `pnpm test` + `pnpm run build` yeşil.
- **Test:** Tam `vitest` + `vite build` + AAB ölçümü + `browser` FPS/bellek kontrolü.
- **Geri Alma Yolu:** `git revert <commit>`.

### [P2-1] Gerçek Cihaz QA, VS Yük Testi & Play Store Yayın Paketi (`Faz 7`)
- **Amaç:** Düşük/orta/üst cihaz matrisi, Play lisans test hesabıyla IAP (satın alma, iptal, bekleyen, geri yükleme, iade), VS yük testi, `versionCode` artırımı, imzalı AAB ve güncel Play Store ASO/ekran görüntüsü paketi (`docs/PLAY_STORE_ASO_AND_LAUNCH.md`).
- **Agent & Model:** Yazar: `release-manager` (`inherit`) + `devops-engineer` (`inherit`) | Onay: `qa-lead` (`pro`) + kullanıcı onayı (Play Console'a yükleme öncesi sorulur).
- **Dokunacağı Dosyalar:** `android/app/build.gradle`, `docs/ANDROID_QA_CHECKLIST.md`, `docs/PLAY_STORE_ASO_AND_LAUNCH.md`, `docs/store-assets/**`.
- **Bağımlılık:** Faz 6.
- **Kabul Ölçütü:** 0 P0/P1 hata; tüm senaryolar gerçek cihazda kanıtlı; imzalı AAB hazır.
- **Test:** Gerçek cihaz + yük testi + son `pnpm test` & `bundleRelease`.
- **Geri Alma Yolu:** Önceki `v1-baseline` etiketi / önceki AAB sürümü.
