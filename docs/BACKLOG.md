# KuboClash — Önceliklendirilmiş İş Listesi (`BACKLOG.md`)

> **Faz 0 Keşif Doğrulaması (2026-12-14):**  
> - `pnpm test` (`vitest run`): **17 dosya / 66 test geçti**  
> - `pnpm run build` (`tsc -b && vite build`): **0 hata**, `dist/assets/index-BJKRgfxa.js` **`555.91 kB`** (`>500 kB` uyarısı var)  
> - `360×640`, `390×844` ve `768×1024` canlı tarayıcı denetimi tamamlandı.

---

## P0 — Yayın Engelleyici Ödeme, Güvenlik ve Veri Kaybı Hataları (Faz 1)

| ID | Dosya / Konum (Doğrulanan) | Sorun | Kabul Ölçütü & Test |
| :--- | :--- | :--- | :--- |
| **P0-1** | `KuboBillingPlugin.java:381-390`, `src/systems/billing.ts:172-205` | `restorePurchases` tüm `PURCHASED` ürünleri (tüketilebilirler dahil) acknowledge ediyor ve yalnız `productIds` döndürüyor; `billing.ts` ise yalnız `oneTimeOnly` ürünleri teslim ediyor. Bekleyen (pending) tüketilebilir ödeme onaylanırsa oyuncu para öder, ürün alamaz. | Açılış ve öne gelişte (`appStateChange`) bekleyen tüm satın almalar (`productId`, `orderId`, `purchaseToken`) sorgulanır, doğrulanıp teslim edilir, ardından consume/acknowledge edilir. |
| **P0-2** | `KuboBillingPlugin.java:310-334` | `consumeAsync` ve `acknowledgePurchase`, JS sunucu doğrulaması ve kalıcı teslimattan **önce** çağrılıyor. Teslimat sırasında hata/kapanma olursa ürün kaybolur. | Sıra: `satın al → sunucu doğrula → ürünü kalıcı kaydet → consume/acknowledge`. Aynı `purchaseToken` iki kez ürün vermez (idempotency). |
| **P0-3** | `server/index.ts:147-180`, `src/systems/billing.ts:201` | İstemci `/api/billing/verify` sonucunu beklemiyor/reddetmiyor; sunucu ise makbuzu bellekteki `Set` ile her zaman `verified: true` kabul ediyor. | Google Play Developer API (`androidpublisher v3`) ile gerçek doğrulama, kullanılan `purchaseToken` / `orderId` kalıcı kaydı, production'da `sandbox` makbuz reddi. |
| **P0-4** | `src/systems/billing.ts:97, 158-169` | Native eklenti bulunamazsa `billing.ts` sessizce `sandbox` moduna düşüp ürünü ücretsiz veriyor. | `Capacitor.isNativePlatform()` üzerinde eklenti yoksa satın alma kesin hata döndürür; `sandbox` yalnız geliştirme build'inde (`import.meta.env.DEV`) çalışır. |
| **P0-5** | `server/index.ts:131-145`, `server/leaderboardStore.ts:207` | `/api/leaderboard/submit` kimliksiz ve hız sınırsız `2.000.000`'a kadar her skoru kabul ediyor; VS rating / profil yazma uçlarında oturum koruması eksik. | Oturum kimliği / HMAC veya token doğrulaması, IP/oyuncu hız sınırı ve sunucu tarafı tutarlılık kontrolü + test. |
| **P0-6** | `src/ui/App.tsx:1105-1127` (`handleBreakPiggyBank` vb.) | `await billing.purchaseBundle(...)` sonrası `breakPiggyBank(profile)` stale `profile` kopyası kullanıyor. | Tüm async satın alma teslimatları `setProfile(prev => ...)` güncel state üzerinden işlenir; ödeme alındıysa ürün kaybolmaz. |
| **P0-7** | `src/systems/kuboPass.ts`, `src/systems/piggyBank.ts`, `src/ui/App.tsx` | Altın Pass ve Altın Kumbara geri yükleme & teslimat senaryoları için özel entegrasyon testi yok. | Altın Pass & Kumbara satın alma, pending onay, geri yükleme ve çift teslimat engeli birim testleri. |
| **P0-8** | `src/ui/App.tsx:1146-1162` (`handleSpinLuckyWheel`) | Şans çarkı ödülü `2750ms` `setTimeout` sonra `setProfile` ile kaydediliyor; uygulama erken kapanırsa ödül kaybolur. | Çevirme başlangıcında ödül kalıcı kaydedilir, animasyon yalnız görsel gösterim yapar. |
| **P0-9** | Genel Edge-Case Taraması | VS kopma/yeniden bağlanma, arka plana alma, Android geri tuşu, internetsiz açılış, cihaz saatini ileri alarak günlük ödül alma hilesi. | Tüm senaryolar doğrulanır ve ilgili guard + testler eklenir. |

---

## P1 — Görsel Taşmalar, İlk 5 Dakika, Blender & Ses (Faz 2–5)

| ID | Ekran / Dosya | Sorun / Hedef | Faz |
| :--- | :--- | :--- | :--- |
| **P1-1** | `ShopScreen.tsx` & `screens.css` (`360×640`) | 2 sütunlu mağaza kartlarında sağ alttaki `İçeriği Gör (5/6)` rozeti sol alttaki `-%46` / `-%45` indirim rozetinin üstüne biniyor; alt başlıklar kesiliyor. | Faz 4 |
| **P1-2** | `VsLobbyScreen.tsx` & `screens.css` (`360×640`) | 1v1 sekmesi `640px` yükseklikte dikey taşıyor; `1.500 PUAN DÜELLOSUNA GİR` ana CTA düğmesi sabit alt barın arkasında kalıyor. | Faz 4 |
| **P1-3** | `HomeScreen.tsx` & `styles.css` (`360×640`, `390×844`, `768×1024`) | Sağ yan raydaki yüzen `ÜCRETSİZ!` ve `-%47` rozetleri üstteki butonun alt kenarına taşıyor; `Buzul Zirv...` ve `Bomba Yağm...` metinleri kesiliyor. | Faz 4 |
| **P1-4** | `PlayArena.tsx`, `levels.ts`, `HomeScreen.tsx` | İlk 5 dakika & FTUE: oynatarak öğreten ilk 60 sn deneyimi, 20 bölüm + lig + görev + Pass ekonomi simülasyonu, adil parça üretimi, ana menü sadeleştirme. | Faz 2 |
| **P1-5** | Blender MCP + `art-source/` + `public/icons/` | Tek sahne standardı (`135°` ışık, `.blend` kaynakları `art-source/` altında): önce 1 blok seti, 1 sandık, 1 lig arması onayı; ardından tüm setler & güçlendirmeler. | Faz 3 |
| **P1-6** | `audio.ts`, `vfx.ts`, `haptics.ts`, `i18n.ts` | Yerleştirme/temizleme/kombo/kazanma/kaybetme ses+animasyon+titreşim uyumu ve tüm dillerde taşma/eksik çeviri denetimi. | Faz 4 |
| **P1-7** | `LuckyWheelModal.tsx`, `ShopScreen.tsx`, `VsLobbyScreen.tsx`, `privacy.html` | Şans çarkı olasılık oranlarının şeffaf gösterimi, sahte indirim/sayaç temizliği, VS bot şeffaflığı, test/prod AdMob ID ayrımı, Play Store politika uyumu. | Faz 5 |

---

## P2 — Performans, Kod Bölme ve Yayın Hazırlığı (Faz 6–7)

| ID | Dosya / Hedef | Açıklama | Faz |
| :--- | :--- | :--- | :--- |
| **P2-1** | `vite.config.ts` & dinamik import | Ana JS parçası şu an **`555.91 kB`** (`>500 kB` uyarısı). Kod bölme ile `< 350 kB` hedefi ve açılış süresi / AAB boyutu ölçümü. | Faz 6 |
| **P2-2** | `App.tsx` (~2.272 satır), `PlayArena.tsx` (~2.937 satır), `styles.css` (~8.100 satır) | Davranış değiştirmeden modüler parçalara ayırma; kullanılmayan bağımlılık ve varlık temizliği. | Faz 6 |
| **P2-3** | Gerçek Android Cihaz QA & Play Console | Play lisans test hesabıyla satın alma, iptal, bekleyen ödeme, geri yükleme doğrulaması; `versionCode` artışı, imzalı AAB, mağaza görselleri. | Faz 7 |
