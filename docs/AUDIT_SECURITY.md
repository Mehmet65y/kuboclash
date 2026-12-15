# KuboClash — Faz 0 Güvenlik, Ödeme ve Hata Denetim Raporu (`AUDIT_SECURITY.md`)

> **Denetim Tarihi:** 2026-12-15 (`overhaul/v2` taban `6494835`)  
> **Sınıflandırma:** Oyun aktif gerçek zamanlı WebSocket 1v1 VS ve çevrimiçi liderlik tablosu çalıştırdığı için çok oyunculu yetki açıkları **P0 (KRİTİK)** kabul edilmiştir. `android/*.jks`, `keystore.properties` ve `.env.production` içerikleri **asla okunmamıştır**.

---

## 0. Belge vs. Kod Çelişki Özeti

- `README.md:17` ve `HANDOFF.md:24` `13 dosya / 42 test` diyor → gerçekte **20 test dosyası / 97 test**.
- `README.md:24` / `HANDOFF.md:3` `f40e17a` diyor → gerçek `HEAD` **`6494835`**, `android/app/build.gradle` `versionCode 8` (`1.0.6`), `package.json` hala `1.0.0`.
- `HANDOFF.md:20` ve `PROJECT_CONTEXT.md:73` `server/data/*.json` commitlenmemeli diyor → ancak `git ls-files server/data/` ile `leaderboard.json` ve `players.json` halen git tarafından izleniyor.
- `PROJECT_CONTEXT.md:59` 20 Macera bölümü diyor → `levels.ts` içinde gerçekten **20** bölüm doğrulandı (`id: 1..20`); ancak `PROJECT_CONTEXT.md:66` `8+11 .jpg` derken `themes.ts` içinde **20 tema (`2` premium + `8` curated + `3` reserve `.webp` + `7` emekli `.svg`)** ve **16 blok seti** var.

---

## 1A. Ödeme & Geri Yükleme (Billing & Restore)

| ID | Bulgu | Durum | Öncelik | Kod Kanıtı |
|---|---|---|---|---|
| **BIL-001** | `restorePurchases` tek seferlik paketleri sunucuya sormadan teslim ediyor; native hata olursa `localStorage['kuboclash_billing_receipts_v1']` yedek makbuzundan doğrudan kilit açıyor. | **AÇIK** | **P0** | `src/systems/billing.ts:272-332`, `src/ui/app/useBillingFlow.ts:129-147` |
| **BIL-002** | Kumbara `< 250` kupa iken `breakPiggyBank` `null` dönüyor ama `handleBreakPiggyBank` / `deliverRestoredPurchases` yine de `finishNativePurchase(..., true)` çağırıp gerçek paralı satın almayı tüketiyor, 0 kupa verip sahte modal gösteriyor. | **AÇIK** | **P0** | `src/systems/piggyBank.ts:32,88-89`, `src/ui/app/useBillingFlow.ts:161-193,313-348` |
| **BIL-003** | Kubo Pass Gold çift satın alma koruması yok (`handlePurchaseKuboPassGoldIap`); `finishNativePurchase` fire-and-forget (`void`); sunucu `verifyWithGooglePlay` yalnız `purchaseState !== 0` bakıyor (`consumptionState`, `purchaseType`, `orderId` yok) ve `restoreCheck: true` ile aynı `playerId`'ye sınırsız `200 restored: true` dönüyor. | **AÇIK** | **P0** | `useBillingFlow.ts:150-194,271-294`, `server/billingVerifier.ts:532-544,690-730`, `src/systems/economy.ts:138` |
| **BIL-004** | `/api/billing/verify` `REQUIRE_SESSION_AUTH` bayrağını yoksayıyor ve istemci `X-Kubo-Session` göndermiyor. Prod web build (`!isNativePlatform`) sandbox ödemeye düşüyor; `VITE_API_URL` boşsa `localStorage['kuboclash_api_url']` okunuyor. | **KISMİ** | **P0** | `server/index.ts:329-331,421-456`, `src/systems/billing.ts:68-85,142-198,235-253,353-363` |
| **BIL-005** | Kalıcı token kaydı (`billing_tokens.json` + Upstash) `save()` sırasında diske/KV'ye hatasız yazılmadan (`void cloudKvSet`) `200 verified` dönüyor ve tüm tokenlar tek Redis anahtarına yazıldığı için yarış/üzerine yazma riski var. | **KISMİ** | **P1** | `server/billingVerifier.ts:214-227,631-647,765-780`, `server/cloudKv.ts:49-70`, `render.yaml:5-17` |
| **BIL-006** | `KuboBillingPlugin.java`: `onBillingServiceDisconnected()` `pendingPurchaseCall`'ı temizlemiyor (satın alma sonsuza dek kilitlenebilir); `onPurchasesUpdated` SKU eşleşmezse `purchases.get(0)` fallback'i alıyor; `restorePurchases` `PENDING` durumunu sessizce yoksayıyor. | **KISMİ** | **P1** | `KuboBillingPlugin.java:93-96,185-193,284-326,425`, `src/systems/billing.ts:206-213` |

### Örnek Sömürü / Kayıp Senaryoları
- **BIL-001 (Bedava Paket):** WebView `localStorage['kuboclash_billing_receipts_v1']` içine `{ playProductId: "com.kuboclash.bundle_starter_champ" }` yazılıp Geri Yükle tetiklenirse `applyBundleEntitlement` sunucuya sormadan tüm paketi açar.
- **BIL-002 (Paralı Ürün Kaybı):** Kumbara 250+ iken ödeme yapılır, uygulama teslimden önce kapanır/silinir ve `allowBackup="false"` nedeniyle sonraki açılışta kupa `120` başlarsa, başlangıç restore akışı `com.kuboclash.piggy_bank` satın almasını `consume` eder ama oyuncuya 0 kupa verir.

---

## 1B. İstemci Otoritesi, Sunucu & Android Güvenliği

| ID | Bulgu | Durum | Öncelik | Kod Kanıtı |
|---|---|---|---|---|
| **SEC-001** | `kuboclash_profile_v1` (`localStorage`) imzasız düz JSON; kupalar, paketler, envanter ve `vsRating`/`vsWins` sınırsız kabul edilip açılışta WS `hello` üzerinden sunucu VS Liderlik tablosuna yazılıyor. | **AÇIK** | **P0** | `src/systems/economy.ts:134,423-499`, `src/ui/App.tsx:482`, `server/matchmaker.ts:262-283`, `server/leaderboardStore.ts:259-282` |
| **SEC-002** | Canlı 1v1 VS skor hilesi: `matchmaker.ts` `maxAllowed = Math.max(5000, elapsedSec * 500 + 3000)` kullanıyor, ancak tüm VS liglerinin `targetScore` değeri `1000..4000 < 5000`. Hamle/tahta simülasyonu yok; maç başlar başlamaz `vs:progress { score: 4000 }` ile anında hileli zafer alınıyor. | **AÇIK** | **P0** | `server/matchmaker.ts:512-590`, `src/systems/vsModes.ts:46-107` |
| **SEC-003** | `/api/session` herhangi bir `playerId` için kanıtsız token basıyor; `REQUIRE_SESSION_AUTH` varsayılanı `false` (`render.yaml`/`docker-compose.yml` `SESSION_SECRET` içermiyor); `/ws` kimliksiz; `/api/leaderboard/submit` `2,000,000`'a kadar her skoru kabul edip kurban oyuncunun adı/ülkesini dahi ezebiliyor. | **AÇIK** | **P0** | `server/index.ts:226-268,329-403,522-538`, `server/sessionAuth.ts:10-68`, `server/leaderboardStore.ts:9,208-257` |
| **SEC-004** | İstemci saati manipülasyonu: `rewardedAds.ts:203` ve `luckyWheel.ts:138` yalnızca tarih eşitsizliğine bakıyor (saati 1 gün geri/ileri almak günlük reklam sınırını ve ücretsiz çarkı sonsuz sıfırlar); `dailyQuests.ts` yalnız geriye dönük saati kısmen engelliyor (ileri sarma serbest). | **KISMİ** | **P1** | `rewardedAds.ts:195-215`, `luckyWheel.ts:133-139`, `potions.ts:104-166`, `economy.ts:504-522`, `dailyQuests.ts:226-301` |
| **SEC-005** | AdMob Test/Prod ayrımı (`resolveAdMobRewardedConfig`) kodda mevcut, ancak (1) `.env.production.example:8` Google **Test** kimliği içeriyor (`.env.production` içeriği okunmadı, **doğrulama gerek**), (2) AdMob sunucu tarafı doğrulama (SSV) yok, (3) prod web build sandbox reklam ödülü veriyor. | **KISMİ** | **P1** | `src/systems/rewardedAds.ts:41-84,234-332`, `.env.production.example:8` |
| **SEC-006** | Ağ sertleştirme: `'Access-Control-Allow-Origin': '*'`; `http.createServer` içinde `new URL` dış `try/catch`'siz; WS sunucusunda `maxPayload`, Origin kontrolü ve mesaj hız sınırı yok; `getClientIp` sahtelenebilir `xff[0]` okuyor. | **KISMİ** | **P1** | `server/index.ts:42-88,171-180,522-538`, `server/sessionAuth.ts:345-355` |
| **SEC-007** | **Yayın Anahtarı & Gizli Dosya Rotasyon Riski:** `.gitignore` (`:14-23`) `.jks`, `keystore.properties`, `.env.production` dosyalarını git dışında tutuyor ve `git ls-files` temiz. **Ancak** üst klasörde `C:\Users\Furka\.gemini\antigravity\scratch\KuboClash-PlayStore-Hazir.zip` içinde `YEDEK_KEYSTORE/keystore.properties` ve `YEDEK_KEYSTORE/kuboclash-upload.jks` düz halde bulundu. | **KISMİ** | **P1** | `.gitignore:14-23`, `KuboClash-PlayStore-Hazir.zip` içeriği (dosya adı/varlığı doğrulandı) |
| **SEC-008** | Android sertleştirme: `allowBackup="false"`, `minifyEnabled true`, `shrinkResources true`, `androidScheme: 'https'`, `sourcemap: false` iyi durumda; ancak `proguard-rules.pro:29-42` fazla geniş `-keep` kuralları içeriyor ve `server/data/*.json` git-tracked. | **KISMİ** | **P2** | `AndroidManifest.xml`, `build.gradle:37-42`, `proguard-rules.pro:29-42`, `capacitor.config.json` |

> **Upload Key Rotasyonu Değerlendirmesi (SEC-007):** `KuboClash-PlayStore-Hazir.zip` veya `.env.production` dosyaları yalnızca kendi yerel diskinde kaldıysa acil değil; **ancak herhangi bir bulut sürücüsü (OneDrive), sohbet eki veya harici paylaşım üzerinden dışarı çıktıysa** Google Play Console üzerinden *Upload Key Reset (Yükleme Anahtarı Sıfırlama)* başlatılmalı ve `.env.production` içindeki `SESSION_SECRET`, Upstash Redis token ve Play Service Account anahtarı mutlaka yenilenmelidir.

---

## 1C. Genel Hata Avı

| ID | Bulgu | Durum | Öncelik | Kod Kanıtı |
|---|---|---|---|---|
| **BUG-001** | Canlı VS hızlı eşleşmede `matchId` `'pending'` → gerçek ID'ye geçerken `<PlayArena key>` değişiyor ve bileşen unmount/remount olup oyuncuyu fazladan **850ms** donduruyor (`startedAt` sunucuda akarken). | **AÇIK** | **P0** | `src/ui/App.tsx:370-384,1683`, `src/ui/PlayArena.tsx:550-588` |
| **BUG-002** | Canlı VS'te anlık WS kopmasında sunucu hemen forfeit veriyor (grace period yok), `PlayArena.tsx` `connection` event'ini işlemiyor ve ekran `'playing'` içinde asılı kalıyor; ayrıca `App.tsx:482` her `profile` değişiminde `multiplayer.connect()` tetikleyip `hello` fırtınası yaratıyor. | **AÇIK** | **P0** | `server/matchmaker.ts:229-231`, `PlayArena.tsx:672-742`, `App.tsx:482`, `multiplayer.ts:143-181` |
| **BUG-003** | Bayat `profile` closure'ı: mağaza/yetenek harcamaları `updateProfile(prev => ...)` dışında kontrol edildiği için çift dokunuşta `trophies` negatife düşebilir; `handleClaimClubChest` / Pass handlers doğrudan `setProfile(working)` ile eşzamanlı WS güncellemelerini ezebilir. | **KISMİ** | **P1** | `src/ui/App.tsx:723-820,880-903,1012-1068` |
| **BUG-004** | Çark ödülü artık hemen kaydediliyor (`App.tsx:1087`), **ancak** `2750ms` `RewardRevealModal` zamanlayıcısı modal kapanınca/geri tuşuyla iptal edilmiyor ve oyun tahtasının üzerinde açılabiliyor. | **KISMİ** | **P2** | `src/ui/App.tsx:555-558,1086-1104`, `LuckyWheelModal.tsx:165` |
| **BUG-005** | Çoklu dokunuş: 2. parmak dokununca `lostpointercapture` `pointerId` kontrolü yapmadığı için 1. parmağın sürüklemesini iptal ediyor; sürüklerken `reroll` basılabiliyor; `dragOverlay` yalnız `X` kırpıp `Y` kırpmıyor. | **AÇIK** | **P2** | `PlayArena.tsx:884-904,1365-1424,1488-1518,2246-2257` |
| **BUG-006** | Android donanım Geri tuşu Ayarlar içindeki "Sıfırlamayı Onayla" penceresini kapatmak yerine tüm Ayarlar modalını kapatıyor; oyun içi `restockAbility` alt penceresini atlayıp Pause açıyor. | **KISMİ** | **P2** | `App.tsx:534-604`, `SettingsModal.tsx:72-84`, `PlayArena.tsx:1561-1573` |
| **BUG-007** | Günlük Turnuva (`syncDailyTournamentState`) 2. günün skoru varsa talep edilmemiş 1. gün ödülünü üzerine yazarak siliyor; haftalık/sezon sıfırlamaları yalnız `loadProfile()` içinde çalışıyor (uygulama açıkken gece yarısı geçişini kaçırır). | **KISMİ** | **P2** | `dailyTournament.ts:165-185`, `economy.ts:504-528` |
| **BUG-008** | Uzun oturum bellek/RAF sızıntısı ve offscreen temizliği **koddaki önlemlerle kontrol altında**, ancak çevrimdışı açılışta `MAX_RECONNECT_ATTEMPTS` dolduktan sonra `online` event listener ile otomatik yeniden bağlanma eksik. | **KISMİ** | **P2** | `multiplayer.ts:222-243`, `BoardCanvas.tsx:275-334`, `vfx.ts:1270-1366` |
