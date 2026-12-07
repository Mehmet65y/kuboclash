# KuboClash — Devam / Devir Notu (Handoff)

**Son Commit:** `f40e17a` (`main`)

## Son Yapılanlar (Kronolojik)
- `cfe151f`: **Kraliyet Rasathanesi** & **Aurora Demirhanesi** 3D VFX temaları, özel sesli **Starlight** & **Titanium** 3D blok setleri ve 2 yeni IAP paketi eklendi.
- `089b1ac`: Dinamik **Flow & Tension** parça matematiği, **İlk Satın Alma Bonusu**, 3D yay animasyonu ve **Near-Miss** kurtarma arayüzü eklendi.
- `111ba3a`: **Altın Kumbara (Piggy Bank)**, **Şans Çarkı (Lucky Wheel)** ve mağaza blok sesi önizlemesi eklendi.
- `da22957`: Tipografi ve kontrast düzeltmeleri (5 yönlü ağır `text-shadow` ve faux-bold `Fredoka` temizlendi, pasif düğme okunurluğu artırıldı).
- `8bcc966`: 1v1 VS rakip arama ekranı canlı radar animasyonu, kural rozetleri ve iptal düğmesiyle yenilendi.
- `7d04aa9`: 1v1 VS maç sonu modalı `SEN` vs `RAKİP` skor bandıyla güçlendirildi, alt menüdeki `1v1 VS` etiketi `1v1` olarak kısaltıldı, oyun geneli ikincil metin kontrastları (`--ink-mid`, `VsLobbyScreen`, `LeaderboardScreen`) koyulaştırıldı.
- `123baa7`: Mağaza paket detay/önizleme modalları `createPortal(..., document.body)` ile alt menünün üzerine taşındı ve `.bundle-contents-list` içten kaydırılabilir yapılarak kısa ekranlarda `Satın Al` düğmesinin kesilmesi çözüldü.
- `f40e17a`: Ana menüdeki fırsat şeridine (`.home-flash-offer-bar`) tıklandığında mağazaya gitmek yerine doğrudan ortak `BundleInspectorModal` ([src/ui/BundleInspectorModal.tsx](src/ui/BundleInspectorModal.tsx)) penceresinin açılması sağlandı.

## Önemli Dosyalar
- **Ana Uygulama & Durum Yönetimi:** `src/ui/App.tsx`, `src/ui/HomeScreen.tsx`, `src/ui/ShopScreen.tsx`, `src/ui/BundleInspectorModal.tsx`
- **1v1 VS & Oyun Alanı:** `src/ui/VsLobbyScreen.tsx`, `src/ui/PlayArena.tsx`, `src/ui/LeaderboardScreen.tsx`
- **Tasarım & Stiller:** `src/design/tokens.ts`, `src/styles.css`
- **Monetizasyon, Tema & Retention Sistemleri:** `src/systems/storeBundles.ts`, `src/systems/themes.ts`, `src/systems/piggyBank.ts`, `src/systems/luckyWheel.ts`, `src/systems/billing.ts`
- **Çok Oyunculu Sunucu:** `server/` (Not: `server/data/leaderboard.json` ve `server/data/players.json` dosyalarını git commit'lerine dahil etme.)

## Çalıştırma & Doğrulama Komutları
```bash
pnpm test              # Vitest birim testleri (son durumda 13 dosya / 42 test geçti)
pnpm run android:sync  # tsc -b && vite build && cap sync android
pnpm run server        # Çok oyunculu arka uç (http://127.0.0.1:8787)
pnpm run dev           # Vite geliştirme sunucusu (http://127.0.0.1:5174/)
```

## Tasarım & Kod Kuralları
- Studio Art Bible: `#000000` / `rgba(0,0,0` yok, `backdrop-filter` yok, `lucide-react` yok, yalnızca `Fredoka` + `Nunito` fontları, dokunma hedefleri en az `44px`, dinamik sayaçlarda `tabular-nums`.
- Kullanıcıyla Türkçe ve kısa/net iletişim kur; değiştirilen dosyaları test + build ile doğrula.
