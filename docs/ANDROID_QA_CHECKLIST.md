# KuboClash — Gerçek Android Cihaz & Play Lisans Test Listesi (`v1.0.5` / `versionCode 7`)

> **Amaç:** Google Play Console Kapalı Test / Dahili Test kanalına yüklenen imzalı `.aab` (`com.kuboclash.game`) üzerinde Play Lisans Test Hesabı ile tüm kritik akışları doğrulamak.

---

## 1. Google Play Faturalandırma (Lisans Test Hesabı)

1. **Tek Seferlik Paket Satın Alma (`oneTimeOnly`):**
   - Test kartı (**Always approves**) ile satın al → `/api/billing/verify` doğrulaması → paket içeriği anında teslim edilir → Google Play'de `acknowledgePurchase` tamamlanır.
2. **Tüketilebilir Paket & Altın Kumbara (`piggy_bank` / `trophies`):**
   - Test kartı ile satın al → kupa/yetenek hesaba işlenir → `finishPurchase` (`consumeAsync`) çalışır → aynı paketi tekrar satın alabilmek gerekir.
3. **Altın Pass (`pass_gold`):**
   - Mağaza / Kubo Pass ekranından satın al → Altın kademe ödülleri açılır → uygulamayı kapatıp açıldığında kalıcıdır.
4. **İptal (`USER_CANCELED`):**
   - Ödeme sayfasında **Geri / İptal** seç → hiçbir ürün/kupa verilmez, kullanıcıya iptal bildirimi gösterilir, uygulama donmaz.
5. **Bekleyen Ödeme (`Slow test card, approves after a few minutes`):**
   - Bekleyen ödeme seç → ilk anda ürün verilmez (`"Ödeme onay bekliyor"` uyarısı) → birkaç dakika sonra ödeme Google Play tarafından onaylandığında uygulamayı **ön plana getir** (`appStateChange`) veya **Ayarlar → Satın Almaları Geri Yükle** butonuna bas → bekleyen ürün (`pendingConsumables`) doğrulanıp teslim edilir ve ardından tüketilir.
6. **Geri Yükleme & Çift Teslimat Engeli:**
   - **Satın Almaları Geri Yükle** butonuna art arda 2 kez bas → zaten teslim edilmiş `purchaseToken` ikinci kez kupa/ürün vermez (`processedPurchaseTokens` + sunucu `409`).

---

## 2. Ödüllü Reklamlar & UMP Rızası

1. **Tamamlanan Reklam:** Ödüllü reklamı sonuna kadar izle → yalnız `Rewarded` olayı sonrası ödül (kupa/yetenek/çark) verilir.
2. **Erken Kapatma:** Reklamı yarıda kapat → ödül verilmez, günlük reklam sayacı artmaz.
3. **UMP Gizlilik Tercihleri:** **Ayarlar → Reklam Gizlilik Tercihleri** → AB/AÇA test cihazında UMP rıza formu tekrar açılır.

---

## 3. Yaşam Döngüsü, Bağlantı & Mağaza Hazırlığı

1. **Arka Plan & Geri Tuşu:** Oyun ortasında Home tuşuna basıp geri dön → müzik/efektler düzgün duraklayıp devam eder; Android donanım geri tuşu duraklatma veya modalı kapatır.
2. **İnternetsiz Açılış:** Uçak modunda aç → Klasik ve Macera modları sorunsuz oynanır; yerel `localStorage` kaydı korunur; 1v1 VS çevrimdışı modda `BOT RAKİP` etiketiyle çalışır.
3. **1v1 VS Kopma / Yeniden Bağlanma:** Canlı 1v1 maçta ağ kesilip gelince WebSocket yeniden bağlanma veya temiz sonuç ekranı çalışır.
4. **Play Console Kontrolü:**
   - `versionCode: 7`, `versionName: "1.0.5"`
   - `public/privacy.html` URL'si Play Console **Gizlilik Politikası** ve **Data Safety → Veri Silme Bağlantısı** alanlarında tanımlı
   - Hedef kitle: **13+** (13 yaş altı seçili değil)
   - `app-ads.txt`: `google.com, pub-4891546606059045, DIRECT, f08c47fec0942fa0`
