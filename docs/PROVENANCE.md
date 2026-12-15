# KuboClash — Varlık Kaynak ve Lisans Envanteri (`PROVENANCE.md`)

> **Amaç:** Oyunda kullanılan tüm görsel, yazı tipi, simge ve ses varlıklarının özgün kaynağını, üretim aracını/scriptini ve lisans durumunu izlemek (kopyalanmış 3. taraf karakter/arayüz sıfırdır).  
> **Taban Tarihi:** 2026-12-15 (`overhaul/v2` / `6494835`)

---

## 1. Blender MCP ile Üretilen Özgün 3D Sprite Varlıkları (`public/assets/3d/`)

Tamamı bu projede yazılan özgün prosedürel Blender Python (`bmesh` + EEVEE PBR) scriptleriyle Blender 5.3.1 ortamında üretilmiş, şeffaf `RGBA` WebP olarak dışa aktarılmıştır (`26` dosya, toplam `283,578 byte`).

| Grup | Varlık Dosyaları | Üretim Scripti & `.blend` Kaynağı | Lisans / Köken |
|---|---|---|---|
| **7 Seramik Blok Karosu (`256×256` Ortho)** | `block-tile-{sky,rose,amber,emerald,violet,orange,teal}.webp` | [`art-source/render_aaa_all.py`](../../art-source/render_aaa_all.py), [`art-source/kuboclash_aaa_assets.blend`](../../art-source/kuboclash_aaa_assets.blend) | Özgün KuboClash üretimi (ticari kullanım serbest) |
| **3 Blok Seti Kümesi (`512×512`)** | `sample-block-set.webp`, `block-set-emerald.webp`, `block-set-gold.webp` | [`art-source/render_aaa_all.py`](../../art-source/render_aaa_all.py) | Özgün KuboClash üretimi |
| **8 Lig Arması (`512×512`)** | `crest-{bronze,silver,gold,master,grandmaster,legend,emperor}.webp`, `sample-league-crest.webp` | [`art-source/render_aaa_all.py`](../../art-source/render_aaa_all.py) | Özgün KuboClash üretimi |
| **3 Güçlendirme (`512×512`)** | `powerup-{bomb,ice,prism}.webp` | [`art-source/render_aaa_all.py`](../../art-source/render_aaa_all.py) | Özgün KuboClash üretimi |
| **5 Ödül / İlerleme (`512×512`)** | `sample-chest.webp`, `trophy-royal.webp`, `crown-royal.webp`, `lucky-wheel.webp`, `piggy-bank.webp` | [`art-source/render_aaa_all.py`](../../art-source/render_aaa_all.py), [`art-source/studio_aaa_v2.py`](../../art-source/studio_aaa_v2.py) | Özgün KuboClash üretimi |

## 2. Tipografi (`public/fonts/`)

| Aile | Dosyalar | Alt Kümeler | Lisans | Durum |
|---|---|---|---|---|
| **Baloo 2** (`500–800`) | `public/fonts/baloo-2-*.woff2` (8 dosya) | `latin`, `latin-ext` | SIL Open Font License 1.1 (OFL) | Kiril / Arapça / CJK eksik (Faz 4'te çözülecek) |
| **Nunito** (`400,600–900`) | `public/fonts/nunito-*.woff2` (10 dosya) | `latin`, `latin-ext` | SIL Open Font License 1.1 (OFL) | Kiril / Arapça / CJK eksik (Faz 4'te çözülecek) |

## 3. Tema Arka Planları & Küçük Resimler (`public/themes/` & `public/icons/`)

| Grup | Dosyalar | Kaynak / Durum | Faz 3 / Faz 6 Aksiyonu |
|---|---|---|---|
| **13 Boyalı `.webp` Tema + Önizleme** | `aurora-forge`, `candy-kingdom`, `classic-arena`, `crafted-wood`, `cyber-tokyo`, `desert-mirage`, `emerald-palace`, `glacier-peak`, `golden-empire`, `ocean-reef`, `royal-observatory`, `sky-citadel`, `volcanic-core` (`+ thumbs/*.webp`) | Önceden üretilmiş KuboClash tema illüstrasyonları (kaynak proje dosyası repoda `.blend`/kaynak dışı — Faz 3'te Blender veya belgelenmiş özgün sahnelerle doğrulanacak) | Katalogla tam senkronizasyon & tek ışık standardı denetimi |
| **7 Emekli `.svg` Tema** | `bamboo-zen.svg`, `galactic-core.svg`, `moonlit-witch.svg`, `pharaoh-tomb.svg`, `pirate-cove.svg`, `sakura-shrine.svg`, `viking-fjord.svg` | Erken prototip prosedürel SVG'ler (mağaza paketlerinde halen referanslı!) | Faz 2/3'te temizlenecek |
| **Eski PNG / Vektör İkonlar** | `public/icons/3d-gem.png` (`110,143 B`), `public/icon-512.svg` (`1,682 B`), `src/ui/GameIcons.tsx`, `lucide-react` | `3d-gem.png` eski PNG; `GameIcons.tsx` özgün inline SVG; `lucide-react` ISC Lisansı | Faz 3'te `3d-gem.png` Blender WebP ile değiştirilecek; `lucide-react` kaldırılacak |

## 4. Ses & Müzik (`src/render/audio.ts`)

- **Durum:** Repoda hiç `.mp3`, `.ogg` veya `.wav` ses dosyası yoktur.
- **Mevcut Kaynak:** %100 çalışma zamanı prosedürel Web Audio API sentezi (`src/render/audio.ts`, özgün kod, harici telif/lisans yükü yok).
- **Faz 4 Hedefi:** `ctx.currentTime` zamanlayıcısı + özgün/belgeli (CC0/özel sentez veya ACE-Step özgün müzik stemleri lisansı doğrulanmış) ses/müzik katmanları eklendikçe bu tabloya tam hash + lisans kaydı işlenecektir.
