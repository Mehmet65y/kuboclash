# KuboClash — Faz 3 Google Play Store Yayın & İmzalama Rehberi

Bu rehber, `com.kuboclash.game` Android uygulamasını imzalı **Android App Bundle (.aab)** olarak derlemek, Google Play Billing ürünlerini ve isteğe bağlı ödüllü reklamları yapılandırmak için gerekli tüm adımları içerir.

---

## 1. Google Play Console Ürün Kimlikleri (In-App Products)

`src/systems/storeBundles.ts` ve `src/systems/billing.ts` içindeki SKU tanımları Play Console'da birebir şu kimliklerle açılmalıdır:

| Google Play Product ID | Paket Adı | Tür | Önerilen TR Fiyatı |
| :--- | :--- | :--- | :---: |
| `com.kuboclash.bundle_starter_champ` | Başlangıç Şampiyon Paketi | Tek Seferlik (Non-consumable) | ₺39,99 |
| `com.kuboclash.bundle_ice_fire` | Buz & Volkan Düello Paketi | Tek Seferlik (Non-consumable) | ₺74,99 |
| `com.kuboclash.bundle_imperial_collection` | Saray & Gökyüzü Koleksiyonu | Tek Seferlik (Non-consumable) | ₺119,99 |
| `com.kuboclash.bundle_ability_boost` | Bölüm Ustası Yetenek Paketi | Tüketilebilir (Consumable) | ₺29,99 |
| `com.kuboclash.pack_trophies_small` | Kupa Kesesi (+450 Kupa) | Tüketilebilir (Consumable) | ₺24,99 |
| `com.kuboclash.pack_trophies_chest` | Şampiyon Kupa Sandığı (+1.250 Kupa) | Tüketilebilir (Consumable) | ₺59,99 |

> [!IMPORTANT]
> **Sunucu Makbuz Doğrulama:** `server/index.ts` içinde `POST /api/billing/verify` uç noktası hazırdır. Canlı yayında Google Play Developer API (`androidpublisher v3` → `purchases.products.get`) hizmet hesabı kimlik bilgilerini bu uç noktaya bağlayın.

---

## 2. İsteğe Bağlı Ödüllü Reklam (AdMob Rewarded)

KuboClash'ta **oyun akışını bölen zorunlu geçiş reklamı yoktur**. Yalnızca Mağaza içinde kullanıcı isterse tıklayabileceği günlük 3 hakla sınırlı ödüllü video (`src/systems/rewardedAds.ts`) bulunur:

- **Varsayılan Test Birimi:** `ca-app-pub-3940256099942544/5224354917` (Google resmi Android test ID'si)
- **Canlı Yayın Değişkeni:** `.env.production` içine `VITE_ADMOB_REWARDED_ID=ca-app-pub-XXXX/YYYY` ekleyin.
- **Native AdMob Eklentisi:** Android projesinde `@capacitor-community/admob` eklendikten sonra `AndroidManifest.xml` içine `com.google.android.gms.ads.APPLICATION_ID` meta-data kaydını ekleyin.

---

## 3. Upload Keystore Oluşturma ve İmzalı AAB Derleme

1. **Keystore oluşturun (yalnızca ilk kez, güvenli yerde yedekleyin):**
   ```powershell
   keytool -genkey -v -keystore android/kuboclash-upload.jks -keyalg RSA -keysize 2048 -validity 10000 -alias kuboclash-release
   ```
2. **`android/keystore.properties` dosyasını oluşturun:**
   `android/keystore.properties.example` dosyasını `android/keystore.properties` olarak kopyalayıp kendi şifrelerinizi yazın (`.gitignore` ile korunur).
3. **Web + Capacitor senkronizasyonu ve AAB derlemesi:**
   ```powershell
   pnpm.cmd run android:sync
   cd android
   .\gradlew.bat bundleRelease
   ```
   İmzalı çıktı şu konumda oluşur:
   `android/app/build/outputs/bundle/release/app-release.aab`

---

## 4. Google Play Store Mağaza Metinleri & Görsel Kontrol Listesi

### Mağaza Metni (Türkçe)
- **Uygulama Adı:** KuboClash — 8x8 Blok & 1v1 VS
- **Kısa Açıklama (≤ 80 karakter):**
  `Adil 8x8 blok bulmaca! 1v1 canlı düellolar, haftalık lig ve özel arenalar.`
- **Uzun Açıklama Özeti:**
  - Adil parça dağıtım algoritmasıyla sürükleyici 8×8 blok bulmaca
  - **1v1 VS Arenası:** Her iki oyuncuya birebir aynı deterministik parça sırası (yetenekler kapalı, saf beceri & hız!)
  - **Haftalık Lig:** Her Pazar 23:59 (UTC+3) sıfırlanır; 1. olana özel *Altın İmparatorluk* teması ve koleksiyon tacı
  - **Macera & Özel Bloklar:** Bomba (3×3), Çift Katmanlı Buz ve Prizma zincirleri
  - **Akışı Bölen Reklam Yok:** Yalnızca isteğe bağlı ödüllü video seçeneği

### Gerekli Görsel Varlıklar
- [ ] **Uygulama İkonu:** 512×512 PNG (`public/icon-512.svg` referansından export)
- [ ] **Özellik Grafiği (Feature Graphic):** 1024×500 PNG
- [ ] **Telefon Ekran Görüntüleri:** En az 4 adet 1080×1920 portre ekran görüntüsü (Ana Sayfa, Klasik Oyun, 1v1 VS Düello, Mağaza/Tema Önizleme)
- [ ] **Gizlilik Politikası URL'si & Veri Güvenliği Formu:** Yerel profil, skor sıralaması ve satın alma makbuzları beyanı
