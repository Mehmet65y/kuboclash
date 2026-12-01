# KuboClash — Oracle Cloud "Always Free" (0 TL/Ay) Sunucu Kurulum Rehberi

Bu rehberle **hiç uyumayan, verileri silinmeyen ve ücretsiz HTTPS/WSS (`wss://`) destekli** 7/24 online sunucunu kurabilirsin.

---

## Adım 1: Oracle Cloud Hesabı & Ücretsiz VM Açma
1. Oracle Cloud Free Tier hesabı aç (kart doğrulaması ister, **Always Free** limitinde kaldığın sürece **0 TL** çeker).
2. **Compute → Instances → Create Instance**:
   - **Image:** `Ubuntu 24.04` (veya `22.04`)
   - **Shape:** **Ampere ARM (`VM.Standard.A1.Flex`)** *(Always Free: 1–2 OCPU, 6–12 GB RAM fazlasıyla yeter)* veya `VM.Standard.E2.1.Micro`.
   - **SSH Key:** Private key (`.key`) dosyasını bilgisayarına indir.
   - Public IPv4 adresini not al (örnek: `130.61.XX.XX`).

---

## Adım 2: Portları Açma (Oracle Cloud'da EN KRİTİK ADIM!)
Oracle Cloud'da portların açılması için **hem Panel hem Ubuntu içi** iki yerden izin verilmelidir:

1. **Oracle Paneli:** Instance sayfası → **Subnet** → **Default Security List** → **Add Ingress Rules**:
   - Source CIDR: `0.0.0.0/0`
   - IP Protocol: `TCP`
   - Destination Port Range: `80,443,8787`
2. **Ubuntu İçi (`iptables`):** Sunucuya SSH ile bağlandıktan sonra şunu çalıştır:
   ```bash
   sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 80 -j ACCEPT
   sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 443 -j ACCEPT
   sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 8787 -j ACCEPT
   sudo netfilter-persistent save || sudo iptables-save | sudo tee /etc/iptables/rules.v4
   ```

---

## Adım 3: Projeyi Sunucuda Başlatma (Docker veya Node.js)

### Seçenek A — Node.js + PM2 ile Hızlı Kurulum (Önerilen)
```bash
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt-get install -y nodejs
sudo npm install -g pnpm pm2
```
Proje dosyalarını sunucuya attığın klasörün içinde:
```bash
pnpm install
pnpm run build
pm2 start "pnpm run server:prod" --name kuboclash
pm2 save
pm2 startup
```
*(Sunucu restart olsa bile `pm2` oyunu otomatik ayağa kaldırır ve `server/data/leaderboard.json` korunur.)*

### Seçenek B — Docker Compose ile Tek Komut Kurulum
```bash
docker compose up -d --build
```

---

## Adım 4: Domain Almadan Ücretsiz HTTPS + WebSocket (`wss://`)
Android ve modern tarayıcılar canlıda şifreli bağlantı (`https://` ve `wss://`) ister. Domainin yoksa **`sslip.io` + Caddy** ile tamamen ücretsiz SSL alırsın:

```bash
sudo apt install -y debian-keyring debian-archive-keyring apt-transport-https curl
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | sudo gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' | sudo tee /etc/apt/sources.list.d/caddy-stable.list
sudo apt update && sudo apt install -y caddy
```
`/etc/caddy/Caddyfile` içine `SUNUCU_IP` yerine kendi Public IP'ni yaz:
```caddyfile
130.61.XX.XX.sslip.io {
  reverse_proxy 127.0.0.1:8787
}
```
Sonra başlat:
```bash
sudo systemctl reload caddy
```
Test et: Tarayıcıdan `https://130.61.XX.XX.sslip.io/api/health` adresini açtığında `{"ok":true,...}` dönüyorsa sunucun dünyaya açılmış demektir!

---

## Adım 5: Oyunu & Android'i Canlı Sunucuya Bağlama
Bilgisayarındaki proje kökünde `.env.production.example` dosyasını `.env.production` olarak kopyala ve kendi adresini yaz:
```env
VITE_API_URL=https://130.61.XX.XX.sslip.io
VITE_WS_URL=wss://130.61.XX.XX.sslip.io/ws
```
Sonra build & Android senkronizasyonunu çalıştır:
```powershell
pnpm.cmd run android:sync
```
Artık hem webdeki oyuncular doğrudan `https://130.61.XX.XX.sslip.io` üzerinden oynayabilir hem de Android APK/AAB dosyan canlı 1v1 odalara bağlanır.
