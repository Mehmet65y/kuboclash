# KuboClash — Studio Art Bible & Görsel Mimari Anayasası

> **Sürüm:** 3.0 (Faz 3 Kullanıcı Onaylı Yön: **Alternatif A — Royal Gem & Forged Gold**)  
> **Durum:** Faz 3.1 Onaylandı (`Alternatif A`) → Faz 3.2 Dikey Dilim Renderlandı & Doğrulandı  
> **Hedef Platform:** Android Mobil (Capacitor 8, dikey `9:16` / `max-width: 440px`) & Web  
> **Teknik Motor:** React 19 + TypeScript 5.8 + HTML5 Canvas 2D (60 FPS) + Web Audio API + Blender 5.3.1 (Cycles + AgX + OIDN)  
> **Bağlayıcı Referanslar:** `PROJECT_CONTEXT.md`, `docs/DESIGN_SYSTEM.md`, `docs/PROVENANCE.md`, `src/design/tokens.ts`, `src/render/drawBlock.ts`, `src/render/BoardCanvas.tsx`, `src/render/vfx.ts`, `src/styles.css`

> **Faz 3.1 Kilitli Sanat Yönü (Kullanıcı Seçimi — 2026-12-17):**
> 1. **Seçilen Stil (`Alternatif A`):** **Royal Gem & Forged Gold (`Kraliyet Mücevher & Yontulmuş Altın`)** — Cycles + AgX + 135° sol-üst ana ışık rig'i üzerinde derin safir/yakut/zümrüt mücevher yüzeyleri (`coat 1.0`, `roughness 0.075`), yontulmuş 24K altın şeritler (`metallic 0.98`), platin kanatlar, AO oluk derinliği ve koyu safir-altın ayrım yakası (`#000000` gölge yok).
> 2. **Çözünürlük & Atlas Standardı:** Her 3D sprite için `2x` (`public/assets/3d/*.webp`, 256px karo / 512px kahraman) ve `1x` (`public/assets/3d/1x/*.webp`, 128px / 256px) çıktıları + `7×1` klasik karo sprite atlası (`block-tiles-classic-atlas.webp`).
> 3. **Dikey Dilim Kapsamı (`v2_vertical_slice_royal_gem.blend` & `v2_theme_classic_arena.blend`):** 7 ortografik mücevher karo + `sample-block-set.webp`, `powerup-bomb.webp`, `sample-chest.webp`, `sample-league-crest.webp` + `crest-bronze.webp`, `public/themes/classic-arena.webp` (+ `thumbs/`).

> **GATE 1 Kilitli Kararlar (Kullanıcı Onaylı — Önceki Sürüm Kaydı):**
> 1. **Referanslar:** Mevcut `public/themes/*.jpg` sahneleri + Block Blast / Royal Match standardı (`/references` olmadan devam).
> 2. **Ana Blok Yüzeyi (`2 -> A`):** **Seçenek A — Mat Stylized 3D ("Toy-Crafted Seramik & Taş")**.
> 3. **Tema Kapsamı (`3 -> 3B`):** **Odaklı İmza Seti** — 8 imza boyama `.jpg` tema ana vitrin (`CURATED_THEME_IDS`), 3 boyama `.jpg` sezonluk rezerv, 7 ilkel `.svg` tema emekli/gizli (`THEME_MIGRATION_MAP`).
> 4. **Tipografi:** Maks. 2 font -> **Fredoka** + **Nunito** (`Plus Jakarta Sans` kaldırıldı).
> 5. **İkonografi:** Tüm stok `lucide-react` ikonları sonraki UI aşamasında `GameIcons.tsx` 3D vektör setiyle birleştirilecek (`ICON_TOKENS`).
> 6. **Fever Fazları:** Mor-pembe neon glow/filtre yasak; **Kraliyet Altını / Sıcak Amber / Safir** (`FEVER_PHASE_TOKENS`).
> 7. **Aktif Mantık Modülleri (`[MANTIK_SKILL_ADI]`):** `kuboclash-block-puzzle` + `game-feel` + `game-ui-design` + `3d-ui`.

---

## 0. ÖNCE DÜŞÜN, SONRA YAP — Analitik Karar Çerçevesi

### (a) Hedef
KuboClash'in mevcut çalışan 8×8 blok bulmaca ve 1v1 VS deneyimini; "AI/şablon CSS + karışık SVG/JPG varlıkları" hissinden çıkarıp **Royal Match dokunsallığı, Block Blast okunabilirliği ve Supercell siluet netliğine** sahip tutarlı bir stüdyo görsel diline kavuşturmak.

### (b) Kısıtlar
1. **Motor & Performans:** Arayüz React 19 + CSS, oyun tahtası ise HTML5 Canvas 2D (`BoardCanvas.tsx`, `drawBlock.ts`, `vfx.ts`) üzerinde çalışır ve bütçe dostu Android WebView'larda 60 FPS hedefini korumalıdır.
2. **Dikey Mobil Ergonomi:** Tüm ekranlar `max-width: 440px` dikey portre (`9:16`) düzenine, çentik (`env(safe-area-inset-*)`) alanlarına ve tek elle başparmak erişimine uymalıdır.
3. **Kilitli Kullanıcı Kuralları (`PROJECT_CONTEXT.md`):** Dark-glass/neon AI görünümü yasaktır, saf beyaz (`#FFFFFF`) kart yüzeyi yasaktır, tema arka planları yalnızca oynanışta açılır (menüler Kraliyet Mavisi kalır), OS emojisi yerine özel vektör ikonlar kullanılır ve sıralama 3 sekmelidir (`Haftalık`, `Global`, `VS Ligi`).
4. **Mevcut İçerik Ölçeği:** `src/systems/themes.ts` ve `public/themes/` içinde halihazırda **18 arena teması** (`11` boyama `.jpg`, `7` vektör `.svg`) ve **14 blok görünümü** tanımlıdır; tüm kararlar bu ölçeğin bakım maliyetini gözetmelidir.
5. **Referans Eksikliği:** Proje kökünde `/references` klasörü yoktur ve önceki Visual QA `browser_evidence` ekran görüntülerine bu analiz oturumunda erişilememiştir; bu nedenle görsel teşhis yalnızca doğrudan incelenen tema dosyaları (`public/themes/*`), kullanıcı yüklemeleri (`emerald-palace`, `ocean-reef` benzeri dikey sahneler) ve kod/CSS gerçekliği üzerinden yapılmıştır.

### (c) Alternatif Art-Direction Yaklaşımları

| Kriter | Seçenek A: **Mat Stylized 3D — "Toy-Crafted Seramik & Taş"** *(Önerilen)* | Seçenek B: **Parlak Kristal / Jöle — "Block Blast Arcade"** |
| :--- | :--- | :--- |
| **Blok Materyali** | 4 yüzeyli eğimli (bevel), kontrollü saten parlama, mikro-kum/seramik pütürü, derin koyu lacivert kontur | Yüksek şeffaflık, yoğun iç kırılma, ekstra geniş beyaz specular balonlar ve jöle/cam parlaklığı |
| **UI Kart & Buton Dili** | Mat taş/slate-stone (`#dce6f7 -> #c7d6ee`) paneller, 3D alt dudaklı (`lip`) dokunsal butonlar, Kraliyet Mavisi sahne | Koyu lacivert yarı-saydam/parlak paneller, parlak iç kenarlıklı arcade kapsüller |
| **Arka Plan & Kontrast** | 18 temayı tek boyama/illüstrasyon standardında orta %55 sakinleştiren, ön planla net değer (value) ayrımı kuran yapı | Koyu tekdüze lacivert tahta üzerine yüksek doygunluklu neon/kristal patlamalar |
| **Mevcut Kodla Uyum** | `PROJECT_CONTEXT.md` ve `SURFACE_TOKENS` / `drawBlock.ts` çekirdeğiyle %90 uyumlu; yalnızca sızan AI/stok kalıntılarını temizler | `PROJECT_CONTEXT.md`'deki "mat taş yüzey / parlama kısıtı" ile çatışma ve 14 blok skininin tek tipe düşme riski taşır |
| **Okunabilirlik Riski** | Düşük — mat UI ve doygun bloklar arasında net figür-zemin ayrımı sağlar | Orta — parlak UI + parlak bloklar + parlak VFX göz yorgunluğu ve parlamaya yol açar |

### (d) Seçilen Çözüm ve Gerekçesi
- **Seçilen Yön:** **Seçenek A — Mat Stylized 3D ("Toy-Crafted Seramik & Taş")**, çünkü `PROJECT_CONTEXT.md` içindeki kilitli kullanıcı kurallarıyla birebir örtüşürken blokların tahta üzerindeki okunabilirliğini maksimize eder.
- **Her Temel Kararın Tek Cümlelik Nedeni:**
  1. **UI'da Mat Slate-Stone (`#dce6f7 -> #c7d6ee`), Oyunda Doygun 2.5D Bloklar:** Mat ve düşük doygunluklu arayüz yüzeyi, oyuncunun gözünü doğrudan yüksek doygunluklu 8×8 bloklara ve ana eylem butonlarına odaklamak için seçilmiştir.
  2. **Tek Işık Yönü (135° Sol-Üst):** Blok bevel yüzeyleri, UI buton dudakları ve tahta oyuklarının aynı fiziksel dünyada duruyormuş gibi hissedilmesi için tek ışık yönü zorunludur.
  3. **Saf Siyah (`#000000`) Gölge Yasağı:** Saf siyah gölgeler renkleri kirletip "ucuz dijital/AI" görünümü verdiği için tüm gölgeler koyu lacivert/safir veya ilgili paletin en koyu tonundan türetilir.
  4. **Tema Görsellerinde Tek Stil Standardı (7 SVG → Boyama/2.5D Standardına Yükseltme):** Aynı mağazada yüksek kaliteli 2.5D boyama JPG'lerin (`classic-arena.jpg`, `candy-kingdom.jpg`, `emerald-palace.jpg`) yanında ilkel geometrik SVG'lerin (`galactic-core.svg`, `bamboo-zen.svg`, `sakura-shrine.svg`) durması stüdyo tutarlılığını kırdığı için tüm temalar aynı illüstrasyon kalitesine eşitlenmelidir.
  5. **İkonlarda Tek Vektör Ailesi (`GameIcons.tsx` Standardı):** `HomeScreen.tsx` ve `PlayArena.tsx` içindeki ince çizgili Lucide stok ikonları (`Map`, `Award`, `Flame`, `Infinity`) ile kalın/boyutlu özel `GameIcons.tsx` varlıklarının karışması stil karmaşası yarattığı için oyun içi ve vitrin ikonları tek özel 3D vektör setinde birleştirilmelidir.

### (e) Olası Riskler
1. **18 Tema × 14 Skin Bakım Yükü:** 7 SVG temanın boyama JPG'ye dönüştürülmesi ve 14 skinin yüzey farklarının belirginleştirilmesi varlık üretim süresini uzatabilir *(Gate 1'de kapsam netleştirilecek)*.
2. **Eski CSS / Token Çift Kaynak Sorunu:** `src/design/tokens.ts` ile `src/styles.css` şu an birbirine bağlı değildir; CSS revizyonu token'lara bağlanmazsa renk ve süre tutarsızlıkları tekrar oluşabilir.
3. **Düşük Ekran Yüksekliği (`<= 700px`):** `HomeScreen` üzerindeki element yoğunluğu azaltılmazsa küçük Android cihazlarda ana CTA ve alt bar arasında sıkışma yaşanabilir.

---

## 1. Mevcut KuboClash Teşhisi (AI Hissi Yasak Listesi & Stüdyo Kalitesi Denetimi)

Mevcut kod tabanı (`src/styles.css`, `src/design/tokens.ts`, `src/systems/themes.ts`, `src/render/drawBlock.ts`, `src/ui/HomeScreen.tsx`, `src/ui/PlayArena.tsx`, `src/ui/GameIcons.tsx`) ve `public/themes/` varlıkları acımasızca incelendiğinde şu **6 kritik stüdyo kusuru** tespit edilmiştir:

1. **Tema Koleksiyonunda Ağır Stil Çatışması (11 Boyama JPG vs. 7 İlkel SVG):**
   - *Kanıt:* `public/themes/classic-arena.jpg`, `candy-kingdom.jpg`, `emerald-palace.jpg`, `crafted-wood.jpg`, `cyber-tokyo.jpg` ve kullanıcı yüklemelerindeki dikey sahneler yumuşak fırça/3D hacim, atmosferik ışık hüzmeleri ve detaylı mimari sunmaktadır. Buna karşın `public/themes/galactic-core.svg`, `bamboo-zen.svg` ve `sakura-shrine.svg` düz `<circle>`, `<rect>`, `<polygon>` ve basit `<linearGradient>` geometrilerinden oluşan erken prototip vektörleridir.
   - *Sonuç:* Mağaza gridinde yan yana durduklarında oyun iki farklı stüdyodan çıkmış gibi görünür.

2. **Kalan Glassmorphism, Saf Siyah ve Saf Beyaz Sızıntıları:**
   - *Kanıt:* `src/styles.css` satır `3095` üzerinde `.modal-backdrop` hâlâ `backdrop-filter: blur(5px)` kullanmaktadır. `src/systems/themes.ts` satır `542` ve `564` (`classic` ve `pixel` skin gölgeleri) saf siyah `rgba(0, 0, 0, ...)` tanımlamaktadır. `GameIcons.tsx` satır `53` ve `81`, `LeaderboardScreen.tsx` satır `395` ve `ShopScreen.tsx` satır `748, 838` `rgba(0, 0, 0, ...)` kullanmaktadır. Ayrıca `styles.css` içinde 48 satırda `#ffffff` yer almaktadır (bazıları beyaz metin olsa da `border: 1.5px solid #ffffff` gibi noktalarda sert parlama yaratır).
   - *Sonuç:* Stüdyo kuralları ile uygulama kodu arasında görünür tutarsızlık oluşur.

3. **Mor-Mavi-Pembe Neon Aşırılığı (Özellikle Fever Faz 3–5 & Siber Tema):**
   - *Kanıt:* `src/styles.css` satır `2354–2374` (`.arena-phase-atmosphere.phase-3`, `phase-4`, `phase-5`) ekran kenarlarına mor (`#a855f7` / `#e879f9`), pembe (`#e11d48`) ve cyan (`#38bdf8`) çok katmanlı glow/gradyan basmaktadır; `.combo-chip.combo-tier-5` (satır `2597–2603`) `box-shadow: ... 0 0 22px rgba(251, 113, 133, 0.65)` ile parlamaktadır.
   - *Sonuç:* Mat seramik/oyuncak kimliği, yüksek serilerde bir anda klasik "AI neon synthwave" görünümüne kaymaktadır.

4. **İkon Dili Karmaşası (Stok Lucide Çizgi İkonları vs. Özel 3D Oyun İkonları):**
   - *Kanıt:* `HomeScreen.tsx` satır `2` ve `64, 115, 123, 131, 194, 199` üzerinde `lucide-react` ince çizgili ikonları (`Infinity`, `Map`, `Award`, `Flame`, `Sparkles`, `Timer`) kullanılırken hemen yanında kalın dolgulu özel SVG `KuboCrest`, `TrophyArt`, `LeagueShieldArt`, `SwordsArt` yer almaktadır. Aynı ikilik `App.tsx` alt menüsünde (`Home`, `ShoppingBag` Lucide vs. `SwordsArt`, `TrophyArt` özel) ve `PlayArena.tsx` üst barında da vardır.
   - *Sonuç:* Tek elden çıkmış bir oyun arayüzü yerine, kod şablonunun üzerine sonradan oyun ikonları eklenmiş hissi verir.

5. **Ana Menü Kompozisyonu — Üst Üste Dizilmiş Kutular:**
   - *Kanıt:* `HomeScreen.tsx` dikey eksende sırasıyla `home-logo-lockup` (4 yüzen küp + logo + haftalık hap), `arena-showcase-pedestal` (üstünde lig hapı + "Temalar →" + altında "Aktif Arena" + "0G/0M" rozeti), `home-stats-strip` (3 kutu), `btn-play-hero`, `mode-row` (2 büyük kutu) ve altta `bottom-nav` (4 sekme) barındırır.
   - *Sonuç:* Tek bakışta **10'dan fazla tıklanabilir veya bilgi taşıyan kutu/hap** dikkat için yarışır; "Klasik Oyna" ana eylemi baskın odak noktası olmakta zorlanır.

6. **Dokunma Hedefi & Teknik Sanat İhlalleri:**
   - *Kanıt:* `src/styles.css` satır `3309` `.pin-btn` `min-height: 36px` ve satır `3133` `.modal-inline-close` `38px × 38px` boyutundadır (mobil ≥44–48dp standardının altında). `drawBlock.ts` içindeki `applyMicroGrain` (satır `108–121`) sadece `1.4px` kare noktalar atar; `craft` hissi çoğu skinde yalnızca ince çizgi farkıyla sınırlıdır. Ayrıca `tokens.ts` ile `styles.css` senkron değildir (`tokens.ts` güncellense bile CSS sabit hex değerleri kullanmaya devam eder).

---

## 2. Blok Yüzey Yapısı (`src/render/drawBlock.ts`)

Bloklar oyunun kahramanıdır; ekrandaki en yüksek doygunluğa ve en net fiziksel hacme sahip olmalıdır.

| Kural | **YAP** | **YAPMA** | Neden? |
| :--- | :--- | :--- | :--- |
| **Katmanlı Yüzey** | Her blok gövdesini en az **4 katmanla** kur: (1) Ana gövde rengi, (2) 135° üst/sol bevel parlaklığı, (3) paletten türetilmiş sağ/alt bevel gölgesi, (4) merkez plato + organik mikro doku. | Tek renk düz dolgu veya sadece tek yönlü lineer gradyanla düz vektör kutu çizme. | Düz gradyanlar blokları web kartı gibi gösterir; 4 yüzeyli eğim fiziksel oyuncak/seramik taş hissi verir. |
| **Tek Işık Yönü** | Tüm bloklarda ışığı yalnızca **sol-üst 135°** (`LIGHT_SOURCE`) yönünden ver; üst yüzey en parlak, sol orta-parlak, sağ orta-koyu, alt en koyu olsun. | Farklı skinlerde (`candy`, `cyber`, `magma`) highlight veya gölge yönünü sağa ya da merkeze kaydırma. | Tutarsız ışık yönü beynin 3D hacim algısını bozarak tahtayı dağınık gösterir. |
| **Köşe & Bevel Oranı** | `radius = bs * 0.22` (`pixel` skinde `2px`), `bevel = bs * 0.165` ve komşu blokların birleşip tek leke olmaması için `1.35px` koyu lacivert dış kontur kullan. | Blokları tam sıfır boşlukla veya kontursuz bitişik çizme. | Komşu aynı renkli bloklar kontursuz çizilirse tek parça gibi eriyip satır/sütun saymayı zorlaştırır. |
| **Mikro Doku (Noise)** | Offscreen sprite cache üzerinde `%2.5–%4` opaklıkta organik mikro pütür/fırça dokusu pişir (`applyMicroGrain`). | Dokusuz steril plastik yüzey bırakma veya her karede canlı piksel döngüsü koşturma. | Doku yalnızca sprite cache'te bir kez üretildiğinde hem 60 FPS korunur hem de yüzey dijital sterillikten kurtulur. |
| **Özel Bloklar** | `ice` (buzlu), `bomb` (bomba) ve `prism` (prizma) bloklarını normal blok siluetinin üzerinde net, yüksek kontrastlı rozet/kabartma ile ayır. | Özel blokları sadece küçük bir ikonla belirsizleştirme. | Oyuncu hamle hızında özel bloğu 200ms içinde tanıyamazsa stratejik karar hataları yapar. |

---

## 3. Izgara Tasarımı ve Kontrast (`src/render/BoardCanvas.tsx`)

8×8 tahta, blokların **içine oturduğu** oyulmuş bir fiziksel tabla gibi hissedilmelidir.

| Kural | **YAP** | **YAPMA** | Neden? |
| :--- | :--- | :--- | :--- |
| **Oyuk vs. Dolu Kontrastı** | Boş hücreleri dış tabla renginden koyu, üst kenarında ince iç gölge barındıran (`cellEmpty` + `cellEmptyInner`) çukur yuvalar olarak çiz. | Boş hücreleri bloklarla benzer parlaklıkta veya parlak kenarlıklı yapma. | Oyuk hissi dolu hücrelerin yukarı doğru "oturmasını" sağlayarak tahta okuma hızını artırır. |
| **Hücre İçi Oturma Marjı** | Yerleşen blokları `blockMarginRatio: 0.055` oranında yuva içine oturt ve dökülen gölgeyi hücre sınırının dışına taşırma. | Blok gölgelerini komşu boş hücrelere taşırıp grid çizgilerini kirletme. | Taşan gölge sürükleme sırasında hayalet önizlemeyle çakışarak hizalama yanılsaması yaratır. |
| **4×4 Kadrant Ayrımı** | Merkez artı çizgisini yalnızca `%6–%8` opaklıkta ince ayraç olarak tut; tema koyuluğuna göre kontrastı sabitle. | Kalın veya yüksek opaklıklı kadrant çizgileriyle tahtayı 4 ayrı kutuya bölme. | Hafif kadrant rehberi 8×8 saymayı kolaylaştırırken bütünlük hissini korur. |
| **Yerleştirme Önizlemesi** | Geçerli konumda `%45` hayalet blok + temizlenecek satır/sütunlarda net vurgu; geçersiz konumda mercan-kırmızı uyarı çerçevesi göster. | Tahta üzerinde geçersiz bir konuma sürüklerken sessiz kalma. | Anlık geçerli/geçersiz geri bildirimi hatalı bırakmaları ve parmak yorgunluğunu önler. |

---

## 4. Renk Sistemi ve Doygunluk Dengesi (`src/design/tokens.ts` & `src/systems/themes.ts`)

| Kural | **YAP** | **YAPMA** | Neden? |
| :--- | :--- | :--- | :--- |
| **Saf Siyah Gölge Yasağı** | Tüm gölgeleri koyu lacivert (`#09102a` bazlı) veya ilgili rengin en koyu sıcak/soğuk tonundan (`bottomShadow`) üret. | Hiçbir CSS `box-shadow`, SVG veya Canvas çiziminde `#000000` ya da `rgba(0,0,0,...)` kullanma. | Saf siyah gölgeler parlak renkleri çamurlaştırarak profesyonel olmayan bir kontrast üretir. |
| **Saf Beyaz Yüzey Yasağı** | Kart ve modal zeminlerinde göz yormayan mat slate-stone (`#dce6f7 -> #c7d6ee`) kullan; `#ffffff` yalnızca ince üst specular/metin konturunda sınırlı kalsın. | Kart, modal kutusu veya tam alan arka planlarında `#ffffff` kullanma. | Mobil OLED/LCD ekranlarda geniş saf beyaz alanlar gözü yorar ve blokların parlaklığını bastırır. |
| **7 Renk Ailesi Dengesi** | 7 blok rengini (`sky`, `rose`, `amber`, `emerald`, `violet`, `orange`, `teal`) aynı parlaklık ve doygunluk bandında tut. | Bir rengi neon parlaklıkta, diğerini soluk pastelde bırakma. | Dengesiz parlaklık bazı parçaların tahtada kaybolmasına veya aşırı öne çıkmasına neden olur. |
| **Renk Körlüğü Desteği** | Her blok renginin merkez platosuna `%14–%16` opaklıkta deterministik mikro-amblem (`dot`, `diamond`, `bar`, `ring`, `cross`, `chevron`, `twin`) işle. | Renkleri ayırt etmek için yalnızca renk tonuna (hue) güvenme. | Renk görüşü farklı oyuncuların tüm blok skinlerinde ve mini tahtalarda hatasız oynamasını sağlar. |

---

## 5. Işık Yönü & Gölgeler (Tek Kaynak Disiplini)

- **Sabit Işık Vektörü:** Sol-üst `135°` (`vectorX: -0.707, vectorY: -0.707`).
- **YAP:** UI butonlarının üst kenar specular şeridini, alt 3D basamak kalınlığını (`box-shadow: 0 5px 0 ...`), tahta çerçeve üst parıltısını ve Canvas blok bevel'larını aynı 135° ışık varsayımına bağla.
- **YAPMA:** Modal kartlarında simetrik her yöne dağılan neon glow (`0 0 24px ...`) veya alttan yukarı vuran sahte ışık efektleri kullanma. *(Tek kaynaklı gölge bütün arayüzü tek bir fiziksel sahnede birleştirir.)*

---

## 6. Tipografi (`index.html`, `src/design/tokens.ts`, `src/styles.css`)

| Kural | **YAP** | **YAPMA** | Neden? |
| :--- | :--- | :--- | :--- |
| **Maks. 2 Font Ailesi** | Başlık, skor, buton ve kombo çağrıları için **Fredoka**; açıklamalar, liste ve ikincil etiketler için **Nunito** ikilisini koru ve başka font ekleme. | 3. bir font ailesi yükleme (`Plus Jakarta Sans` dahil) veya sayısal alanlarda sistem monospace/varsayılan sans-serif sızıntısı bırakma. | İkili font hiyerarşisi okuma yükünü düşürür ve marka sesini netleştirir. |
| **Sayısal Kararlılık** | Skor, geri sayım, Kupa ve MMR sayılarının tamamında `font-variant-numeric: tabular-nums` zorunlu tut. | Sayı değiştikçe genişliği oynayan orantısal rakamlar kullanma. | Hızlı puan artışında veya 1v1 geri sayımında zıplayan rakamlar göz takibini bozar. |
| **Kontrast & Kontur** | Arka plan illüstrasyonu veya canlı buton üstündeki beyaz `Fredoka` metinlerde koyu lacivert yönlü gölge/kontur (`.game-stroke` — `#0c183e` bazlı) kullan; mat kart üzerinde `#111e42` (`inkDark`) koyu metin kullan. | Açık/mat zemin üzerinde düşük kontrastlı soluk gri yazı veya koyu buton üzerinde ince kontursuz sarı yazı kullanma. | Her ekran parlaklığında ve hareket halinde tek bakışta okuma netliği sağlar. |

---

## 7. UI Bileşen Dili & Yasaklar (`src/ui/`, `src/styles.css`)

| Bileşen / Alan | **YAP** | **YAPMA** | Neden? |
| :--- | :--- | :--- | :--- |
| **Butonlar (`StudioUI.tsx`)** | 3D alt basamaklı (`lip`), tek üst parlama eğrili, basıldığında `translateY(3px)` gömülen dokunsal butonlar (`GameButton`) kullan. | Düz 1px çerçeveli web butonları veya yanıp sönen neon kenarlıklar kullanma. | Fiziksel basılma tepkisi mobil oyunlarda tatmin edici kontrol hissi üretir. |
| **Modallar & Overlay** | Arka karartmada `backdrop-filter: blur(...)` olmadan sade, koyu safir yarı-saydam scrim (`rgba(8, 14, 36, 0.78)`) ve mat slate-stone kart kullan. | `.modal-backdrop` üzerinde `backdrop-filter: blur(...)` veya glassmorphism şeffaf cam kartlar kullanma. | Blur/glassmorphism hem "AI şablon" hissi verir hem de bütçe dostu Android WebView'larda kare hızını düşürür. |
| **Dokunma Hedefleri** | Tüm etkileşimli butonlarda (`.pin-btn`, `.modal-inline-close`, ikon butonları dahil) minimum `44px × 44px` (tercihen `48px`) dokunma alanı sağla. | `36px` veya `38px` gibi küçük butonları (mevcut `.pin-btn` ve `.modal-inline-close`) dar boşluklarla yan yana koyma. | Parmak ucu hatalarını önleyerek portre modunda tek elle rahat kullanım sunar. |
| **İkonografi (`GameIcons.tsx`)** | Navigasyon, mod kartları, stat barı ve oyun içi HUD butonlarının tamamında aynı kalın konturlu/hacimli özel vektör ikon setini kullan. | `lucide-react` ince çizgi ikonlarını özel 3D `GameIcons.tsx` varlıklarıyla aynı satırda karıştırma. | İkon dili bütünlüğü stüdyo ürünü ile amatör şablon arasındaki en hızlı ayırt edici unsurdur. |
| **Renk & Glow Yasakları** | Vurgu için Kraliyet Mavisi, Altın Sarısı, Zümrüt Yeşili ve Mercan Turuncusu kullan. | Mor-mavi-pembe neon gradyanları, aşırı `box-shadow` glow halkalarını ve OS emojilerini kullanma. | Marka paleti dışında taşan neon mor/pembe efektler görsel kimliği dağıtır. |

---

## 8. Ana Menü Kompozisyonu (`src/ui/HomeScreen.tsx`)

Mevcut `HomeScreen.tsx` ekranındaki "ortalanmış kutular yığını" hissinden çıkmak için net **3 kademeli odak hiyerarşisi** uygulanır:

1. **Birincil Odak (Hero Action — %45 dikey ağırlık):** Alt başparmak bölgesinde tek ve rakipsiz **KLASİK OYNA** ana butonu + hemen yanında ikincil modlar (`1v1 VS` ve `Macera`) görsel ağırlığı düşürülmeden daha temiz ayrışmış şekilde konumlanır.
2. **İkincil Odak (Durum & Ödül):** Üstte sadeleştirilmiş **KUBO CLASH** arma + haftalık lig geri sayım şeridi ve kompakt tek satır oyuncu özeti (mevcut 3 ayrı istatistik kutusu + ayrı arena pedestal kartı üst üste yığılmak yerine görsel nefes alanı açılacak şekilde sadeleştirilir).
3. **Üçüncül Odak (Tema Vitrini & Gezinme):** Aktif arena önizlemesi üstündeki çoklu hap kalabalığı (`lig hapı + Temalar → + Aktif Arena + 0G/0M`) azaltılır; en fazla 2 net etiketle Mağaza → Temalar'a yönlendirir.

- **YAP:** Ekran yüksekliğinin en az `%20`'sini nefes alan arka plan boşluğu (Royal Blue doku) olarak bırak; kart sayısını azalt.
- **YAPMA:** Her veri parçası için yeni bir yuvarlatılmış kutu/hap açarak ekranı dashboard/SaaS arayüzüne çevirme.

---

## 9. Geri Bildirim, Fever Fazları ve Juice (`src/render/vfx.ts` & `src/render/audio.ts`)

| Aşama | **YAP** | **YAPMA** | Neden? |
| :--- | :--- | :--- | :--- |
| **Temizleme Koreografisi** | `1) Yerleşme squash (180ms)` → `2) Hücre parlama flash (60–90ms)` → `3) Sıralı dalga kırılma` → `4) Parçacık + mikro sarsıntı` sırasını koru. | Tüm blokları tek karede aniden silip aynı anda aşırı ekran sarsıntısı verme. | Aşamalı koreografi vuruş hissini (impact) güçlendirirken oyuncunun tahtayı takip etmesini sağlar. |
| **Kombo & Övgü Çağrısı** | Kombo büyüdükçe ölçeği ve WebAudio perde yüksekliğini kademeli artır; `HARİKA / MÜKEMMEL / EFSANE` yazılarını koyu lacivert çift konturla kısa ömürlü rozet olarak göster. | Tahtanın ortasını uzun süre kapatan dev şeffaf yazılar veya ekrana yapışan banner'lar bırakma. | Oyuncunun bir sonraki hamleyi görmesi engellenmeden ödül tatmini sağlanır. |
| **Fever Faz 3–5 Atmosferi** | Seri yükseldikçe tahta çerçeve ışığını ve tema parçacık temposunu altın/safir/tema renginde güçlendir. | Faz 3–5'te ekranı mor-pembe-cyan neon filtrelerle (`.arena-phase-atmosphere.phase-3/4/5`) kaplama. | Yüksek kombolarda tahta okunabilirliği ve marka renk disiplini bozulmamalıdır. |
| **Mobil VFX Bütçesi** | `VFX_BUDGET_TOKENS` (`maxParticles: 136`, `maxPopupCount: 4`) ve `devicePixelRatio <= 2` sınırına sadık kal; `prefers-reduced-motion` desteği sun. | Sınırsız parçacık veya sürekli CSS `filter: brightness()` animasyonları çalıştırma. | Bütçe Android cihazlarda FPS düşüşünü ve ısınmayı engeller. |

---

## 10. Görsel Hiyerarşi & Arka Plan Derinliği (`public/themes/*`)

Oyun içi sahnede 3 derinlik katmanı her temada net ayrışmalıdır:
1. **Arka Plan (Z-0 — Tema Sahnesi):** Orta `%55`'lik tahta arkasında düşük kontrastlı, sakinleştirilmiş scrim (`scrimTop` / `scrimBottom`) ile çerçevelenen çevre sanatı.
2. **Orta Plan (Z-1 — Oyulmuş 8×8 Tabla & HUD):** Net kenarlıklı, arka plandan değer olarak ayrılan 3D tahta çerçevesi ve mat slate-stone HUD elemanları.
3. **Ön Plan (Z-2 — Bloklar, Sürüklenen Parça & VFX):** En yüksek doygunluk, 4 yüzeyli eğim, `62px` parmak kaldırma (touch lift) ve canlı tepki parçacıkları.

- **YAP:** Tüm 18 tema arka planını (özellikle mevcut `7` `.svg` temayı) `classic-arena.jpg`, `crafted-wood.jpg`, `candy-kingdom.jpg`, `emerald-palace.jpg` kalitesinde tutarlı boyama/2.5D illüstrasyon standardına getir.
- **YAPMA:** Arka plan görselinin tam ortasına tahta çizgileriyle yarışacak yüksek kontrastlı nesneler veya ince çizgili vektör şablonlar koyma.

---

## 11. Yap / Yapma Özet Matrisi

| Kategori | KESİNLİKLE YAP | KESİNLİKLE YAPMA |
| :--- | :--- | :--- |
| **Renk & Yüzey** | Mat slate-stone UI (`#dce6f7 -> #c7d6ee`) + koyu lacivert gölge (`#09102a` bazlı) | Glassmorphism (`backdrop-filter: blur`), `#000000` gölge, `#FFFFFF` kart zemini, mor-pembe neon |
| **Işık & Hacim** | Tek ışık yönü sol-üst `135°`, 4 yüzeyli beveled blok, `1.35px` koyu kontur | Düz gradyan kutu, çok yönlü ışık, tahtaya taşan gölge |
| **İkon & Varlık** | Tek özel 3D vektör ikon dili (`GameIcons.tsx`), tüm temalarda tek boyama illüstrasyon kalitesi | Stok Lucide + 3D ikon karışımı, 11 JPG + 7 basit SVG uçurumu, OS emojisi |
| **Tipografi** | Maks. 2 font (`Fredoka` + 1 body font), `tabular-nums`, koyu konturlu başlıklar | 3+ font, zıplayan sayılar, düşük kontrastlı soluk metin |
| **Menü & Ergonomi** | Net 3 seviyeli odak, ≥44–48dp dokunma hedefleri, ferah Royal Blue nefes alanı | Üst üste dizilmiş 10+ kutu/hap, `36–38px` küçük butonlar |
| **Juice & Performans** | Sprite cache, `maxParticles: 136`, aşamalı flash → dalga → parçacık → ses senkronu | Sınırsız parçacık, sürekli CSS `filter` animasyonu, aniden silinen bloklar |
