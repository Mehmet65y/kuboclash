# KuboClash — Varlık Kaynak ve Lisans Envanteri (`PROVENANCE.md`)

> **Amaç:** Oyunda kullanılan tüm görsel, yazı tipi, simge ve ses varlıklarının özgün kaynağını, üretim aracını/scriptini ve lisans durumunu izlemek (kopyalanmış 3. taraf karakter/arayüz sıfırdır).  
> **Taban Tarihi:** 2026-12-15 (`overhaul/v2` / `6494835`)

---

## 1. Blender MCP ile Üretilen Özgün 3D Sprite Varlıkları (`public/assets/3d/`)

### 1A. Faz 3 — Royal Gem & Forged Gold (Alternatif A, Cycles + AgX) Dikey Dilim Varlıkları

Kullanıcı tarafından Faz 3.1'de seçilen **Alternatif A (`Royal Gem & Forged Gold`)** doğrultusunda canlı Blender 5.3.1 Cycles + AgX + 135° ışık rig'i ile `art-source/render_vertical_slice_v2.py` üzerinden şeffaf `RGBA` WebP (`2x` ve `1x/`), `7×1` sprite atlası ve `9:16` Colosseum sahnesi olarak üretilmiştir.

| Grup | `2x` Dosyalar (`public/`) | `1x` Kopyalar (`1x/` veya `thumbs/`) | Kaynak `.blend` & Script | Lisans / Köken |
|---|---|---|---|---|
| **Sanat Yönü Karşılaştırması** | `docs/art-direction/style-{a-royal-gem,b-artisan-ceramic}.png` (`.webp`) | — | [`art-source/render_art_direction_compare.py`](../../art-source/render_art_direction_compare.py), `style_a_royal_gem.blend`, `style_b_artisan_ceramic.blend` | Özgün KuboClash üretimi (ticari kullanım serbest) |
| **7 Mücevher Karo + `7×1` Atlas** | `assets/3d/block-tile-{sky,rose,amber,emerald,violet,orange,teal}.webp` (`256×256`), `block-tiles-classic-atlas.webp` (`1792×256`, `25,440 B`) | `assets/3d/1x/block-tile-*.webp` (`128×128`), `1x/block-tiles-classic-atlas.webp` (`896×128`, `7,932 B`) | [`art-source/render_vertical_slice_v2.py`](../../art-source/render_vertical_slice_v2.py), [`art-source/v2_vertical_slice_royal_gem.blend`](../../art-source/v2_vertical_slice_royal_gem.blend) | Özgün KuboClash üretimi |
| **Kahraman Blok Kümesi + Bomba + Sandık** | `assets/3d/sample-block-set.webp` (`10,186 B`), `powerup-bomb.webp` (`16,146 B`), `sample-chest.webp` (`13,814 B`) (`512×512`) | `assets/3d/1x/sample-block-set.webp`, `powerup-bomb.webp`, `sample-chest.webp` (`256×256`) | [`art-source/render_vertical_slice_v2.py`](../../art-source/render_vertical_slice_v2.py), [`art-source/v2_vertical_slice_royal_gem.blend`](../../art-source/v2_vertical_slice_royal_gem.blend) | Özgün KuboClash üretimi |
| **Lig Armaları (Dikey Dilim)** | `assets/3d/sample-league-crest.webp` (`15,676 B`), `crest-bronze.webp` (`15,096 B`) (`512×512`) | `assets/3d/1x/sample-league-crest.webp`, `crest-bronze.webp` (`256×256`) | [`art-source/render_vertical_slice_v2.py`](../../art-source/render_vertical_slice_v2.py), [`art-source/v2_vertical_slice_royal_gem.blend`](../../art-source/v2_vertical_slice_royal_gem.blend) | Özgün KuboClash üretimi |
| **Klasik Arena Teması** | `themes/classic-arena.webp` (`720×1280`) | `themes/thumbs/classic-arena.webp` (`360×640`) | [`art-source/render_vertical_slice_v2.py`](../../art-source/render_vertical_slice_v2.py), [`art-source/v2_theme_classic_arena.blend`](../../art-source/v2_theme_classic_arena.blend) | Özgün KuboClash üretimi |

### 1B. Faz 0–1 Taban Varlıkları (Faz 3.3 Seri Üretimde Güncellenecek Kalan Varlıklar)

Önceki prosedürel Blender Python (`bmesh` + EEVEE) scriptleriyle üretilmiş olup Dikey Dilim dışındaki kalemler Faz 3.3 seri üretim kapısında **Royal Gem & Forged Gold** standardına yükseltilecektir:

| Grup | Varlık Dosyaları | Üretim Scripti & `.blend` Kaynağı | Lisans / Köken |
|---|---|---|---|
| **Ek Blok Seti Örnekleri (`512×512`)** | `block-set-emerald.webp`, `block-set-gold.webp` | [`art-source/render_aaa_all.py`](../../art-source/render_aaa_all.py) | Özgün KuboClash üretimi |
| **Diğer 6 Lig Arması (`512×512`)** | `crest-{silver,gold,master,grandmaster,legend,emperor}.webp` | [`art-source/render_aaa_all.py`](../../art-source/render_aaa_all.py) | Özgün KuboClash üretimi |
| **Diğer 2 Güçlendirme (`512×512`)** | `powerup-{ice,prism}.webp` | [`art-source/render_aaa_all.py`](../../art-source/render_aaa_all.py) | Özgün KuboClash üretimi |
| **Diğer Ödül / Ekonomi (`512×512`)** | `trophy-royal.webp`, `crown-royal.webp`, `lucky-wheel.webp`, `piggy-bank.webp` | [`art-source/render_aaa_all.py`](../../art-source/render_aaa_all.py), [`art-source/studio_aaa_v2.py`](../../art-source/studio_aaa_v2.py) | Özgün KuboClash üretimi |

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
