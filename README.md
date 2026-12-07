# KuboClash — Block Puzzle & 1v1 VS

React + TypeScript + Vite + Capacitor (Android) tabanlı blok bulmaca ve gerçek zamanlı 1v1 VS oyunu.

## Masaüstünde Kaldığı Yerden Devam Etmek İçin

Bu klasörü masaüstünde Antigravity ile workspace olarak açtıktan sonra yeni bir sohbete şu komutu yapıştırmanız yeterlidir:

```text
Bu projedeki README.md ve HANDOFF.md dosyalarını incele; oradaki kurallara ve mevcut duruma sadık kalarak kaldığımız yerden devam edelim.
```

## Kurulum & Çalıştırma

```bash
pnpm install            # Bağımlılıkları yükler
pnpm test               # Vitest birim testleri (son durumda 13 dosya / 42 test geçti)
pnpm run server         # Çok oyunculu arka uç (http://127.0.0.1:8787)
pnpm run dev            # Vite geliştirme sunucusu (http://127.0.0.1:5174/)
pnpm run android:sync   # TypeScript + Vite build + Capacitor Android senkronizasyonu
```

## Güncel Durum & Yapılanlar
Tüm son özellikler, hata düzeltmeleri, önemli dosya haritası ve Studio Art Bible kuralları [HANDOFF.md](./HANDOFF.md) dosyasında özetlenmiştir (son commit: `f40e17a`).
