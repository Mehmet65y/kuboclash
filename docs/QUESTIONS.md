# KuboClash — GATE 1 Açık Sorular & Karar Bekleyen Noktalar

> **Hazırlayan:** Ajan 1 (Referans Analisti)  
> **Amaç:** Kod veya varlık üretimine (Ajan 2 ve sonrası) geçmeden önce eksik referansları ve art-direction tercihlerini netleştirmek. Varsayım yapılmamıştır; aşağıdaki soruların kullanıcı/proje sahibi tarafından yanıtlanması beklenmektedir.

---

## 1. Eksik Referans Klasörü & Görsel Referanslar
- **Bulgu:** Proje dizininde (`C:\Users\taha\.gemini\antigravity\scratch\kuboclash`) `/references` klasörü bulunmamaktadır. Ayrıca önceki Visual QA `browser_evidence` klasörüne bu oturumda erişilememiştir. Kullanıcı yüklemelerinde ise yalnızca 2 dikey tema sahnesi (`emerald-palace` taş kemer/fenerler, `ocean-reef` su altı güneş hüzmeleri) görülebilmiştir (3. yükleme olan PNG dosyası sunucu paneli ekran görüntüsüdür).
- **Soru 1:** `/references` klasörü oluşturup içine doğrudan örnek alınmasını istediğiniz **referans oyun ekran görüntüleri** (ör. Block Blast!, Royal Match, Woodoku veya başka bir oyunun menü/tahta/mağaza ekranları) eklemek istiyor musunuz, yoksa mevcut `public/themes/*.jpg` sahneleri + Block Blast / Royal Match standardı mı baz alınacak?

## 2. Ana Görsel Stil & Blok Yüzey Tercihi
- **Bulgu:** `docs/ART_BIBLE.md` içinde **Seçenek A (Mat Stylized 3D — "Toy-Crafted Seramik & Taş")** önerilmiştir; ancak oyunda aynı anda `candy`, `crystal`, `wood`, `pixel`, `magma`, `obsidian` dahil **14 farklı blok skini** bulunmaktadır.
- **Soru 2:** Varsayılan imza blok görünümümüz (`classic`) için hangisini ana hedef olarak kilitleyelim?
  - **A)** Mat-saten "Toy-Crafted Seramik / Yumuşak Taş" (göz yormayan, Royal Match dokunsallığı)
  - **B)** Parlak "Kristal / Jöle Şeker" (Block Blast tarzı daha yüksek cam/jöle parlaklığı)
  - **C)** Sıcak "Ahşap / Doğal Taş" (Woodoku dokunsallığı)

## 3. 18 Tema Arka Planı & 14 Skin Kapsamı (Kritik Kapsam Sorusu)
- **Bulgu:** `public/themes/` içinde **11 yüksek detaylı boyama `.jpg`** (`classic-arena`, `crafted-wood`, `candy-kingdom`, `cyber-tokyo`, `emerald-palace` vb.) ile **7 basit geometrik `.svg`** (`galactic-core.svg`, `bamboo-zen.svg`, `sakura-shrine.svg`, `pirate-cove.svg`, `pharaoh-tomb.svg`, `viking-fjord.svg`, `moonlit-witch.svg`) arasında çok büyük bir kalite uçurumu vardır.
- **Soru 3:** Bu durumu sonraki ajanlarda nasıl çözelim?
  - **Seçenek 3A (Tam Standart):** 7 SVG temanın tamamı da boyama/2.5D JPG illüstrasyon standardına yükseltilsin (18 temanın hepsi aynı kalitede olsun).
  - **Seçenek 3B (Odaklı İmza Seti):** Mağazada 1 ana imza stil + en güçlü 6–8 boyama JPG tema öne çıkarılsın, zayıf SVG temalar ya sadeleştirilip birleştirilsin ya da sonraki faza bırakılsın.

## 4. Tipografi & İkonografi Tercihi
- **Bulgu:** Mevcut projede `Fredoka` + `Plus Jakarta Sans` (`index.html`, `tokens.ts`, `styles.css`) kullanılmaktadır.
- **Soru 4:** İkincil gövde fontu olarak mevcut `Plus Jakarta Sans` mı korunsun, yoksa daha yuvarlak ve `Fredoka` ile uyumlu `Nunito` fontuna mı geçilsin?
- **Soru 5:** `HomeScreen.tsx`, `PlayArena.tsx` ve `App.tsx` alt navigasyonundaki tüm ince çizgili Lucide ikonları (`Map`, `Award`, `Flame`, `Infinity`, `Home`, `ShoppingBag`), kalın konturlu/3D özel `GameIcons.tsx` ikonlarıyla tamamen değiştirilsin mi?

## 5. Fever Fazları (Seri 3–5) Renk Politikası
- **Bulgu:** `src/styles.css` (`.arena-phase-atmosphere.phase-3/4/5`) ve `src/design/tokens.ts` yüksek serilerde ekran kenarlarını mor-pembe-cyan neon renklere boyamaktadır.
- **Soru 6:** Yüksek serilerde (Faz 3–5) bu mor/pembe neon atmosfer tamamen kaldırılıp yerine **Kraliyet Altını / Sıcak Amber / Aktif Tema Rengi** tabanlı daha rafine bir enerji efekti mi getirilsin?

## 6. Yetenek / Mantık Modülü Seçimi (`[MANTIK_SKILL_ADI]`)
- **Bulgu:** Sonraki aşamada UI ve görsel sistemlerin üzerine eklenecek davranış/oyun hissi katmanı için kullanılacak mantık/skill odağının netleştirilmesi gerekmektedir.
- **Soru 7:** Ajan 2 ve Ajan 3 aşamalarında görsel revizyona paralel olarak hangi `[MANTIK_SKILL_ADI]` kapsamı aktif edilsin? (Örn. sadece `game-feel` + `kuboclash-block-puzzle` görsel/hissiyat cilası mı, yoksa ek olarak `puzzle-genre` / `sound-effects` / `3d-ui` mantık kuralları da devrede mi olacak?)
