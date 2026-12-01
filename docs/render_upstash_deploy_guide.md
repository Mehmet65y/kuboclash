# KuboClash — %100 Ücretsiz & Kartsız Online Sunucu (Render + Upstash)

Kredi/banka kartı girmeden **0 TL** maliyetle **hem 7/24 çalışan Web/1v1 VS sunucusu** kurabilir hem de **sıralama + arkadaş kayıtlarının asla silinmemesini** sağlayabilirsin.

---

## Adım 1: Sıralamayı Saklayacak Ücretsiz Veritabanı (Upstash — Kartsız, 0 TL)
1. **[https://upstash.com/](https://upstash.com/)** adresine git ve GitHub/Google hesabınla giriş yap *(kart istemez)*.
2. **Create Database**:
   - Name: `kuboclash`
   - Region: **Europe (Frankfurt)** *(Türkiye için en hızlısı)*
   - Plan: **Free**
3. Veritabanı sayfasında **REST API** bölümünden şu 2 değeri kopyala:
   - `UPSTASH_REDIS_REST_URL`
   - `UPSTASH_REDIS_REST_TOKEN`

---

## Adım 2: Online Oyun Sunucusunu Yayınla (Render — Kartsız, 0 TL)
1. Projeyi GitHub’da bir depoya (repo) yükle.
2. **[https://dashboard.render.com/](https://dashboard.render.com/)** adresinden GitHub ile giriş yap *(kart istemez)*.
3. **New + → Web Service** (veya Blueprint → `render.yaml` seç):
   - **Runtime:** `Node`
   - **Plan:** `Free` (`$0/month`)
   - **Build Command:** `pnpm install && pnpm run build`
   - **Start Command:** `pnpm run server:prod`
   - **Environment Variables (Ortam Değişkenleri):**
     - `NODE_ENV` = `production`
     - `UPSTASH_REDIS_REST_URL` = *(Upstash’tan kopyaladığın URL)*
     - `UPSTASH_REDIS_REST_TOKEN` = *(Upstash’tan kopyaladığın Token)*
4. **Deploy Web Service** butonuna bas. Yayın bitince örneğin `https://kuboclash-server.onrender.com` linkin oluşur!

### Doğrulama
Tarayıcıdan `https://SENIN-UYGULAMAN.onrender.com/api/health` adresini açtığında:
```json
{ "ok": true, "cloudPersistence": true, ... }
```
`"cloudPersistence": true` görüyorsan **sunucu yeniden başlasa veya uyusa bile sıralama & arkadaşların asla silinmeyecek!**

---

## Adım 3 (İsteğe Bağlı): Sunucunun Hiç Uyumaması İçin
Render Free sunucuyu 15 dakika kimse girmezse uyutur. Ücretsiz ve kartsız **[UptimeRobot](https://uptimerobot.com/)** üzerinden her 10 dakikada bir `https://SENIN-UYGULAMAN.onrender.com/api/health` adresine ping attırırsan sunucu sürekli uyanık kalır (gün içinde bekleme olmaz).

---

## Adım 4: Oyunu ve Android'i Bu Sunucuya Bağlama
Proje kökündeki `.env.production.example` dosyasını `.env.production` olarak kopyala ve kendi Render linkini yaz:
```env
VITE_API_URL=https://SENIN-UYGULAMAN.onrender.com
VITE_WS_URL=wss://SENIN-UYGULAMAN.onrender.com/ws
```
Ardından `pnpm.cmd run android:sync` çalıştırdığında artık mobil uygulaman da web siten de bu kalıcı bulut sunucusuna bağlanır.
