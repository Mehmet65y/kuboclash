import { getLeagueForRating } from '../engine/scoring';
import { getCrownById } from './achievements';
import { copyPlainText } from './clipboard';
import { PlayerProfile } from './economy';

export interface ShareCardPayload {
  kind: 'classic' | 'vs' | 'adventure';
  profile: PlayerProfile;
  score: number;
  isNewRecord?: boolean;
  vsOpponentName?: string;
  vsOpponentScore?: number;
  vsWon?: boolean;
  adventureLevelId?: number;
  adventureStars?: number;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function buildShareText(payload: ShareCardPayload): string {
  const league = getLeagueForRating(payload.profile.vsRating);
  if (payload.kind === 'vs') {
    const outcome = payload.vsWon ? 'Kazandım' : 'Düello Tamamlandı';
    return `KuboClash 1v1 VS (${league.name}) — ${outcome}! ${payload.profile.username} ${payload.score.toLocaleString('tr-TR')} - ${(payload.vsOpponentScore ?? 0).toLocaleString('tr-TR')} ${payload.vsOpponentName ?? 'Rakip'} | Oyuncu ID: ${payload.profile.id}`;
  }
  if (payload.kind === 'adventure') {
    return `KuboClash Macera Bölüm ${payload.adventureLevelId ?? 1} — ${payload.adventureStars ?? 3}/3 Yıldız & ${payload.score.toLocaleString('tr-TR')} Puan! (${payload.profile.username} • ${league.name})`;
  }
  const recTag = payload.isNewRecord ? ' (YENİ REKOR!)' : '';
  return `KuboClash Klasik Modda ${payload.score.toLocaleString('tr-TR')} puana ulaştım${recTag}! Geçebilir misin? (${payload.profile.username} • ${league.name} • ID: ${payload.profile.id})`;
}

export async function renderShareCardBlob(payload: ShareCardPayload): Promise<Blob | null> {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  const W = 720;
  const H = 900;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const league = getLeagueForRating(payload.profile.vsRating);
  const crown = getCrownById(payload.profile.equippedCrown);

  // 135-deg Royal Sapphire background gradient
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#1e3a8a');
  bg.addColorStop(0.55, '#172554');
  bg.addColorStop(1, '#0c183e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle decorative glow circles
  const radial = ctx.createRadialGradient(W * 0.5, 190, 20, W * 0.5, 190, 320);
  radial.addColorStop(0, 'rgba(56, 189, 248, 0.28)');
  radial.addColorStop(1, 'rgba(12, 24, 62, 0)');
  ctx.fillStyle = radial;
  ctx.fillRect(0, 0, W, H);

  // Outer gold frame
  drawRoundedRect(ctx, 28, 28, W - 56, H - 56, 36);
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 5;
  ctx.stroke();

  // Brand header
  ctx.textAlign = 'center';
  ctx.font = "800 54px 'Baloo 2', 'Nunito', sans-serif";
  ctx.fillStyle = '#f8fafc';
  ctx.fillText('KUBO CLASH', W / 2, 118);

  // Subtitle pill
  drawRoundedRect(ctx, W / 2 - 170, 142, 340, 44, 22);
  ctx.fillStyle = '#0f2156';
  ctx.fill();
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.font = "800 20px 'Nunito', sans-serif";
  ctx.fillStyle = '#bae6fd';
  const modeTitle =
    payload.kind === 'vs'
      ? payload.vsWon
        ? '1v1 VS ZAFER KARTI'
        : '1v1 VS DÜELLO KARTI'
      : payload.kind === 'adventure'
        ? `MACERA BÖLÜM ${payload.adventureLevelId ?? 1} (${payload.adventureStars ?? 3}/3 YILDIZ)`
        : payload.isNewRecord
          ? 'KLASİK MOD • YENİ REKOR!'
          : 'KLASİK MOD SKOR KARTI';
  ctx.fillText(modeTitle, W / 2, 171);

  // Center Cream Pedestal Card
  drawRoundedRect(ctx, 64, 222, W - 128, 460, 32);
  const cardGrad = ctx.createLinearGradient(0, 222, 0, 682);
  cardGrad.addColorStop(0, '#f8fbff');
  cardGrad.addColorStop(1, '#dce6f7');
  ctx.fillStyle = cardGrad;
  ctx.fill();
  ctx.strokeStyle = '#93add8';
  ctx.lineWidth = 4;
  ctx.stroke();

  // Player Name & Prestige League Plate
  ctx.font = "800 34px 'Baloo 2', 'Nunito', sans-serif";
  ctx.fillStyle = '#111e42';
  ctx.fillText(payload.profile.username, W / 2, 288);

  drawRoundedRect(ctx, W / 2 - 160, 308, 320, 46, 23);
  ctx.fillStyle = '#172554';
  ctx.fill();
  ctx.strokeStyle = league.color;
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.font = "800 20px 'Baloo 2', 'Nunito', sans-serif";
  ctx.fillStyle = league.color;
  const crownSuffix = crown ? ` • ${crown.name}` : '';
  ctx.fillText(`${league.name.toUpperCase()} (${payload.profile.vsRating} MMR)${crownSuffix ? ' ★' : ''}`, W / 2, 338);

  // Giant Score Display
  ctx.font = "800 22px 'Nunito', sans-serif";
  ctx.fillStyle = '#475569';
  ctx.fillText(payload.kind === 'vs' ? 'DÜELLO SKORU' : 'TOPLAM SKOR', W / 2, 412);

  ctx.font = "800 88px 'Baloo 2', 'Nunito', sans-serif";
  ctx.fillStyle = '#1d4ed8';
  ctx.fillText(payload.score.toLocaleString('tr-TR'), W / 2, 502);

  if (payload.kind === 'vs') {
    ctx.font = "800 26px 'Baloo 2', 'Nunito', sans-serif";
    ctx.fillStyle = payload.vsWon ? '#15803d' : '#be123c';
    ctx.fillText(
      `Rakip (${payload.vsOpponentName ?? 'Oyuncu'}): ${(payload.vsOpponentScore ?? 0).toLocaleString('tr-TR')}`,
      W / 2,
      562
    );
  } else {
    ctx.font = "800 24px 'Nunito', sans-serif";
    ctx.fillStyle = '#b45309';
    ctx.fillText(
      `En İyi Rekor: ${Math.max(payload.profile.bestClassicScore, payload.score).toLocaleString('tr-TR')} • ${payload.profile.trophies.toLocaleString('tr-TR')} Kupa`,
      W / 2,
      562
    );
  }

  // Decorative 4 ceramic mini-blocks row inside card
  const blockColors = ['#38bdf8', '#f59e0b', '#4ade80', '#fb7185'];
  const startX = W / 2 - (blockColors.length * 46 + (blockColors.length - 1) * 12) / 2;
  blockColors.forEach((col, idx) => {
    const bx = startX + idx * 58;
    const by = 598;
    drawRoundedRect(ctx, bx, by, 46, 46, 11);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.strokeStyle = '#0c183e';
    ctx.lineWidth = 3;
    ctx.stroke();
  });

  // Footer Challenge ID Strip
  drawRoundedRect(ctx, 96, 724, W - 192, 92, 24);
  const footGrad = ctx.createLinearGradient(0, 724, 0, 816);
  footGrad.addColorStop(0, '#fde047');
  footGrad.addColorStop(1, '#f59e0b');
  ctx.fillStyle = footGrad;
  ctx.fill();
  ctx.strokeStyle = '#fef9c3';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.font = "800 20px 'Nunito', sans-serif";
  ctx.fillStyle = '#451a03';
  ctx.fillText('BENİ ARKADAŞ EKLE & MEYDAN OKU!', W / 2, 762);
  ctx.font = "800 28px 'Baloo 2', 'Nunito', sans-serif";
  ctx.fillText(`OYUNCU ID: ${payload.profile.id}`, W / 2, 798);

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/png');
  });
}

export interface ShareCardPreview {
  blob: Blob | null;
  url: string | null;
  text: string;
  filename: string;
}

export async function prepareShareCardPreview(
  payload: ShareCardPayload
): Promise<ShareCardPreview> {
  const text = buildShareText(payload);
  const filename = `kuboclash-${payload.kind}-skor-karti.png`;
  const blob = await renderShareCardBlob(payload);
  const url = blob && typeof URL !== 'undefined' ? URL.createObjectURL(blob) : null;
  return { blob, url, text, filename };
}

export function downloadScoreCardBlob(blob: Blob, filename: string): void {
  if (typeof document === 'undefined') return;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 3000);
}

export async function shareCardViaNativeSheet(
  preview: ShareCardPreview
): Promise<{ ok: boolean; sharedViaNative: boolean; message: string }> {
  const nav = typeof navigator !== 'undefined' ? navigator : undefined;
  try {
    if (preview.blob && nav && typeof nav.share === 'function') {
      const file = new File([preview.blob], preview.filename, { type: 'image/png' });
      const canShareFiles =
        typeof nav.canShare === 'function' ? nav.canShare({ files: [file] }) : false;
      if (canShareFiles) {
        await nav.share({
          title: 'KuboClash Skor Kartı',
          text: preview.text,
          files: [file],
        });
        return { ok: true, sharedViaNative: true, message: 'Skor kartı paylaşıldı!' };
      }
      await nav.share({
        title: 'KuboClash Skor Kartı',
        text: preview.text,
      });
      return { ok: true, sharedViaNative: true, message: 'Skor özeti paylaşıldı!' };
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return { ok: false, sharedViaNative: false, message: 'Paylaşım iptal edildi.' };
    }
  }

  if (preview.blob) {
    downloadScoreCardBlob(preview.blob, preview.filename);
    await copyPlainText(preview.text);
    return {
      ok: true,
      sharedViaNative: false,
      message: 'Görsel indirildi & metin kopyalandı! WhatsApp veya Instagram’da paylaşabilirsin.',
    };
  }

  const copied = await copyPlainText(preview.text);
  return {
    ok: copied,
    sharedViaNative: false,
    message: copied ? 'Skor özeti panoya kopyalandı!' : 'Paylaşım başlatılamadı.',
  };
}

export async function shareOrDownloadScoreCard(
  payload: ShareCardPayload
): Promise<{ ok: boolean; message: string }> {
  const shareText = buildShareText(payload);
  try {
    const blob = await renderShareCardBlob(payload);
    const nav = typeof navigator !== 'undefined' ? navigator : undefined;

    if (blob && nav && typeof nav.share === 'function') {
      const file = new File([blob], `kuboclash-${payload.kind}-kart.png`, { type: 'image/png' });
      const canShareFiles =
        typeof nav.canShare === 'function' ? nav.canShare({ files: [file] }) : false;
      if (canShareFiles) {
        await nav.share({
          title: 'KuboClash Skor Kartı',
          text: shareText,
          files: [file],
        });
        return { ok: true, message: 'Skor kartı paylaşıldı!' };
      }
      await nav.share({
        title: 'KuboClash Skor Kartı',
        text: shareText,
      });
      return { ok: true, message: 'Skor özeti paylaşıldı!' };
    }

    if (blob && typeof document !== 'undefined') {
      downloadScoreCardBlob(blob, `kuboclash-${payload.kind}-skor-karti.png`);
      await copyPlainText(shareText);
      return { ok: true, message: 'Skor kartı indirildi & metin panoya kopyalandı!' };
    }

    const copied = await copyPlainText(shareText);
    return {
      ok: copied,
      message: copied ? 'Skor özeti panoya kopyalandı!' : 'Paylaşım başlatılamadı.',
    };
  } catch {
    const copied = await copyPlainText(shareText);
    return {
      ok: copied,
      message: copied ? 'Skor özeti panoya kopyalandı!' : 'Paylaşım iptal edildi.',
    };
  }
}
