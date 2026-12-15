# KuboClash — Faz 0 Oyun Matematiği ve Ekonomi Denetim Raporu (`AUDIT_MATH.md`)

> **Denetim Tarihi:** 2026-12-15 (`overhaul/v2` taban `6494835`)  
> **Kapsam:** Çekirdek parça üretimi, skor eğrisi, özel bloklar, 1v1 VS & MMR, 20 bölümlük Macera, ekonomi kaynak/gider akışı ve Şans Çarkı oran doğrulaması.

---

## Özet Tablo: Kritik Matematik & Ekonomi Bulguları

| ID | Bulgu | Öncelik | Kod Kanıtı |
|---|---|---|---|
| **MATH-001** | **Live Event & İksir Liderlik Enflasyonu:** `bomb_rain` (`%48` özel taş oranı) ve `score_surge_25` (`1.25×` skor çarpanı) doğrudan sıralamalı Klasik / Haftalık / Global liderlik tablolarına yazılıyor. | **P0** | `src/ui/App.tsx:893-916`, `src/ui/PlayArena.tsx:1565` |
| **MATH-002** | **VS Disconnect MMR Kaçırma + Sıra Kapısı Eksikliği:** Kopma/çıkışta istemci `localStorage` MMR'ı düşmüyor (`hello` ile ezilebilir); `higher_challenge` canlı PvP'de rakip MMR > kendi MMR şartını zorlamıyor; `minMmrRequired` (`300`/`700`) sunucuda kontrol edilmiyor. | **P0** | `server/matchmaker.ts:223-231,756-761`, `src/ui/VsLobbyScreen.tsx:276,632`, `PlayArena.tsx:2433` |
| **MATH-003** | **VS Bot Erken Teslimat/Ölüm Zaferi Açığı:** Bota karşı 2. kez sıkışınca oyuncu skorda öndeyse botun kalan süresini beklemeden anında **insan galibiyeti + hız bonusu** yazıyor; canlı PvP'de ise sağ kalan rakip devam ediyor. | **P0** | `src/ui/PlayArena.tsx:1271-1275`, `server/matchmaker.ts:563-567` |
| **MATH-004** | **IAP Paketleri Emekli SVG Satıyor & Haftalık #1 Ödülünü Deliyor:** 5 mağaza paketi emekli `.svg` tema içeriyor; `bundle_cosmic_mega` iki ayrı tema yerine tek `sky-citadel` veriyor; `bundle_ancient_nord` (`pharaoh-tomb`) Haftalık `#1` özel ödülü `golden-empire`'a dönüşüyor. | **P0** | `src/systems/storeBundles.ts`, `src/design/tokens.ts:585-593`, `src/systems/economy.ts:460-465` |
| **MATH-005** | **Kubo Pass Altın Negatif Gider (Arbitraj) & Katalog Doyumu:** `250`🏆 karşılığında **`520`🏆 (`+270`🏆 net kâr)** + `1,360`🏆 eşdeğeri güç + `6,150`🏆 skin + `golden-empire` veriyor; F2P ayda `~11.5k–16k`🏆 kazanıp tüm `66,950`🏆 kozmetik kataloğunu 4–6 ayda tüketiyor. | **P0** | `src/systems/kuboPass.ts`, `src/systems/themes.ts`, `src/systems/dailyQuests.ts` |
| **MATH-006** | **Parça Dalgası (`S_3`) & Macera Lv 20 Tıkanıklığı:** `generateTray` yalnız Slot 0 sığmasını garantiliyor (3 parçanın tamamının sıralı çözülebilirliği yok); Macera Lv 20 (`18` satır, `12` buz, `28` hamle) güç harcamadan matematiksel darboğazda; Replay sonunda tam ödül gösterip 2🏆 veriyor. | **P1** | `src/engine/pieces.ts:158-233`, `src/systems/levels.ts`, `src/ui/PlayArena.tsx:982` |

---

## 2A. Çekirdek Bulmaca Matematiği

### 1. Parça Üretimi (`src/engine/pieces.ts`)
- **29 Şekil, `TOTAL_WEIGHT = 198`:** `1–3` hücreli `%41.41` (`82/198`), `4` hücreli `%44.44` (`88/198`), `5+` hücreli `%14.14` (`28/198`); beklenen ortalama parça boyutu $\mathbb{E}[\text{hücre}] = \mathbf{3.697}$.
- **Üretim Modları:** `strictSeeded = true` (1v1 VS) tüm slotları saf `SeededRng` ile çeker (yalnız 5+ hücreli taş en fazla 1 adet). Klasik/Macera Slot 0'ı `canDefFit(grid, def)` içinden seçer (gizli merhamet/ceza profili **yok**), ancak Slot 1–2 tahtaya göre doğrulanmadığından parçalı tahtada (%40–70 doluluk) 0 geçerli 3'lü permütasyon üretebilir.

### 2. Skor, Seri & Özel Taşlar (`src/engine/scoring.ts`, `src/engine/board.ts`)
- **Seri Çarpanı (`getStreakMultiplier(s)`):** $s \ge 2$ için $\min(30,\; 1 + 0.35(s-1) + 0.04(s-1)(s-2))$. **`30.00×` tavanına $s = 25$ hamlesinde ulaşılıyor** (ekonomideki `s >= 22` notu hatalı!). `s=25`, 2 satır çapraz + 1 bomba tek hamlede **`17,617` puan** üretiyor.
- **Klasik Kupa Formülü:** $S < 500 \to 0$, $S \ge 500 \to \min(25, \lfloor S / 400 \rfloor)$.
- **Güçler & Özel Taş Tutarsızlıkları:**
  - `hold` yeteneği şemada var ancak UI/motor karşılığı yok (`0` stok).
  - `applyAbilityBomb` (`board.ts:268-272`) `iceHp=2` buz taşını tek seferde kırıyor (eritmiyor) ve `PlayArena.tsx:1532` bomba ile temizlenen `gold_cup` için `+2` kupa ödülünü atlıyor.
  - Güçlendirmeler (Döndür `35`🏆, Yenile `70`🏆, Bomba `100`🏆) VS'te kapalı ama Klasik'te açık; $30\times$ seriyi sınırsız koruyup skor tablosu enflasyonuna yol açıyor.

### 3. VS, MMR & Bot Kalibrasyonu (`vsModes.ts`, `vsBot.ts`, `scoring.ts`)
- **Asimetrik MMR Enflasyonu:** Kazanç (`+14..+28` taban + `+0..+9` hız + `1.15×` meydan okuma) kayıptan (`-12..-24` × `0.65–1.0` kayıp serisi yumuşatma × `0.80` çaba indirimi + lig tabanı koruması) yüksek olduğu için `%50` galibiyet oranı dahi 1.800+ MMR'a tırmanıyor.
- **Sezon Sıfırlaması:** `300 / 700 / 1200 / 1800` sınırlarında `+40` ile `+100` MMR arası kesintili sıçrama var; `RankRoadmapModal.tsx:204` aylık sezon ödülünü yanlışlıkla `"Haftalık"` gösteriyor.
- **Bot Ölçeği:** `VsBotRunner` açıkça `"BOT"` etiketi taşıyor (dürüstlük kuralına uygun), ancak hızı `>= 1800` MMR'da (`1320ms`) sabitleniyor (4.200 İmparator botuyla 1.800 Usta botu aynı hızda).

### 4. Macera Modu (`src/systems/levels.ts`)
- **20 Bölüm (`Lv 1–20`), 3 Dünya:** Tüm buz hücreleri `targetIceBreak` ile birebir uyumlu; toplam kampanya ilk tamamlama **`1,263`🏆 + 6 güç**.
- **Çözülebilirlik Eksikliği:** Rastgele `Date.now()` tohumu kullanılıyor, otomatik çözücü doğrulaması yok; özellikle **Lv 20** (`28` hamle, `18` satır, `12` buz, `4,200` puan) ~99 yerleştirilen hücreyle 144 hücrelik satır hedefi istediği için ağır çoklu satır veya güç harcaması olmadan darboğaz yaratıyor.

---

## 2B. Ekonomi & Şans Çarkı Oranları

### 1. Şans Çarkı (`src/systems/luckyWheel.ts` vs `LuckyWheelModal.tsx`)
Tüm 8 dilim ağırlık toplamı `100` ve koddaki `pickWeightedWedgeIndex()` dağılımı arayüzdeki yüzdelerle **%100 birebir eşleşiyor**:
- `%20` `+60`🏆 · `%16` `+20%` Kupa İksiri · `%12` `+2` Bomba · `%11` `+120`🏆 · `%13` `+25%` Skor İksiri · `%12` Şans Tılsımı (+1'er güç) · `%8` `+50%` Kupa İksiri · `%8` `+250`🏆 Jackpot.
- **Saf Kupa Beklenen Değeri (EV):** **`45.20`🏆/çeviri** (+ `48.60`🏆 eşdeğeri güç + `0.37` iksir). Ücretli `90`🏆 çevirme `-44.80`🏆 net giderken, **reklamlı çark çevirme** aynı günlük 3 reklam sınırını paylaşan Mağaza reklam ödülünden (`10`🏆) **4.52 kat** fazla saf kupa ödüyor.

### 2. Kaynak vs Gider Dengesi & `ECONOMY_BALANCE.md` Farkları
- **Günlük Aktif F2P Geliri:** Reklamsız `~330–380`🏆/gün (Görevler `117` + Giriş Serisi `45.7` + Çark `45.2` + Canlı Etkinlik `47.5` + Turnuva `~40–90` + Oyun/Kulüp/Pass); 3 Çark Reklamı ile **`~490–550`🏆/gün** + **`~43` ücretsiz güç/hafta**.
- **Gider Çöküşü:** Ücretsiz bol güç akışı `35/70/100`🏆 güç satışını gereksizleştiriyor; Kubo Pass Altın `+270`🏆 kâr dağıtıyor; aktif F2P oyuncu tüm `66,950`🏆 kozmetik kataloğunu (belgedeki yanlış `66,900` değil) **4–6 ayda** bitiriyor.

---

## Faz 2 Simülasyon Planı (`tools/sim/`)

1. `tools/sim/puzzleSim.ts`: 100k Klasik oyun simülasyonu (`S_3` dalga çözülemezlik oranı, `30×` seri dağılımı, Altın Ateşi kupa oranı, `bomb_rain` vs normal skor farkı).
2. `tools/sim/adventureSim.ts`: Bölüm 1–20 × 10k koşu (0 güç vs 1–2 güç başarı oranı, yıldız dağılımı, Lv 8/18/20 yeniden kalibrasyonu).
3. `tools/sim/vsMmrSim.ts`: 10k oyuncu × çoklu sezon MMR kayması, yumuşatma etkisi ve bot hız basamak kalibrasyonu.
4. `tools/sim/economySim.ts`: 365 günlük 4 oyuncu profili (Gündelik F2P / Aktif F2P / Reklamlı F2P / Pass+Kumbara) ile kupa enflasyonu, katalog doyum günü ve yeni Pass fiyatlandırması testi.
