# Oyun Tasarım Dokümanı (GDD) ve Teknik Mimari Planı

> [!NOTE]
> **Çalışma Adı (Geçici):** *Block Clash* (onay aşamasında kendi istediğiniz adı verebilirsiniz).  
> **Hedef Platform:** Google Play Store (Android AAB/APK) — Web tarayıcıda anında test edilebilir, Capacitor ile Android/iOS paketlenebilir.  
> **Teknoloji Yığını:** TypeScript + Vite + HTML5 Canvas (60 FPS) + Web Audio + Capacitor (Android).

---

## 1. Vizyon ve Fark Yaratan Özellikler

Block Blast! tarzı 8x8 sürükle-bırak blok bulmacanın 3 saniyede öğrenilen bağımlılık yapıcı çekirdeğini alıp, oyuncuların en çok şikayet ettiği noktaları çözerek **yüksek rekabetli ve ödül döngüsü güçlü** özgün bir mobil oyuna dönüştürüyoruz:

| Block Blast!'taki Sorun | Bizim Çözümümüz |
| :--- | :--- |
| Yüksek skorda "bilerek sığmayan parça" algısı | **Adil Dağıtım Algoritması:** Her 3'lü set en az bir geçerli yerleşim sırası garanti edilerek üretilir. |
| Uzun vadede tekrara düşme | **Özel Bloklar** (Bomba, Buzlu, Zincir) + **Bölüm Yetenekleri** + **1v1 VS Düello Modu**. |
| Rekabet ve uzun vadeli hedef eksikliği | **Haftalık Resetli Sıralama**, **Kalıcı Global/TR Sıralaması**, **VS Ligi** ve **Kupa Mağazası**. |
| Akışı bölen agresif reklamlar | Temiz oyun akışı; ileride sadece isteğe bağlı ödüllü (rewarded) reklam opsiyonu. |

---

## 2. Çekirdek Oynanış (8x8 Izgara + Özgün Mekanikler)

### 2.1 Temel Kurallar
- **Tahta:** 8x8 (64 hücre) sabit ızgara. Yerçekimi yoktur.
- **Tur Döngüsü:** Altta 3 parça gelir. Üçü de yerleştirilince yeni 3'lü set üretilir.
- **Döndürme:** Varsayılan olarak kapalıdır (yalnızca Tek Oyunculu/Bölüm modunda *Döndür* yeteneği kullanıldığında aktif olur).
- **Önizleme (Ghost Preview):** Parça tahtanın üzerine sürüklendiğinde oturacağı hücreler ve o hamleyle patlayacak tüm satır/sütunlar anlık parlar.
- **Satır & Sütun Patlatma:** Tam dolan her yatay satır ve dikey sütun aynı anda temizlenir.

### 2.2 Puanlama, Combo ve Seri (Streak)
- **Yerleştirme puanı:** Yerleştirilen her hücre için `10 puan`.
- **Hat temizleme puanı:** Tek hamlede temizlenen hat sayısı $L$ olmak üzere:
  $$P_{\text{hat}} = 100 \times L \times (1 + 0.5 \times (L - 1))$$
  *(Örnek: 1 hat = 100, 2 hat = 300, 3 hat = 600, 4 hat = 1000)*
- **Ardışık Tur Serisi (Streak):** Üst üste patlatma yapılan her turda seri sayacı $S$ artar ve toplam temizleme puanı `1 + 0.25 × S` ile çarpılır.
- **Tam Temizlik Bonusu (All Clear):** Tahta tamamen boşalırsa `+500` bonus puan.

### 2.3 Özel Bloklar
1. **Bomba Bloğu:** Bir satır/sütun içinde temizlendiğinde kendi merkezindeki **3×3 alanı** patlatarak ekstra boşluk ve bonus puan açar.
2. **Buzlu (Çift Katmanlı) Blok:** İlk kez satır/sütun temizlendiğinde buz katmanı kırılır (normal bloğa dönüşür); ikinci temizlemede tamamen yok olur.
3. **Prizma (Zincir) Bloğu:** Patlatıldığında tahtadaki aynı renkten en fazla 2 rastgele bloğu daha silerek zincir bonusu verir.

> [!TIP]
> Özel bloklar **Bölüm (Macera)** modunda kademeli olarak açılır, **Klasik** modda belirli skor eşiklerinden sonra (ör. 1.000+ puandan itibaren) düşük olasılıkla gelerek oyunu taze tutar.

---

## 3. Oyun Modları

### 3.1 Klasik Mod (Sonsuz)
- Süre sınırı yoktur; amaç en yüksek skora ulaşmaktır.
- Biten her oyun skoru **Haftalık Sıralama**, **Kalıcı Global Sıralama** ve **Kalıcı TR Sıralamasına** işlenir.

### 3.2 Bölüm / Macera Modu
- Artan zorlukta elle dengelenmiş veya kurallı hedeflere sahip bölümler:
  - *Skor hedefi* (ör. 1.200 puana ulaş)
  - *Buz kırma hedefi* (ör. 6 buzlu bloğu temizle)
  - *Bomba / Combo hedefi* (ör. 2 kez çift hat patlat)
- **Bölüm geçme yetenekleri** burada tam serbesttir ve bölüm tamamlandığında **Kupa** kazandırır.

### 3.3 1v1 VS (Müsabaka) Modu
- **Adalet Kuralı (Onaylandı):**
  - Her iki oyuncu **aynı deterministik seed** üzerinden birebir aynı parça sırasını alır.
  - **Yetenekler VS modunda kapalıdır** — tamamen hız, combo ve yerleşim zekası belirleyicidir.
- **Maç Yapısı:**
  - Sabit süre (ör. **90 saniye**) + hedef puan (ör. **1.500 puan** — üst liglerde artabilir).
  - İki oyuncu paralel olarak yarışır; üst çubukta rakibin anlık ilerleme çubuğu (progress bar) ve skoru görünür.
- **Bitiş Koşulları:**
  1. Hedef puana ilk ulaşan oyuncu **anında kazanır**.
  2. Süre dolduğunda kimse hedefe ulaşamadıysa **daha yüksek puana sahip oyuncu** kazanır (eşitlikte berabere).
  3. Bir oyuncunun tahtasında hiç hamle kalmazsa erken elenir; rakip kalan sürede hedefe ulaşabilir veya mevcut skoru yüksekse kazanır.

#### 1v1 VS Kupa Ödül ve Hız Çarpanı Formülü
- **Kazanan Ödülü:**
  $$\text{Kazanılan Kupa} = \text{round}(\text{Baz Kupa} \times M_{\text{hız}})$$
  Varsayılan `Baz Kupa = 50` için kalan süre oranına ($r = t_{\text{kalan}} / t_{\text{toplam}}$) göre hız çarpanı $M_{\text{hız}}$:

  | Kalan Süre Oranı | Hız Çarpanı ($M_{\text{hız}}$) | Örnek Ödül (`Baz = 50`) | Etiket |
  | :--- | :---: | :---: | :--- |
  | %60 ve üzeri | **2.0x** | 100 Kupa | Yıldırım Zafer |
  | %40 – %59 | **1.5x** | 75 Kupa | Hızlı Zafer |
  | %20 – %39 | **1.25x** | 63 Kupa | Seri Zafer |
  | %0 – %19 | **1.0x** | 50 Kupa | Zafer |

- **Kaybeden Ödülü:**
  $$\text{Teselli Kupası} = \text{round}\!\left(\min\!\left(1,\; \frac{\text{Oyuncu Puanı}}{\text{Hedef Puan}}\right) \times 25\right)$$
  *(Örnek: 1.500 hedefinde 1.200 puan yapıp kaybeden oyuncu **20 Kupa** alır; emeği boşa gitmez.)*

- **VS Sıralaması & Lig Sistemi:**
  - Galibiyet/mağlubiyet ve hız bonusuna göre ayrı **VS Puanı (MMR)** hesaplanır.
  - **Ligler:** Bronz (0+) → Gümüş (300+) → Altın (700+) → Elmas (1.200+) → Efsane (2.000+).
  - Her hafta sonu VS Ligi derecesine göre ek **Kupa + Özel Lig Çerçevesi/Tema** ödülü dağıtılır.

---

## 4. Sıralama Sistemleri (3 Katmanlı Rekabet)

| Sıralama Türü | Kapsam | Sıfırlama | Ödül |
| :--- | :--- | :--- | :--- |
| **Haftalık Sıralama** | Klasik mod haftalık en iyi skor | **Her Pazar 23:59 (UTC+3)** otomatik sıfırlanır (canlı geri sayım) | 1.: 500 Kupa, 2.: 300 Kupa, 3.: 200 Kupa, İlk 10: 100 Kupa, İlk 50: 40 Kupa |
| **Kalıcı Global & TR** | Tüm zamanların en iyi skoru (`Global` / `TR` filtresi) | **Hiç sıfırlanmaz** | Prestij rozeti ve profil sıralaması |
| **VS Sıralaması** | 1v1 VS Puanı (MMR) ve galibiyet serisi | Sezonluk/haftalık lig ödülü + yumuşak sıfırlama (soft reset) | Lig bazlı Kupa paketi ve özel VS blok skini |

---

## 5. Kupa Ekonomisi, Mağaza ve Yetenekler

Kazanılan kupalar tek bir cüzdanda toplanır ve 3 kategoride harcanır:

### 5.1 Özel Oyun Temaları (Arka Plan & Atmosfer)
1. **Gece Yarısı (Varsayılan — Ücretsiz):** Derin lacivert/koyu cam tasarım.
2. **Neon Siber (250 Kupa):** Koyu siyah zemin + parlak cyan/magenta neon ızgara.
3. **Ahşap Zen (350 Kupa):** Sıcak ceviz/bambu dokusu + huzurlu doğal tonlar.
4. **Kraliyet Mücevher (500 Kupa):** Zümrüt/yakut yansımalı koyu kadife atmosfer.
5. **Pastel Rüya (400 Kupa):** Yumuşak lavanta/şeftali modern minimalist tema.

### 5.2 Özel Blok Temaları (Blok Skinleri)
1. **Klasik Parlak (Ücretsiz):** Eğimli (bevel) canlı renkli bloklar.
2. **Kristal Cam (300 Kupa):** Yarı saydam parlak köşeli mücevher bloklar.
3. **Retro Piksel (350 Kupa):** 8-bit piksel sanat tarzı bloklar.
4. **Altın & Obsidyen (600 Kupa):** Metalik altın vurgulu lüks bloklar.
5. **Galaksi (750 Kupa):** Yıldız parıltılı kozmik gradyan bloklar.

### 5.3 Bölüm Geçme Yetenekleri (Yalnızca Tek Oyunculu / Bölüm Modu)
Kupalarla hem yeni yeteneklerin kilidi açılır hem de stok (kullanım hakkı) alınır:
- **Döndür (Rotate — 30 Kupa):** Seçilen bir parçayı 90° döndürür.
- **Yedek Yuva (Hold — 40 Kupa):** Alttaki bir parçayı kenardaki yuvaya saklayıp sonra kullanmayı sağlar.
- **3×3 Bomba (Blast — 60 Kupa):** Tahtada dokunulan 3×3 alanı anında temizler.
- **Parça Yenile (Reroll — 50 Kupa):** Alttaki 3 parçayı yeni adil setle değiştirir.

---

## 6. Teknik Mimari

### 6.1 Sistem Diyagramı

```mermaid
flowchart TD
    UI["Mobil Öncelikli UI (Menüler, Mağaza, Sıralama, VS HUD)"] --> Store["Durum & Ekonomi Katmanı (Profil, Kupa, Envanter, Temalar)"]
    UI --> Engine["Saf TypeScript Oyun Motoru (8x8 Izgara, Deterministik RNG, Özel Bloklar, Combo)"]
    Engine --> Canvas["HTML5 Canvas Renderer (60 FPS, Parçacık, Ghost Preview, Animasyon)"]
    Engine --> Audio["Prosedürel Web Audio + Haptic Titreşim"]
    UI --> VS["1v1 VS Yöneticisi (Shared Seed + Süre/Hedef + Hız Çarpanı)"]
    VS --> Bot["Faz 1: Akıllı VS Bot Rakip (Kademeli Zorluk)"]
    VS --> Net["Faz 2: Gerçek Zamanlı Online Eşleşme (WebSocket / Supabase)"]
    Store --> Service["Sıralama & Veri Adaptörü (Faz 1: Local + Mock / Faz 2: Backend API)"]
    Canvas --> Cap["Faz 3: Capacitor Android (Play Store AAB)"]
```

### 6.2 Proje Klasör Yapısı
Yeni proje `C:\Users\taha\.gemini\antigravity\scratch\block-clash` altında oluşturulacak:

```text
block-clash/
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── capacitor.config.ts          # Android Play Store paketleme hazır yapılandırma
└── src/
    ├── engine/                  # UI'dan tamamen bağımsız saf oyun mantığı
    │   ├── types.ts             # Grid, Piece, SpecialTile, GameMode, MatchState
    │   ├── rng.ts               # Deterministik PRNG (1v1 shared seed için)
    │   ├── pieces.ts            # Blok tanımları + adil/çözülebilir set üretici
    │   ├── board.ts             # Yerleştirme, satır/sütun/bomba/buz/prizma çözümü
    │   └── scoring.ts           # Combo, streak, VS hız çarpanı ve teselli kupa hesabı
    ├── systems/
    │   ├── themes.ts            # 5 oyun teması + 5 blok skini tanımları
    │   ├── abilities.ts         # Döndür, Hold, 3x3 Bomba, Reroll mantığı
    │   ├── levels.ts            # Bölüm (Macera) hedefleri ve ilerleme
    │   ├── economy.ts           # Kupa cüzdanı, mağaza satın alma, profil kaydı
    │   ├── leaderboard.ts       # Haftalık (Pazar 23:59 resetli), Global, TR, VS tabloları
    │   └── vsBot.ts             # Faz 1 için aynı seed üzerinde gerçekçi oynayan VS rakip
    ├── render/
    │   ├── canvasRenderer.ts    # 60 FPS Canvas çizim, ghost preview, parçacık/patlama
    │   ├── inputController.ts   # Mobil dokunmatik + mouse sürükle-bırak (parmak ofsetli)
    │   └── audio.ts             # Harici dosya gerektirmeyen Web Audio ses efektleri
    ├── ui/
    │   ├── App.tsx              # Ana navigasyon (Ana Sayfa, Oyun, VS, Sıralama, Mağaza)
    │   ├── GameScreen.tsx       # Klasik & Bölüm oynanış + yetenek çubuğu
    │   ├── VSScreen.tsx         # 1v1 eşleşme, rakip ilerleme çubuğu, kupa çarpan sonucu
    │   ├── LeaderboardScreen.tsx# Haftalık geri sayım + Global / TR / VS sekmeleri
    │   └── ShopScreen.tsx       # Tema, blok skini ve yetenek mağazası
    └── main.tsx
```

> [!IMPORTANT]
> **Neden saf `src/engine/` ayrımı kritik?**  
> Oyun motoru tarayıcıdan/Canvas'tan tamamen bağımsız yazıldığı için:
> 1. Faz 1'de **birim testleri** (Vitest) ile adil parça üretimi, özel bloklar ve VS kupa çarpanları %100 doğrulanır.
> 2. Faz 2'de aynı motor dosyaları **sunucuda (Node.js/Edge Function) hile doğrulama** için doğrudan tekrar kullanılır.
> 3. **Understand-Anything** eklentinizle proje büyüdükçe tüm mimariyi görsel grafik olarak takip edebilirsiniz.

### 6.3 Temel Veri Modelleri (Faz 2 Backend Uyumlu)

```ts
interface PlayerProfile {
  id: string;
  username: string;
  country: 'TR' | string;
  trophies: number;              // Harcanabilir kupa cüzdanı
  bestClassicScore: number;      // Global & TR kalıcı skor
  weeklyBestScore: number;       // Her Pazar 23:59 sıfırlanır
  weeklyPeriodId: string;        // Örn. "2026-W49"
  vsRating: number;              // VS Lig puanı (MMR)
  vsWins: number;
  vsLosses: number;
  unlockedThemes: string[];
  activeTheme: string;
  unlockedBlockSkins: string[];
  activeBlockSkin: string;
  abilities: Record<'rotate' | 'hold' | 'bomb' | 'reroll', number>;
  completedLevel: number;
}
```

---

## 7. 3 Fazlı Geliştirme Yol Haritası

- **Faz 1 — Oynanabilir Tam Prototip (Şimdi Onayınızla Başlayacağımız Aşama):**
  - 8x8 dokunmatik/fare sürükle-bırak Canvas motoru, parçacık efektleri, sesler, özel bloklar (Bomba, Buz, Prizma).
  - **Klasik Mod**, **10+ Bölüm içeren Macera Modu**, **Akıllı Bot'a karşı tam 1v1 VS Modu** (aynı seed, 90 sn sayaç, hedef puan, hız çarpanlı kazanan kupası + puan oranlı kaybeden kupası).
  - **Haftalık (canlı Pazar 23:59 geri sayımlı)**, **Kalıcı Global / TR** ve **VS Ligi** sıralama ekranları.
  - **Kupa Mağazası:** 5 tema, 5 blok skini ve 4 bölüm yeteneği (anında uygulanır ve tarayıcıda kaydedilir).
  - Otomatik motor birim testleri + tarayıcıda canlı görsel doğrulama.
- **Faz 2 — Gerçek Online Altyapı:**
  - Supabase / Node.js WebSocket sunucusu, gerçek zamanlı 1v1 oyuncu eşleştirme, sunucu tarafı skor doğrulama, haftalık otomatik cron reset ve Google Play Games girişi.
- **Faz 3 — Play Store Yayını:**
  - Capacitor Android projesi kurulumu, native haptic titreşim, APK/AAB build, ikon/splash görselleri, mağaza açıklaması ve yayın kontrol listesi.

---

## Onay Öncesi 2 Küçük Soru (İsteğe Bağlı)
1. Oyuna koymak istediğiniz özel bir **oyun adı** var mı, yoksa şimdilik *Block Clash* ile mi başlayalım?
2. Haftalık sıralamanın sıfırlanma zamanı **her Pazar 23:59 (Türkiye saati)** uygun mu, yoksa farklı bir gün/saat mi istersiniz?

Planı onaylarsanız hemen **Faz 1** projesini oluşturup tüm mekanikleri sıfırdan kodlamaya başlıyorum!
