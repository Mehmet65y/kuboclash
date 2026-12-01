# KuboClash — Studio Art Bible & Görsel Mimari Analizi

> **Rol:** Art Direction, UI/UX & Teknik Sanat Rehberi  
> **Görsel Stil:** **Toy-Crafted Stylized 3D** *(4 yüzeyli eğimli parlak bloklar + mat taş/slate-stone arayüz kartları + Kraliyet Mavisi marka kimliği)*  
> **Hedef Kalite:** Royal Match dokunsallığı, Block Blast okunabilirliği, Supercell siluet netliği, Tetris Effect ritmik geri bildirim hissi  
> **Varsayımlar:** Proje dikey (portrait `max-width: 440px`, 9:16 mobil ekran) HTML5 Canvas + React/CSS yığını üzerinde 60 FPS hedefler; `PROJECT_CONTEXT.md` içindeki kilitli tasarım kuralları (dark-glass AI görünümü yasağı, saf `#FFFFFF` kart yasağı, temaların yalnızca oynanışta açılması) değişmez anayasa kabul edilir.

---

## ADIM 1: Mevcut Proje & Referans Analizi

Mevcut kod tabanı (`src/render/drawBlock.ts`, `src/render/BoardCanvas.tsx`, `src/render/PieceMini.tsx`, `src/systems/themes.ts`, `src/ui/PlayArena.tsx`, `src/styles.css`) incelendiğinde yakalanan güçlü temeller ve "AI/şablon" hissini sıfırlamak için kapatılması gereken teknik sanat açıkları şunlardır:

### 1. Blok Render Yapısı (`src/render/drawBlock.ts`)
- **Mevcut Durum:** 4 yüzeyli yamuk bevel (üst parlak, sol orta-açık, sağ gölgeli, alt derin koyu), orta yükseltilmiş plato ve ince koyu dış kontur mevcut. Ancak gölge `rgba(0,0,0,0.34)` (saf siyah) kullanıyor, her karede sıfırdan gradient + path çiziliyor (sprite cache yok) ve yüzeyde hiç mikro doku olmadığı için bloklar yakından "dijital steril plastik" görünüyor.
- **Hedef Standart:**
  - **Tek Işık Yönü (Sol Üst 135°):** Tüm blok yüzleri, tepsi parçaları, UI butonları ve paneller aynı sol-üst ışık kaynağını paylaşır.
  - **3+ Katmanlı Fiziksel Yüzey:** Ana renk + sol-üst parlak highlight şeridi + paletin kendi koyu tonundan türetilmiş alt gölge kenarı (saf siyah yasak) + `%2.5` opaklıkta organik mikro-kum/taş doku varyasyonu.
  - **Köşe & Bevel Oranı:** `radius = bs * 0.22` (piksel skinde `2px`), `bevel = bs * 0.165`, komşu blokların birbirine karışmaması için `1.35px` koyu lacivert dış kontur.
  - **60 FPS Performans:** Statik blok gövdesi `(skinId, colorIndex, sizeBucket)` bazlı offscreen sprite cache üzerinde tek sefer pişirilir; yalnızca animasyonlu özel efektler (`bomb` fitil kıvılcımı, `prism` yıldız nabzı, `galaxy` yıldız parıltısı) kare başına çizilir.

### 2. Izgara Tasarımı (`src/render/BoardCanvas.tsx`)
- **Mevcut Durum:** 8×8 tahta `12px` iç boşlukla oyuk hücrelere sahip, ancak dış düşme gölgesi `rgba(0,0,0,0.48)` kullanıyor ve 4×4 kadrant çizgisi tüm temalarda sabit opaklıkta kalıyor.
- **Hedef Standart:**
  - **Oyuk vs. Oturan Blok Kontrastı:** Boş hücreler iç gölgeli oyuk (`cellEmpty` + `cellEmptyInner` + ince üst-iç gölge) gibi görünerek blokların içine fiziksel olarak "oturduğu" hissini verir.
  - **Oranlar:** Tahta padding `12px`, hücre içi marj `3.6%`, 8×8 tahta boyutu viewport yüksekliği ve genişliğine göre dinamik (`min(100%, 396px, calc(100dvh - 300px))`).
  - **Çerçeve:** Sol-üst ışık yansımalı 3D kalıp çerçeve; gölge her zaman koyu safir/lacivert tonu (`rgba(7, 13, 34, 0.52)`).

### 3. Blok Renk Sistemi (`src/systems/themes.ts` & `src/design/tokens.ts`)
- **Mevcut Durum:** 7 renk mevcut (`sky`, `rose`, `amber`, `emerald`, `violet`, `orange`, `teal`), ancak her rengin 4 tonluk tam token seti (yüzey, üst highlight, alt gölge, glow/temizleme) merkezi değildi ve renk körlüğü için sekonder şekil ipucu bulunmuyordu.
- **Hedef Standart:**
  - **7 Uyumlu Mücevher/Arcade Rengi:** Aynı doygunluk ve parlaklık ailesinden seçilmiş 7 renk; her renk için 4 token (`surface`, `topHighlight`, `bottomShadow`, `clearGlow`).
  - **Renk Körlüğü Okunabilirliği:** Küçük ekranda ve renk görüşü farklı oyuncular için her rengin merkez platosunda `%14` opaklıkta ultra-ince kabartma mikro-işaret (`dot`, `diamond`, `bar`, `ring`, `cross`, `chevron`, `twin`) bulunur — estetiği bozmadan tonları ayırt ettirir.

### 4. Geri Bildirim & Sürükleme Hissi (`PlayArena.tsx` & `BoardCanvas.tsx`)
- **Mevcut Durum:** Geçerli yerleşimde hayalet önizleme ve satır/sütun parlaması var, ancak parça tahta üstünde **geçersiz bir yere** götürüldüğünde oyuncu hiçbir görsel uyarı almıyor; tepsi parçaları hareketsiz (nefes alma/yaylanarak geliş yok); sürüklenen parça yeterince yükselmiyor.
- **Hedef Standart:**
  - **Geçerli / Geçersiz Yerleştirme Göstergesi:** Geçerli konumda yarı saydam hayalet blok + temizlenecek hatlarda nabız atan altın/tema çerçevesi; tahta içinde geçersiz konumda ise mercan-kırmızı çerçeveli hata hayaleti (`invalidPlacement`).
  - **Sürükleme & Bırakma:** Parmak altı görünürlük için `62px` touch lift offset + `1.06×` ölçek büyümesi + palet tonlu alt gölge; bırakınca `180ms` squash & stretch oturma animasyonu.
  - **Tepsi Canlılığı:** Yeni 3'lü set geldiğinde sıralı yaylanarak giriş (`0ms / 60ms / 120ms` overshoot spring) ve beklemede hafif nefes alma (`2.8s` düşük genlikli `1.0 -> 1.022`).

### 5. HUD & Ekran Mimarisi (`PlayArena.tsx`, `HomeScreen.tsx`)
- **Mevcut Durum:** Üst barda geri butonu, skor/rekor ve doğrudan sıfırlama butonu var. Klasik/Macera modunda gerçek bir **Duraklat / Ayarlar (Pause)** modalı yok; Game Over modalı "Yeni Rekor" kutlamasını ayırt etmiyor ve metin renklerinde `--muted` / kırmızı buton kontrast tutarsızlıkları var.
- **Hedef Standart:**
  - **Tipografi Hiyerarşisi (Max 2 Font):** Başlık/Skor/Kombo için **Fredoka** (kalın, koyu lacivert konturlu, `tabular-nums`), ikincil metinler için **Plus Jakarta Sans**.
  - **Oyun İçi HUD:** Sol üstte Geri, ortada yüksek kontrastlı Skor + (Klasik'te) Rekor + Kombo/Seri rozeti, sağ üstte **Duraklat / Ayarlar** butonu (Ses, Müzik, Yeniden Başlat, Ana Menüye Dön, Devam Et).
  - **Game Over & Yeni Rekor:** Kısa dramatik arka plan kararması + yaylanan kart girişi + yeni rekor kırıldığında altın "YENİ REKOR!" şeridi.

### 6. Arka Plan & Kontrast Stratejisi
- **Kural:** Menülerde marka imzası **Kraliyet Mavisi**, sadece oyun içinde seçili tema arka planı (`8` yüksek çözünürlüklü boyama JPG). Tüm tema sahnelerinin orta %55'i sakin/koyu tutularak 8×8 tahtanın her blok skininde net ayrışması sağlanır.

### 7. Juice & Performans Bütçesi (`src/render/vfx.ts`)
- **Koreografi:** Satır/sütun temizlemede `1) Hücre Parlama Flash (60ms) -> 2) Sıralı Dalga Kırılma -> 3) Dönen Renkli Parçacıklar + Şok Dalgası -> 4) Ölçekli Mikro Sarsıntı`.
- **Kombo & Övgü Yazıları:** Düz `strokeText` yerine çok katmanlı arka plan şeridi/patlama yıldızı + çift katmanlı koyu lacivert kontur + üst parlama vurgulu **Fredoka** övgü rozetleri (`HARİKA!`, `MÜKEMMEL!`, `MUHTEŞEM!`, `EFSANE!`, `TAM TEMİZLİK!`).
- **Performans Bütçesi:** Maksimum eşzamanlı parçacık sayısı `MAX_PARTICLES = 120`, sprite cache ile sıfır kare düşüşü (60 FPS).
