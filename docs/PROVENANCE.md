# KuboClash — Varlık Kaynak ve Lisans Envanteri (`PROVENANCE.md`)

> **Amaç:** Oyunda kullanılan tüm görsel, yazı tipi, simge ve ses varlıklarının özgün kaynağını ve lisans durumunu izlemek (kopyalanmış 3. taraf karakter/arayüz sıfırdır).  
> **Durum Notu (2026-12-17):** Blender MCP / 3D sprite hattı durdurulmuş ve `art-source/` ile `public/assets/3d/` kaldırılmıştır. Oyun saf 2D Canvas prosedürel bloklar, özel vektör SVG ikonlar (`src/ui/GameIcons.tsx`), boyalı `.webp` tema sahneleri (`public/themes/`) ve `docs/art-direction/` Faz 1 sanat yönü çapa görsellerine dayalı Karma 2D Hattına sabitlenmiştir.

---

## 1. Prosedürel 2D Canvas Blok & Özel Taş Çizimi (`src/render/`)

- **Blok Yüzeyleri & Skin'ler:** `src/render/drawBlock.ts` içinde HTML5 Canvas 2D API ile çalışma zamanında prosedürel olarak çizilir ve offscreen sprite cache (`tileSpriteCache`) ile önbelleğe alınır (`classic`, `crystal`, `pixel`, `emerald`, `magma`, `gold`, `galaxy`, `candy`, `wood`, `cyber`, `sakura`, `pearl`, `amber`, `obsidian`, `starlight`, `titanium`).
- **Özel Taşlar:** `bomb`, `ice`, `prism`, `gold_cup` katmanları doğrudan 2D Canvas vektör çizimiyle üretilir; harici görsel isteği yapmaz.
- **Lisans / Köken:** Özgün KuboClash kodu (ticari kullanım serbest).

## 2. Vektör İkonlar & UI Simgeleri (`src/ui/GameIcons.tsx` & `public/icons/`)

| Grup | Dosyalar / Bileşenler | Kaynak / Lisans |
|---|---|---|
| **Özel 2D Vektör İkon Ailesi** | `src/ui/GameIcons.tsx` (lig armaları, taç, güçlendirmeler, UI ikonları) | Özgün KuboClash inline SVG |
| **Sandık, Taç, Kupa & Safir PNG Simgeleri** | `public/icons/3d-chest.png`, `public/icons/3d-crown.png`, `public/icons/3d-trophy.png`, `public/icons/3d-gem.png` | KuboClash özgün UI simge paketi |
| **Uygulama Simgesi** | `public/icon-512.svg` | Özgün KuboClash vektör simgesi |
| **UI Yardımcı İkonları** | `lucide-react` | ISC Lisansı |

## 3. Tema Arka Planları & Küçük Resimler (`public/themes/`)

| Grup | Dosyalar | Kaynak / Lisans |
|---|---|---|
| **13 Boyalı `.webp` Tema + Önizleme** | `aurora-forge`, `candy-kingdom`, `classic-arena`, `crafted-wood`, `cyber-tokyo`, `desert-mirage`, `emerald-palace`, `glacier-peak`, `golden-empire`, `ocean-reef`, `royal-observatory`, `sky-citadel`, `volcanic-core` (`+ thumbs/*.webp`) | Özgün KuboClash boyalı `.webp` tema illüstrasyonları (`classic-arena.webp` dahil 3D öncesi boyalı sürümde) |
| **7 `.svg` Tema** | `bamboo-zen.svg`, `galactic-core.svg`, `moonlit-witch.svg`, `pharaoh-tomb.svg`, `pirate-cove.svg`, `sakura-shrine.svg`, `viking-fjord.svg` | Özgün prosedürel SVG tema sahneleri |

## 4. Tipografi (`public/fonts/`)

| Aile | Dosyalar | Alt Kümeler | Lisans |
|---|---|---|---|
| **Baloo 2** (`500–800`) | `public/fonts/baloo-2-*.woff2` (8 dosya) | `latin`, `latin-ext` | SIL Open Font License 1.1 (OFL) |
| **Nunito** (`400,600–900`) | `public/fonts/nunito-*.woff2` (10 dosya) | `latin`, `latin-ext` | SIL Open Font License 1.1 (OFL) |

## 5. Ses & Müzik (`src/render/audio.ts`)

- **Durum:** Repoda `.mp3`, `.ogg` veya `.wav` ses dosyası yoktur.
- **Kaynak:** %100 çalışma zamanı prosedürel Web Audio API sentezi (`src/render/audio.ts`, özgün kod, harici telif/lisans yükü yok).

## 6. Faz 1 Sanat Yönü Seçenekleri (`docs/art-direction/`)

| Dosya | Açıklama | Üretim Aracı & Tarih | Lisans / Ticari Koşul & Denetim |
|---|---|---|---|
| `docs/art-direction/concept-a-royal-craft.jpg` | **SEÇİLEN YÖN (LOCKED — 2026-12-17):** Alternatif 1 — Mat Seramik & Kraliyet Taşı (`9:16` konsept) | Antigravity yerleşik `image-generator` (Nano Banana), `2026-12-17` | Kullanıcı tarafından Faz 1 görsel yönü olarak onaylandı; görsel içinde **0 yazı/buton** doğrulandı. Nihai üretim varlıklarında servis ticari kullanım şartı kontrol edilecektir. |
| `docs/art-direction/concept-b-luminous-crystal.jpg` | Arşiv / Seçilmeyen Alternatif 2 — Parlak Arcade Kristal (`9:16` konsept) | Antigravity yerleşik `image-generator` (Nano Banana), `2026-12-17` | Seçilmedi (`art-direction` arşivi); görsel içinde **0 yazı/buton** doğrulandı. |

