# KuboClash Ekonomi ve Oyun Matematiği Tasarımı (Faz 2)

Bu belge Faz 2 kapsamında yeniden tasarlanan bulmaca, macera, 1v1 VS MMR ve Kupa/Yetenek/Mağaza ekonomisinin tek kaynak–gider akışını, simülasyon taban–sonuç karşılaştırmalarını (`tools/sim/runAll.ts`) ve olasılık/adil oyun kanıtlarını içerir.

---

## 1. Tek Kaynak–Gider (Source–Sink) Ekonomi Tablosu

| Sistem | Tür | Girdi / Maliyet | Çıktı / Ödül | Günlük / Sezonluk Sınır & Anti-Farm | Kod Kaynağı |
|---|---|---|---|---|---|
| **Klasik Mod** | Kaynak | Ücretsiz oyun | `0–25🏆` (`calculateClassicTrophies`), `Altın Ateş Küpü`: `+2🏆`/küp (`placePieceAndResolve` & `applyAbilityBomb`), Kumbara: `+10` / `+18🏆` (skor ≥ 500) | Skor < 500 → `0🏆`; temel koşu başı tavan `25🏆`; `score_surge_25` ve `liveEvent` liderlik tablosuna yazılmaz | `src/engine/scoring.ts`, `src/ui/PlayArena.tsx`, `src/ui/App.tsx` |
| **Macera (20 Bölüm + Yıldız Sandıkları)** | Kaynak | Ücretsiz oyun | İlk bitiriş: bölüm ödülü + yıldız bonusu (`0 / +4 / +10🏆`); tekrar: `max(2, yıldızArtışı × 5)🏆`; 4 Yıldız Sandığı: `40 / 75 / 120 / 220🏆` + yetenek | Tekrar bitirmede tam ödül ödenmez (yıldız artışı yoksa sabit `2🏆`); bitiş modalı gerçek ödemeyi gösterir | `src/systems/levels.ts`, `src/ui/PlayArena.tsx`, `src/ui/App.tsx` |
| **1v1 VS (Dereceli / Açık / Özel)** | Kaynak | Ücretsiz düello | Dereceli galibiyet: `baseWinTrophies × hızÇarpanı × meydanOkuma`; teselli ödülü; Sezon sonu lig ödülü | Dereceli olmayan odalar (`public_room` %50 kupa, `private_room` %40 kupa) `0 MMR`; yenilgide hedef skorun < %25'i = `0🏆` | `src/engine/scoring.ts`, `src/systems/vsModes.ts` |
| **Günlük Görevler & Giriş Serisi** | Kaynak | Aktif oyun & giriş | 3 günlük görev + Tüm Görevler Sandığı + 7 günlük giriş serisi kupası | Türkiye saati (`UTC+3`) anahtarı + `maxSeenDateKey` saat geri alma kilidi | `src/systems/dailyQuests.ts` |
| **Günün Masası (Daily Tournament)** | Kaynak | Standart Klasik koşu | Günlük sıralamaya göre kupa | `liveEvent` (Bomba Yağmuru vb.) koşuları Günün Masası'na dahil edilmez | `src/systems/dailyTournament.ts`, `src/ui/App.tsx` |
| **Canlı Etkinlikler (`liveEvents`)** | Kaynak | Etkinlik koşusu | Eşik ödülü (kupa + yetenek) | Standart Klasik liderlik tablosu ve haftalık en iyi skordan izole | `src/systems/liveEvents.ts`, `src/ui/App.tsx` |
| **Kulüp Ortak Sandığı** | Kaynak | Kulüp içi satır temizleme | Ortak kupa sandığı | Kulüp sandığı dönem limiti | `src/systems/clubSystem.ts` |
| **Kubo Pass (20 Kademe)** | Karma (Gider/Kaynak) | Ücretsiz veya **Altın Pass `450🏆`** (veya IAP `₺69,99` + `+50🏆`) | Ücretsiz yol: `+484🏆` + `8` yetenek; Altın yol: **`+264🏆` direkt (`13 + kademe×2`)** + `16` yetenek + `3` blok seti (`6.150🏆` katalog değeri) + T20 `aurora-forge` | Sezon 1 net Altın kupa akışı: **`-186🏆`** (kupa basma döngüsü yerine kozmetik/yetenek değeri); tekrar sezonlarda kopya dönüşüm `+240🏆` (`+54🏆` net) | `src/systems/kuboPass.ts` |
| **Şans Çarkı (Lucky Wheel)** | Karma (Gider/Kaynak) | Günlük `1` ücretsiz · Günde en fazla **`1` ödüllü video** · Ücretli **`90🏆`** | Kupa (`+60 / +120 / +250`), `+2 Bomba`, İksirler (`48.97%` oranında); Çark kupa EV = `45.355🏆/çevirme` | Ücretli çevirme net kupa EV = **`-44.645🏆`** (kupa yakıcı); günlük reklamlı çevirme **`1/gün`** (`MAX_DAILY_WHEEL_AD_SPINS = 1`) ile reklam arbitrajı kapatıldı | `src/systems/luckyWheel.ts`, `src/ui/LuckyWheelModal.tsx` |
| **Kubo Kumbara (Piggy Bank)** | Kaynak (IAP) | Oyunlardan biriken bonus; kırılım `250–600🏆` (`₺29,99`) | Dolu kırılımda biriken kupa | Kapasite `600🏆`, minimum kırılım `250🏆`; Google Play sunucu doğrulaması + tek kullanımlık token koruması | `src/systems/piggyBank.ts` |
| **Ödüllü Video Reklamlar** | Kaynak | İsteğe bağlı video | Günlük kupa (`+10🏆`), yetenek (`+1`), Klasik 4×4 kurtarma | Toplam günlük reklam sınırı **`3/gün`** (`DAILY_REWARDED_AD_LIMIT`); Şans Çarkı alt sınırı **`1/gün`** | `src/systems/rewardedAds.ts`, `src/systems/luckyWheel.ts` |
| **Mağaza (Kozmetik & Paketler)** | Gider | Kupa (`73.100🏆` tam katalog / `66.950🏆` Pass hariç) veya TL paketler (`₺24,99–₺169,99`) | `11` satın alınabilir vitrin tema + `15` blok görünümü + yetenek/kupa paketleri | Tüm `TL_STORE_BUNDLES` paketleri artık yalnızca aktif boyalı `.webp` temaları kullanır (`priceTRY` sabit) | `src/systems/storeBundles.ts`, `src/systems/themes.ts` |

---

## 2. Faz 2 Önce / Sonra Simülasyon Karşılaştırması

Koşullar: Deterministik `pnpm run sim` paketi (`puzzleSim`: 500 Klasik + 500 Bomba Yağmuru/mod; `adventureSim`: 20 bölüm × 200 deneme × 2 mod = 8.000 deneme; `vsMmrSim`: 1.000 oyuncu/kazanma oranı × 3 sezon × 120 maç + 500 bot/derece; `economySim`: 365 gün × 4 kohort + 100.000 Şans Çarkı çevirmesi).

### 2A. Bulmaca ve Seri Matematiği (`puzzleSim.ts`)

| Mod / Metrik | Faz 0–1 Taban (`d2f0f71`) | Faz 2 Sonrası (`overhaul/v2`) | Değişim & Yorum |
|---|---:|---:|---|
| **Klasik — Ortalama / Medyan Skor** | 120.303 / 133.317 | 128.385 / 143.949 | S3 dalga kurtarması tahtayı açtığı için tutarlı oyun akışı; `P95` tavan skoru `211.877 → 184.228` (**-13.0%**) ile tavan enflasyonu kırıldı |
| **Klasik — Seri Çarpanı Tavanı** | 30.0× | **12.0×** | Erken seri (`1–10`: `1.0× → 7.03×`) korundu; aşırı P95 uç skorlar dengelendi |
| **Klasik — Genel S3 Çözülemezlik** | 0.22% (`3.81%` @ %50–69 doluluk, `16.67%` @ %70+) | **0.01%** (`0.04%` @ %50–69, **`0.00%`** @ %70+) | `canTrayWaveBeSolved` + Slot 2 yenilemesi adaletsiz taşmayı neredeyse sıfırladı |
| **Bomba Yağmuru — Genel S3 Çözülemezlik** | 0.05% (`1.92%` @ %50–69, `15.38%` @ %70+) | **0.00%** (`0.00%` @ %50–69, `0.00%` @ %70+) | Yüksek dolulukta adil dalga sürekliliği |

### 2B. Macera 20 Bölüm Kalibrasyonu (`adventureSim.ts`)

- **Taban `<35%` (0 Yetenek) Bayraklı Bölümler:** `[8 (%9.0), 10 (%2.5), 13 (%0.0), 14 (%15.5), 15 (%0.5), 18 (%0.0), 19 (%12.5), 20 (%0.0)]` (**8 bölüm kilitli**)
- **Faz 2 Sonrası `<35%` Bayraklı Bölümler:** **`[]` (0 Yetenek) ve `[]` (1 Yetenek)** (**0 bayraklı bölüm!**)

| Bölüm | Adı | Taban 0Ab% | Faz 2 0Ab% | Faz 2 1Ab% | Yapılan Değişiklik |
|---:|---|---:|---:|---:|---|
| 8 | Kor Geçidi | 9.0% | **83.5%** | 94.5% | `maxMoves: 20 → 26`, hedef `1500/8 → 1200/6` |
| 10 | Sıcak Zincir | 2.5% | **77.5%** | 98.5% | `maxMoves: 22 → 28`, hedef `1850/9/6 → 1400/7/4` |
| 13 | Kül Fırtınası | 0.0% | **92.5%** | 100.0% | `maxMoves: 24 → 30`, hedef `2300/11/6 → 1700/8/4` |
| 14 | Volkan Lordu | 15.5% | **49.5%** | 86.0% | Merkez buz kilidi kaldırıldı, hedef `2900/15/10 → 2200/11/8` |
| 15 | Zümrüt Avlu | 0.5% | **76.0%** | 96.5% | `maxMoves: 22 → 30`, hedef `2400/10/6 → 1750/8/4` |
| 18 | Kusursuz Hamle | 0.0% | **76.0%** | 96.5% | `maxMoves: 25 → 32`, hedef `3000/13/8 → 2100/9/6` |
| 19 | Muhafızların Sınavı | 12.5% | **44.5%** | 84.0% | Merkez buz kilidi kaldırıldı, hedef `3800/18/10 → 2400/12/8` |
| 20 | Zümrüt İmparator | 0.0% | **56.0%** | 85.5% | `maxMoves: 28 → 36`, hedef `4200/18/12 → 2600/11/8` |

### 2C. VS MMR Sezon Sıfırlaması ve Bot Hızı (`vsMmrSim.ts`)

1. **Sezon Sıfırlama Sürekliliği (`calculateSeasonSoftResetMmr`):**
   - **Taban:** Eşikler arası sıçramalar vardı (`300: +100`, `700: +100`, `1200: +100`, `1800: +40`).
   - **Faz 2 Sonrası:** Tüm eşiklerde (`300→150`, `700→310`, `1200→535`, `1800→835`, `2500→1150`, `3300→1430`) **jumpDelta = `+0`**, `0..4500` arası tam monoton sürekli eğri (birim testle kanıtlandı).
2. **Üst Lig Bot Temposu (`matchOpponentForRating`):**
   - `2100` (Usta): `1320ms` (`25.2s` → 1500 puan)
   - `2900` (Büyük Usta): `1320ms` → **`1150ms`** (`22.0s` → 1500 puan)
   - `3600` (Efsane): `1320ms` → **`1000ms`** (`19.1s` → 1500 puan)

### 2D. 365 Günlük Ekonomi & Kubo Pass & Çark Reklam Sınırı (`economySim.ts`)

| Kohort | Taban Günlük 🏆 | Faz 2 Günlük 🏆 | Taban Doygunluk | Faz 2 Doygunluk | Yorum |
|---|---:|---:|---:|---:|---|
| **Casual F2P** | 128.6 | **128.5** | >365g (572g tahmini) | >365g (573g tahmini) | Günlük sıradan oyuncu akışı korundu |
| **Core F2P** | 492.4 | **470.4** | 135. Gün | 135. Gün | Kubo Pass altın yol net basımı kapatıldı |
| **Ad-Max F2P** | 652.8 (3 çark reklamı/g) | **525.4** (`1` çark reklamı/g) | 104. Gün | **125. Gün** | Yıllık çark kupa arbitrajı `62.560🏆 → 29.510🏆` (**-52.8%**) düşürüldü |
| **Pass + Piggy Spender** | 607.3 | **590.7** | 107. Gün | **104. Gün** | Ödeyen kullanıcı hız avantajı korundu |

- **Kubo Pass Altın Yol Dengesi:** Maliyet `250🏆 → 450🏆`; Altın yol direkt kupa `520🏆 → 264🏆`; Sezon 1 net kupa **`+270🏆 → -186🏆`** (özel `aurora-forge` tema + 3 skin + 16 yetenek için dengeli kupa gideri).

---

## 3. Şans Çarkı (Lucky Wheel) Olasılık Eşitliği (100.000 Çevirme)

`piggyAndWheel.test.ts` ve `tools/sim/economySim.ts` içinde doğrulandı (`Max |Sapma| = 0.231% ≤ 0.50%`, ücretli çevirme maliyet `90🏆`, kupa EV `45.355🏆`, net EV `-44.645🏆`):

| Dilim | Ağırlık | Teorik Oran | UI Gösterilen | 100k Simülasyon | Mutlak Sapma |
|---|---:|---:|---:|---:|---:|
| `+60 Kupa` | 20 | 20.00% | 20.0% | 19.943% | 0.057% |
| `+%20 Kupa İksiri` | 16 | 16.00% | 16.0% | 15.946% | 0.054% |
| `+2 Bomba` | 12 | 12.00% | 12.0% | 11.972% | 0.028% |
| `+120 Kupa` | 11 | 11.00% | 11.0% | 11.070% | 0.070% |
| `+%25 Skor İksiri` | 13 | 13.00% | 13.0% | 12.927% | 0.073% |
| `Cephanelik İksiri` | 12 | 12.00% | 12.0% | 12.231% | 0.231% |
| `+%50 Kupa İksiri` | 8 | 8.00% | 8.0% | 7.869% | 0.131% |
| `+250 JACKPOT` | 8 | 8.00% | 8.0% | 8.042% | 0.042% |
