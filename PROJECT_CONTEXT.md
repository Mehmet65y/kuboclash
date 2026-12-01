# KuboClash — Project Context & Handoff Guide

> **Yeni bilgisayarda (masaüstünde) Antigravity ajanına ilk mesaj olarak şunu yaz:**
> *"PROJECT_CONTEXT.md ve docs/game_design_and_architecture.md dosyalarını oku. KuboClash projesine kaldığımız yerden devam edelim."*

---

## 1. Proje Özeti
- **Oyun Adı:** KuboClash (`com.kuboclash.game`)
- **Tür:** Rekabetçi 8×8 Blok Bulmaca & 1v1 VS Mobil Oyun (Block Blast! referanslı, özgünleştirilmiş)
- **Teknoloji Yığını:** Vite 6 + React 19 + TypeScript 5.8 + HTML5 Canvas (60 FPS) + Node.js HTTP/WebSocket (`ws` + `tsx`) + Vitest + Capacitor 8 (Android native)
- **Mevcut Durum:** **Faz 1 + Faz 2 (WebSocket Çok Oyunculu Backend) + Tasarım A (Toy-Crafted Arcade — Tüm Ekranlar) + Faz 3 (Google Play Billing, Opsiyonel Ödüllü Reklam, Android Release İmzalama & Play Store Rehberi)** tamamlandı ve doğrulandı (`pnpm.cmd test` 15/15 geçiyor, `pnpm.cmd run build` & `cap sync android` temiz).

---

## 2. Masaüstünde Hızlı Kurulum

### Gereksinimler
- Node.js (v20+ / v22+ / v26+)
- `pnpm` (`npm install -g pnpm` — Windows PowerShell ExecutionPolicy kısıtı varsa `pnpm.cmd` ve `npm.cmd` kullanın)
- Android derlemesi için isteğe bağlı: Android Studio (bundled JBR + Android SDK)

### Çalıştırma Komutları
```powershell
cd kuboclash
pnpm.cmd install       # (veya npx.cmd --yes pnpm install --config.minimum-release-age=0)
npm.cmd test           # 11 birim testi (engine + leaderboardStore)
npm.cmd run server     # Çok oyunculu HTTP/WebSocket sunucusu (127.0.0.1:8787)
npm.cmd dev            # http://127.0.0.1:5174/
npm.cmd build          # TypeScript + production build
pnpm.cmd run android:sync   # dist -> Android projesi senkronizasyonu
pnpm.cmd run android:open   # Android Studio'da aç
```

*(Opsiyonel) Eğer bu bilgisayarda `Understand-Anything` Antigravity eklentisini ve onun kod analiz agent'larını da kullanmak istersen, masaüstündeki ajana `Understand-Anything` eklentisini global `~/.gemini/config/plugins/understand-anything` altına kurmasını söyleyebilirsin — ancak KuboClash'ı geliştirmek/çalıştırmak için zorunlu değildir.*

---

## 3. Kesinleşmiş Kullanıcı Tasarım Kuralları (Bozulmamalı!)

Aşağıdaki kararlar kullanıcı geri bildirimleriyle tek tek kilitlenmiştir; yeni özellik eklerken bunlara sadık kalınmalıdır:

1. **AI / Dark-Glass Görünümü Yasak & Göz Alan Beyaz Yasak:**
   - Karanlık neon SaaS/AI glassmorphism görünümü kullanılmaz.
   - Çok parlak saf beyaz (`#FFFFFF`) kart arka planları da kullanılmaz.
   - Tüm arayüz kartları göz yormayan **mat taş/slate-stone** yüzey (`#DCE6F7 -> #C7D6EE`), belirgin koyu lacivert metin (`#111E42` / `#3A4F7A`), parlak 3D dokunsal butonlar, 4 yüzeyli eğimli (beveled) 3D bloklar ve sıfır OS emojisi (tüm ikonlar özel vektör `GameIcons.tsx` / `drawBlock.ts`) ile tasarlanmıştır.
2. **Tema Görünürlüğü Kuralı:**
   - Seçili/kuşanılan görsel tema arka planları ve atmosferik parçacıklar **SADECE oyun oynarken** (`Klasik`, `Macera`, `1v1 VS`, `Canlı Tema Denemesi`) aktif olur.
   - Herhangi bir moda girilmediyse (Ana Sayfa, Mağaza, 1v1 Lobi, Sıralama, Profil) arka plan oyunun imzası olan **Kraliyet Mavisi (Royal Blue)** temada kalır.
3. **Ana Sayfa "Aktif Arena / Temalar →" Yönlendirmesi:**
   - Ana sayfadaki tema değiştirme kartına/butonuna tıklayınca doğrudan **Mağaza → Temalar** sekmesine açılır (Paketler sekmesine değil).
4. **Mağaza Yapısı (`Paketler`, `Temalar`, `Bloklar`, `Yetenek`):**
   - Sekme adı `TL Paketler` yerine **`Paketler`** olarak değiştirilmiştir.
   - Erişilebilir TL fiyatlı bundle paketler (`₺24,99`–`₺119,99`) tıklanınca içeriğini detaylı gösteren **Paket İnceleme Modalı** açar.
   - `Temalar` sekmesinde her tema paketine tıklayınca canlı önizleme görünür ve kullanıcı satın almadan önce **`Canlı Dene` (Test-Drive)** ile oynayarak karar verebilir.
   - Tüm kategorilerdeki ikonlar özel 3D/vektör oyun ikonlarıdır.
5. **1v1 VS Modu & Matematik:**
   - Hedef puan seçimi (`1.000 / 1.500 / 2.500 / 4.000 Puan`), her hedef puanda canlı çevrim içi oyuncu sayısı, lig/puan aralığı seçimi (`Kendi Ligim`, `Tüm Oyuncular`, `Üst Lig Meydan Okuma +%25 Kupa`), açık oda listesi (`1/2 Oyuncu`), özel oda oluşturma (`KC-XXXX`) ve arkadaş davet etme mevcuttur.
   - 4 kademeli hız çarpanı (`1.8×`–`3.0×`), kaybedene ilerleme oranına göre teselli kupası, adil oyun için ortak deterministik seed ve VS modunda yeteneklerin kapalı olması kuralı vardır.
   - Hem maç içindeyken hem de maçı kazanınca/kaybedince kullanıcıya **`Devam Et` / `Ayrıl`** seçeneği sunulur.
6. **Sıralama & Profil Başarımları:**
   - Sıralama ekranında tam **3 sekme** vardır: `Haftalık`, `Global`, `VS Ligi` (**`TR` sekmesi kullanıcı isteğiyle kaldırılmıştır, geri eklenmemelidir**).
   - Haftalık 1. olan oyuncuya özel **Altın İmparatorluk (`golden-empire`)** teması + art arda haftalık 1. olma serilerine göre (1×, 2×, 3×) koleksiyon taçları ve özel başarımlar kazanılır.
   - Profil modalında (`Profil`, `Taçlar`, `Başarımlar`) oyuncular kazandıkları taç ve başarımlardan **3 tanesini profil vitrinine** sabitleyebilir.
7. **Mobil Ergonomi & Android:**
   - Pointer capture, parmak altı görüş için dokunmatik kaldırma (touch lift offset), hücre snap anında haptik geri bildirim (`@capacitor/haptics` + Web Vibration fallback), Android StatusBar ve donanım geri tuşu desteği (`mobilePlatform.ts`), portre kilitli `AndroidManifest.xml` ve `safe-area-inset` uyumu mevcuttur.

---

## 4. Dosya Haritası

### Oyun Motoru (`src/engine/`)
- `types.ts` — Tahta, parça, özel blok (`bomb`, `ice`, `prism`), skor ve VS tipleri
- `rng.ts` — 1v1 ortak seed için deterministik Mulberry32 PRNG
- `pieces.ts` — Adil çözülebilir tepsi üretici, strictSeeded VS çekimi, 90° döndürme
- `board.ts` — 8×8 ızgara, eşzamanlı satır/sütun temizleme, Bomba 3×3, 2 aşamalı Buz, Prizma renk zinciri
- `scoring.ts` — Kombo/seri/all-clear puanlama, 4 kademeli VS hız çarpanı, +%25 meydan okuma bonusu, 5 Lig
- `__tests__/engine.test.ts` — 9 otomatik motor testi

### Sistemler (`src/systems/`)
- `themes.ts` — 8 görsel tema paketi (`public/themes/`: 6 boyama JPG + 2 detaylı vektör SVG) + 7 blok görünümü (`classic`, `crystal`, `pixel`, `emerald`, `magma`, `gold`, `galaxy`)
- `storeBundles.ts` — 6 erişilebilir TL paket (Google Play Product ID'leri `com.kuboclash.*` tanımlı)
- `billing.ts` — Google Play Billing v7+ Capacitor köprüsü, satın alımları geri yükleme (`restorePurchases`) ve web sandbox modu
- `rewardedAds.ts` — Günlük 3 hakla sınırlı, tamamen isteğe bağlı ödüllü video (`AdMob` köprüsü + web önizleme modu, zorunlu geçiş reklamı yok)
- `vsModes.ts` — Hedef puan kademeleri, çevrim içi sayaçlar, MMR aralıkları, açık/özel oda sistemi
- `achievements.ts` — 6 koleksiyon tacı + 10 özel başarım + 3 slotlu vitrin
- `economy.ts` — `localStorage` (`kuboclash_profile_v1`), Pazar 23:59 UTC+3 haftalık sıfırlama & seri ödülleri, dengeli kupa ekonomisi
- `leaderboard.ts` — `Haftalık`, `Global`, `VS Ligi` liderlik tabloları
- `levels.ts` — 8 aşamalı Macera modu bölümü
- `vsBot.ts` — Aynı deterministik seed ile oynayan canlı 1v1 yapay zeka rakibi
- `haptics.ts` & `mobilePlatform.ts` — Capacitor Haptics, StatusBar, Android geri tuşu
- `__tests__/monetization.test.ts` — 4 otomatik Billing, ödüllü reklam ve tema varlık doğrulama testi

### Çok Oyunculu Sunucu & Bulut Yayını (`server/`, `deploy/`, `docs/`)
- `server/index.ts` — Node HTTP (`/api/health`, `/api/vs/presence`, `/api/leaderboard`, `/api/leaderboard/submit`, `/api/billing/verify`) + WebSocket (`/ws`) + `--prod` modunda `dist/` statik yayın ve `0.0.0.0` dinleme
- `server/cloudKv.ts`, `render.yaml`, `docs/render_upstash_deploy_guide.md` — Kartsız ücretsiz Render + Upstash kalıcı bulut sıralama/oyuncu deposu
- `Dockerfile`, `docker-compose.yml`, `deploy/Caddyfile.example`, `.env.production.example` — Oracle Cloud Always Free (0 TL) + ücretsiz HTTPS/WSS dağıtım dosyaları
- `docs/oracle_cloud_deploy_guide.md` — Adım adım Oracle Cloud Always Free VM, firewall/port, PM2/Docker ve SSL kurulum rehberi
- `matchmaker.ts` — Canlı eşleştirme kuyruğu, `KC-XXXX` açık/özel oda sistemi, ortak deterministik seed üretimi ve sunucu doğrulamalı maç sonucu
- `leaderboardStore.ts` — `server/data/leaderboard.json` üzerinde kalıcı Haftalık, Global ve VS Ligi sıralamaları
- `__tests__/leaderboardStore.test.ts` — 2 sunucu sıralama/doğrulama birim testi

### Tasarım Sistemi & Sanat Yönetimi (`docs/` & `src/design/`)
- `docs/ART_BIBLE.md` — Referans analizi, ışık yönü (135° sol-üst), palet, HUD ve juice kuralları
- `src/design/tokens.ts` — Merkezi renk, 4-katmanlı blok paleti, renk körlüğü mikro amblemleri, spacing, tipografi, animasyon ve VFX bütçe token'ları
- `src/design/__tests__/tokens.test.ts` — 3 otomatik tasarım token'ı ve kontrast değişmez testi

### Render & Ses (`src/render/`)
- `drawBlock.ts` — High-DPI offscreen sprite önbellekli 4 yüzeyli 3D beveled "Toy-Crafted" blok çizici, mikro pütür dokusu, mikro amblemler ve Bomba/Buz/Prizma ikonları
- `vfx.ts` — Merkezi `BoardVfxEngine` (120 parçacık & 4 popup bütçesi, flash → dalga silme, yaylanan shard'lar, kombo ölçekli sarsıntı)
- `BoardCanvas.tsx` — 60 FPS Canvas, yerleştirme squash & stretch, sıralı (staggered) satır silme dalgası, geçerli/geçersiz yerleştirme hayaleti, kombo şok dalgaları
- `PieceMini.tsx` & `ThemePreviewBoard.tsx` — Tepsi parçaları ve canlı tema önizleme tahtası
- `audio.ts` — %100 telifsiz Web Audio API prosedürel ses efektleri ve arka plan müzik motoru (`calm` / `versus`)

### Arayüz (`src/ui/` & `src/styles.css`)
- `components/StudioUI.tsx` — Yeniden kullanılabilir `GameButton`, `GamePanel`, `StudioModalHeader` ve `AnimatedScore` bileşenleri
- `App.tsx` — Ekran yönlendirme, tema görünürlük kontrolü (sadece oynanışta), üst bar & alt navigasyon
- `HomeScreen.tsx` — 3D `KUBO CLASH` logosu, haftalık şerit, orta arena vitrini, 3D aksiyon butonları
- `PlayArena.tsx` — Klasik / Macera / 1v1 VS / Canlı Tema Denemesi oyun ekranı
- `VsLobbyScreen.tsx` — 1v1 hedef puan, MMR aralığı, oda oluşturma/katılma lobisi
- `ShopScreen.tsx` — 4 sekmeli mağaza, paket inceleme modalı, canlı tema önizleme & deneme
- `LeaderboardScreen.tsx` — Top-3 podyum + Haftalık 1. Altın İmparatorluk ödül vitrini
- `ProfileModal.tsx` — Profil özeti, 3 slotlu vitrin, Taçlar ve Başarımlar sekmeleri
- `GameIcons.tsx` — Özel 3D/vektör oyun ikonları

### Görseller & Mobil (`public/` & `android/`)
- `public/themes/` — **18 arena arka planı** (`11` el yapımı boyama JPG: `classic-arena`, `crafted-wood`, `volcanic-core`, `ocean-reef`, `emerald-palace`, `glacier-peak`, `sky-citadel`, `golden-empire`, `candy-kingdom`, `cyber-tokyo`, `desert-mirage` + `7` figürlü/mimarili vektör illüstrasyon SVG: `sakura-shrine`, `bamboo-zen`, `pirate-cove`, `pharaoh-tomb`, `viking-fjord`, `moonlit-witch`, `galactic-core`), **14 materyal blok görünümü** ve **14 Google Play TL mağaza paketi** (`TL_STORE_BUNDLES`)
- `public/manifest.webmanifest` & `public/icon-512.svg` — PWA manifest ve uygulama ikonu
- `android/` — Capacitor Android native projesi (`portrait` kilitli, `VIBRATE` izinli, `keystore.properties` tabanlı release imzalama hazır)
- `docs/play_store_release_guide.md` — Play Console SKU tablosu, AdMob ödüllü reklam, Keystore/AAB derleme ve mağaza varlık kontrol listesi

---

## 5. Kalan İsteğe Bağlı Cilalar
1. **Play Store Yayını:** `docs/play_store_release_guide.md` adımlarını izleyerek upload keystore oluşturma, `./gradlew bundleRelease` ile imzalı AAB alma ve Google Play Console'a yükleme.
