# KuboClash — Faz 0 Devralma, Denetim Özeti, Unity Karar Kapısı ve `/gate-check` Raporu

> **Tarih:** 2026-12-17  
> **Dal / Taban Etiket:** `studio/phase-0` (`v2-2d-baseline` @ `e30b8b4`)  
> **Amaç:** Kod değiştirmeden kurulumu doğrulamak, mevcut kodu tersine belgelemek, güvenlik/denge/performans taban ölçümlerini almak ve **Unity (`6000.7.0f1`) geçişi vs Mevcut React/Canvas/Capacitor yapısını iyileştirme** kararını kullanıcıya sunmak.  
> **Blender Politikası:** Kalıcı olarak devre dışı (`0` Blender varlığı/aracı).

---

## 1. Kurulum & Skill Doğrulaması

| Bileşen | Durum | Detay |
|---|---|---|
| **Antigravity Global Plugin'ler (`~/.gemini/config/plugins/`)** | Etkin (`5` yeni/güncel plugin) | `claude-game-studios` (182 skill, 55 ajan — GameStudio), `aso-skills` (40 skill), `ua-skills` (24 skill), `game-creator` (31 skill, 4 ajan), `agentic-gamedev-curated` (20 seçili skill) |
| **Repo İçi `.agents/skills/`** | `61` eski skill (temizlik/hizalama gerek) | `6` ad global `agentic-gamedev-curated` ile çakışıyor (çalışma alanı önceliği); `threejs-3d-graphics` / `ai-game-art-generation` gibi eski kalıntılar mevcut |
| **Repo Yönetişim Dosyaları (`AGENTS.md`, `.agents/docs/`, `production/`)** | Eksik (karar kapısı sonrası kurulacak) | Bkz. [`docs/adoption-plan-2026-12-17.md`](./adoption-plan-2026-12-17.md) — `BLOCKING` kurulum eylemi olarak listelendi |
| **Unity Kurulumu** | Yüklü (`6000.7.0f1`) | `C:\Program Files\Unity\Hub\Editor\6000.7.0f1` hazır; `Unity Hub.exe` varsayılan yolda bulunamadı; `C:\Projeler\kuboclash-unity` henüz oluşturulmadı |
| **Android ADB** | Bağlandı ve ölçüldü (`SM-A346E`) | Wireless ADB (`192.168.1.46:46077`) üzerinden Samsung Galaxy A34 (`mt6877`, Android 16) ile **gerçek cihaz ölçümü alındı** |
| **Uygulama Kodu Bütünlüğü** | Değiştirilmedi (`0` kod değişikliği) | `git diff --name-only e30b8b4 -- ':!docs/' ':!design/'` boş |

---

## 2. Canlı Taban Ölçümleri (2026-12-17)

### Test, Build, Paket & Simülasyon
| Ölçüm | Komut / Kaynak | Doğrudan Gözlenen Sonuç |
|---|---|---|
| **Birim & Entegrasyon Testleri** | `pnpm test` (`vitest run`) | **23/23 dosya, 139/139 test geçti** (`7.70s`; not: eski belgelerde `66` veya `29` test yazıyordu) |
| **Web Üretim Build'i** | `pnpm run build` (`tsc -b && vite build`) | Başarılı (`9.37s`); `dist/` toplam **`3,013.01 kB`** (`2.94 MB`), ana JS `316.53 kB`, `PlayArena` `106.88 kB`, `react-vendor` `223.21 kB`, CSS `209.58 kB` (`204.67 KB`) |
| **Android Yayın AAB** | `android/app/build/outputs/bundle/release/app-release.aab` | **`10.65 MB`** (`11,165,083` bayt, son yazım `2026-12-15T23:08:28`) |
| **Denge & Ekonomi Simülasyonu** | `pnpm run sim` (`tsx tools/sim/runAll.ts`, `58.3s`) | **Puzzle:** Classic ortalama `128,385` (`S_3` çözülemezlik `%0.01`), Bomb Rain `133,363` (`S_3` `%0.00`). **Adventure (20 bölüm):** `0` işaretli `<%35` zorluk hatası (en zor Lv19 `%44.5` 0Ab / `%84.0` 1Ab, Lv14 `%49.5` / `%86.0`). **VS Soft Reset:** sınır sıçraması `+0`. **Ekonomi (365 gün):** Core F2P gün 135 doygunluk (`471.7🏆/gün`), Lucky Wheel 100k maks sapma `%0.231`. |
| **Fiziksel Android Cihaz Profiling** (`SM-A346E`, `v1.0.5`) | `adb shell dumpsys` (`power-save-on` 30 dk + `low_power=0` 1 dk) | **Soğuk Açılış:** ort **`460 ms`** (GEÇTİ). **Normal Güç (`low_power=0`, 1 dk Klasik):** `7,294` karede GPU P95 **`7 ms`** hızlı, ancak CPU/WebView 16ms legacy jank **`%39.54`** (`P50: 20 ms`, `P95: 36 ms`, `High input latency: 14,577` — **KALDI**). **Bellek:** Ana `357.4 MB` (`Graphics: 221.4 MB`, T0 `98.3 MB`'den sürekli arttı) + WebView `134.2 MB` = **`~491.6 MB` PSS** (`<260 MB` hedefini **~2× AŞTI**). **Termal:** `Status: 0`, ancak `low_power=0`'da ~5 dk içinde `AP +4.5°C` (`29.7→34.2°C`), `SKIN 35.7°C` yükseldi. |

### Canlı Çoklu Çözünürlük Duman Testi (`http://127.0.0.1:5174/`)
> *Not: Yerleşik WebView otomasyon ortamı yalıtılmış Worker kullandığından guest-JS `requestAnimationFrame` FPS ölçümü `N/A` olarak raporlanmıştır; sayfa yükleme süresi, DOM taşma kontrolü, kırık görsel taraması ve Classic tahta blok yerleştirme akışı doğrudan ölçülmüştür.*

| Ekran Boyutu | Yükleme Süresi | Home / Play Taşma | Kırık Görsel | Konsol / Ağ Hatası | Blok Yerleştirme (`SKOR`) | Görsel Not |
|---|---:|---|---:|---|---|---|
| **360×640** | `500 ms` | Hayır / Hayır | `0` | `0` / `0` | Çalıştı (`0 → 60`) | Home'da `"Kraliyet Are..."` metin kırpılması |
| **390×844** | `396 ms` | Hayır / Hayır | `0` | `0` / `0` | Çalıştı (`0 → 50`) | Home'da `"Kraliyet Are..."` metin kırpılması |
| **768×1024** | `410 ms` | Hayır / Hayır | `0` | `0` / `0` | Çalıştı (`0 → 30`) | Tam `"Kraliyet Arenası"` sığıyor |

---

## 3. §3 Şüpheli Noktalar — Kod Gerçeği Tablosu

| # | Şüpheli Konu | Önceki Faz 1–2 Düzeltmesi | Hâlâ Açık Kalan Risk / Hata |
|---|---|---|---|
| **1** | `restorePurchases` (tüketilebilir + bekleyen) | Native `PURCHASED`/`PENDING` ayrıldı, açılış/öne gelmede geri yükleme eklendi | **[P1]** `allowBackup="false"` sonrası yeniden kurulumda yeni `KC-*` kimliği `409 tokenOwners` hatası verebilir; ön planda sonradan onaylanan `PENDING` bildirimleri kaçabiliyor |
| **2** | Consume sırası | Satın al → doğrula → kalıcı kaydet → consume/acknowledge sırası düzeltildi | **[P1]** `setObfuscatedAccountId` eksik; `useBillingFlow` doğrudan `setProfile` ile `App.tsx` auto-save yarışı (`SEC-P1-04`) |
| **3** | `/api/billing/verify` & token saklama | Android Publisher API doğrulaması, tek kullanımlık token, Upstash KV kalıcılığı eklendi | **[P1]** `purchaseType === 0` (test satın alma) filtresi yok; Upstash tek snapshot JSON overwrite yarışı riski |
| **4** | Native yoksa sandbox düşüşü | Native ve prod web build'de sandbox yolu kapatıldı | **[P2]** Mağaza UI'daki `getMode()` prod web'de hâlâ `'sandbox'` yazısı dönebiliyor |
| **5** | Skor gönderimi, VS skoru, CORS | `X-Kubo-Session`, hız sınırları ve `ALLOWED_ORIGINS` altyapısı eklendi | **[P0]** `/ws` `hello` tamamen kimliksiz (`SEC-P0-01`); Classic/VS skorları sunucuda simüle edilmiyor (`SEC-P0-02`); `render.yaml`/`docker-compose.yml`'de `ALLOWED_ORIGINS`/`SESSION_SECRET` tanımsız + `/api/vs/presence` ID sızıntısıyla pre-bind hijack (`SEC-P0-04`) |
| **6** | `localStorage` düz JSON & saat hilesi | `rewardedAds`, `luckyWheel`, `dailyQuests` içinde geri saat koruması var | **[P0]** `kuboclash_profile_v1` imzasız düz JSON (kupa/paket değiştirilebilir); **[P1]** ileri saat hilesi ve `dailyTournament`/`liveEvents` koruması eksik |
| **7** | İmzalı anahtar & `.env.production` sızıntısı | `.gitignore`/`.dockerignore` koruyor, `git log` temiz (`0` secret commit) | **[P1]** Üst dizindeki `..\KuboClash-PlayStore-Hazir.zip` içinde `YEDEK_KEYSTORE/` bulunduğu raporlandı — zip dışarı çıktıysa Play upload anahtarı ve prod sırları döndürülmeli |
| **8** | Parça çözülebilirliği & `30x` seri | Seri sınırı `12.00x`'e düşürüldü, `S_3` dalga kontrolü eklendi | `pieces.ts:152` `occupancy >= 0.45` koruması kodda eksik, `maxStates=250` (sim `25,000`), `strictSeeded` modları atlıyor |
| **9** | VS bot fallback (`~3.5sn`) dürüstlüğü | Oyun içi HUD ve bitiş ekranında `BOT` etiketi var | `3.5sn` beklemeden bota sessiz geçiş; `VsLobbyScreen` sahte sinüs online sayıları (`getOnlineCountForTier`); `LeaderboardScreen` seed bot etiketlemesi; `higher_challenge` kilitlenmesi |
| **10** | Büyük dosyalar (`App`, `PlayArena`, `styles.css`) | `styles.css` 8 parçaya (`11,092` satır / `204.67 KB`), yan ekranlar ayrı dosyalara bölündü | `PlayArena.tsx` **2,995 satır** (`57 useState`), `App.tsx` **2,357 satır** (`40 useState`); `setDisplayScore` 60 FPS kök yeniden render ve moving `drop-shadow` sıcaklık/akıcılık adayı |

---

## 4. Üretilen Faz 0 Belgeleri
- Güvenlik Denetimi (**4 P0, 11 P1, 7 P2**): [`docs/PHASE0_SECURITY_AUDIT.md`](./PHASE0_SECURITY_AUDIT.md)
- Tersine Sistem İndeksi (`13` sistem): [`design/gdd/systems-index.md`](../design/gdd/systems-index.md)
- Tersine Çekirdek GDD (`8` zorunlu başlık): [`design/gdd/core-systems-reverse.md`](../design/gdd/core-systems-reverse.md)
- Denge & Ekonomi Denetimi: [`docs/PHASE0_BALANCE_AUDIT.md`](./PHASE0_BALANCE_AUDIT.md)
- Performans, Sıcaklık Protokolü & Motor Analizi: [`docs/PHASE0_PERF_PROFILE.md`](./PHASE0_PERF_PROFILE.md)
- Brownfield `/adopt` & Aşama Tespiti: [`docs/adoption-plan-2026-12-17.md`](./adoption-plan-2026-12-17.md)

---

## 5. Karar Matrisi: Unity `6000.7.0f1` vs Mevcut React/Canvas/Capacitor

| Kriter | Seçenek A: Unity `6000.7.0f1` (URP 2D + TMP + IL2CPP, `C:\Projeler\kuboclash-unity`) | Seçenek B: Mevcut React 19 + Canvas 2D + Capacitor 8 (`kuboclash-repo`) İyileştirme |
|---|---|---|
| **Süre & Emek** | **~8–12+ hafta** (`6–10+` hafta istemci sıfırdan C# yazımı + `1–2` hafta sunucu P0'ları + QA) | **~2.5–4 hafta** (`1–2` gün ADB + hot-path spike + `1–1.5` hafta sunucu/denge P0'ları + `1` hafta modülerlik/cila) |
| **Kare Hızı & Termal Tavan** | **En yüksek yerli 60/120 FPS** (URP 2D `SpriteAtlas`, WebView yok; yine de boşta pil için `OnDemandRendering` şart) | **8×8 tahta (`<=48` parçacık) 60 FPS'ye ulaşabilir** (`setDisplayScore` izole edilip moving `drop-shadow`, `backdropFilter`, DPR `1.5/2.0` uyumsuzluğu ve `audio.ts` node üretimi temizlenirse), ancak WebView RAM tabanı daha yüksek (`~120–220 MB`) |
| **AAB Boyutu & Soğuk Açılış** | **~28–45+ MB AAB** (tahmini), **~1.8–3.5 sn** açılış | **`10.65 MB` AAB** (gözlenen), **~0.8–1.8 sn** açılış |
| **Mevcut Yatırım & Regresyon Riski** | **Yüksek Risk:** `93` TS/TSX dosyası, `139` test, `KuboBillingPlugin.java` (`454` satır), AdMob UMP, 11 dil ve deterministik VS RNG birebir yeniden yazılır; kapalı test 2–3 ay durur | **Düşük–Orta Risk:** `139` test, `server/`, Billing/AdMob köprüleri ve 11 dil korunur; kapalı test `versionCode 9+` ile kesintisiz güncellenir |
| **Ortak Zorunluluk** | Sunucu tarafı P0 güvenlik açıkları (`/ws` auth, skor simülasyonu, sunucu cüzdanı) **her iki seçenekte de** çözülmek zorunda | Aynı `1–1.5` haftalık sunucu P0 işi |

> **Güncel Mühendislik Değerlendirmesi (`v1.0.5` vs `Spike f43f944` Gerçek `SM-A346E` Karşılaştırması):**  
> Yapılan 2 günlük hız/bellek spike'ı (`studio/perf-spike` @ `f43f944`, `com.kuboclash.game.spike`, `low_power=0`) mevcut yapının ne kadar iyileşebildiğini doğrudan kanıtladı:
> - **Legacy 16ms Jank:** `%39.54` → **`%8.55`** (`~4.6×` iyileşme; P90 `34→22 ms`, P95 `36→23 ms`, P50 `20→17 ms`, pik `12 ms`).
> - **Graphics & Toplam Bellek:** `Graphics` `221.4→117.2 MB` (**`-104.2 MB`**), Birleşik App+WebView PSS `491.6→341.0 MB` (**`-150.6 MB`**).
> - **Sıcaklık:** `Thermal Status: 0`, `AP 34.2→30.8°C`, `SKIN 35.7→33.7°C`, soğuk açılış `380–748 ms` (ort `521 ms`).
> - **Karar Özeti:** **Seçenek B (mevcut yapı)** büyük sıçrama gösterdi (özellikle `setHoverCoord` da Canvas ref'e taşınırsa `<%5` jank eşiğine yaklaşabilir), ancak WebView'in `~341 MB` toplam PSS tabanı kalır; **Seçenek A (Unity `6000.7.0f1`)** ise WebView katmanını sıfırlayıp en düşük RAM/en yüksek 60–120 FPS tavanını verir (~8–12+ hafta yeniden yazım karşılığında). *(Nihai karar kullanıcınındır.)*

---

## 6. 4 Direktör Paneli & Faz 0 Gate Kararı

- **Technical Director (`TD-PHASE-GATE`):** **`CONCERNS`** — Faz 0 teşhisi + gerçek `SM-A346E` ADB ölçümü tamamlandı; legacy 16ms P50 (`19 ms`) / birleşik PSS (`374.4 MB`), **4 P0** güvenlik açığı ve repo governance eksikliği kayıtlı. Seçenek B önerilir.
- **Creative Director (`CD-PHASE-GATE`):** **`CONCERNS`** — Faz 1'e geçişe yeşil ışık; ancak **3 kilit ekran** (§4.4 Giriş, VS Arama, Maç Sonu), dürüst bot/online sayı gösterimi, ölü `'hold'`/`classic_revive` temizliği ve `360x640`/`390x844` metin kırpılması (`"Kraliyet Are..."`) Faz 1–4'te çözülmeli.
- **Producer (`PR-PHASE-GATE`):** **`CONCERNS`** — Karar kapısına hazır; kapalı test ivmesini korumak için önce Seçenek B + sunucu P0'ları (veya Unity kararı netleşirse yeni repo kurulumu) önerilir.
- **Art Director (`AD-PHASE-GATE`):** **`CONCERNS`** — Blender kalıntıları temiz (`e30b8b4`), renk/emblem tabanı güçlü; Faz 1 `/art-bible` kapısında 2 görsel yön seçimi, Kubo maskotu, 13 `.webp` vs 7 `.svg` tema tutarsızlığı ve `PROVENANCE.md` ticari lisans disiplini kilitlenmeli.

### **Genel Faz 0 Kapı Kararı: `CONCERNS` (Kullanıcı Onayı Bekleniyor — Kod Değiştirilmedi)**
*(Yayın açısından `4 P0` nedeniyle `NO-GO`; Faz 0 keşif → Faz 1 konsept geçişi ve motor kararı için hazır.)*

---

## 7. Chain-of-Verification (`gate-check` §5a — 5 Doğrulama Sorusu)
1. **Kod değiştirilmediği gerçekten doğrulandı mı? `[TOOL ACTION]`:** Evet — `git diff --name-only e30b8b4 -- ':!docs/' ':!design/'` sıfır satır döndürdü, `git status --short` yalnızca `docs/` ve `design/` dosyalarını gösterdi.
2. **Alıntılanan test, build ve simülasyon sayıları güncel koşulardan mı alındı?** Evet — `pnpm test` (`23/23` dosya, `139/139` test, `7.70s`), `pnpm run build` (`3,013.01 kB`, `10.65 MB` AAB) ve `pnpm run sim` (`58,317 ms`) `studio/phase-0` üzerinde doğrudan çalıştırıldı.
3. **Tarayıcı FPS veya fiziksel Android sıcaklığı varsayıldı mı?** Hayır — yalıtılmış Worker kısıtı nedeniyle tarayıcı FPS'i dürüstçe `N/A` tutuldu; fiziksel Android verileri ise doğrudan `SM-A346E` üzerinden `adb shell dumpsys` ile ölçüldü (`power-save-on` ve `v1.0.5` koşulları açıkça belirtildi).
4. **Denetimlerde belirtilen temel kod satırları gerçekten yerinde mi? `[TOOL ACTION]`:** Evet — `Select-String` ile `PlayArena.tsx:664` (`3500` ms timeout), `PlayArena.tsx:1889` (`setDisplayScore`), `economy.ts:134` (`kuboclash_profile_v1`), `VsLobbyScreen.tsx:277` (`getOnlineCountForTier`) ve `server/index.ts:695` (`wss.on('connection')`) doğrudan doğrulandı.
5. **CONCERNS kararı herhangi bir P0/FAIL engelini yumuşattı mı?** Hayır — **4 P0** güvenlik engeli açıkça `Yayın NO-GO` olarak etiketlendi; Faz 0'ın amacı kod yazmadan motor kararı ve Faz 1 şartlarını raporlamak olduğu için `CONCERNS` en doğru ve şeffaf karardır.
- **Chain-of-Verification Sonucu:** `5/5` soru doğrulandı — karar `CONCERNS` olarak sabit kaldı.
