import {
  pickByPronoun,
  type CharacterScenario,
  type EndingOutcome,
  type PlayerPronoun,
} from '../types/game';

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
): number {
  const words = text.split(' ');
  let line = '';
  let currentY = y;

  for (let i = 0; i < words.length; i += 1) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    const metrics = ctx.measureText(testLine);
    if (metrics.width > maxWidth && line) {
      ctx.fillText(line, x, currentY);
      line = words[i];
      currentY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, currentY);
    currentY += lineHeight;
  }
  return currentY;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

export async function generateVerdictStoryCard(
  character: CharacterScenario,
  ending: EndingOutcome,
  chemistry: number,
  pronoun: PlayerPronoun = 'il'
): Promise<Blob | null> {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1920;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Background
  ctx.fillStyle = '#09080d';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Portrait image (top 68%)
  try {
    const portraitSrc = character.portraits[ending.mood];
    const img = await loadImage(portraitSrc);
    const targetW = 1080;
    const targetH = 1440;
    const imgRatio = img.width / img.height;
    const targetRatio = targetW / targetH;
    let drawW = targetW;
    let drawH = targetH;
    let offsetX = 0;
    let offsetY = 0;

    if (imgRatio > targetRatio) {
      drawH = targetH;
      drawW = drawH * imgRatio;
      offsetX = -(drawW - targetW) / 2;
    } else {
      drawW = targetW;
      drawH = drawW / imgRatio;
      offsetY = -(drawH - targetH) / 4;
    }
    ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
  } catch {
    // Fallback gradient if image load fails
  }

  // Dramatic vignette
  const grad = ctx.createLinearGradient(0, 520, 0, 1920);
  grad.addColorStop(0, 'rgba(9, 8, 13, 0)');
  grad.addColorStop(0.42, 'rgba(9, 8, 13, 0.72)');
  grad.addColorStop(0.66, 'rgba(9, 8, 13, 0.98)');
  grad.addColorStop(1, '#09080d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 520, 1080, 1400);

  // Top header pill
  ctx.fillStyle = 'rgba(9, 8, 13, 0.72)';
  ctx.beginPath();
  ctx.roundRect(72, 72, 490, 68, 34);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#f5f5f4';
  ctx.font = '700 26px Inter, sans-serif';
  ctx.fillText(`DON'T GET GHOSTED  •  🇫🇷 PARIS`, 108, 115);

  // Status badge
  const isGhosted = ending.id === 'ghosted';
  const isInvited = ending.id === 'invited';
  const badgeColor = isInvited ? '#10b981' : isGhosted ? '#f43f5e' : '#f59e0b';

  ctx.fillStyle = badgeColor;
  ctx.beginPath();
  ctx.roundRect(72, 1090, 440, 64, 16);
  ctx.fill();

  ctx.fillStyle = '#09080d';
  ctx.font = '800 28px Inter, sans-serif';
  ctx.fillText(ending.badge, 100, 1132);

  // Chemistry score pill
  ctx.fillStyle = 'rgba(255,255,255,0.1)';
  ctx.beginPath();
  ctx.roundRect(536, 1090, 290, 64, 16);
  ctx.fill();
  ctx.fillStyle = '#fafaf9';
  ctx.font = '700 28px Inter, sans-serif';
  ctx.fillText(`CHEMISTRY ${chemistry}%`, 566, 1132);

  // Main title
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 66px Georgia, serif';
  let nextY = wrapText(ctx, ending.title, 72, 1245, 936, 76);

  // Character quote
  const quote = pickByPronoun(pronoun, ending.verdictLine, ending.verdictLineF);
  ctx.fillStyle = '#fda4af';
  ctx.font = 'italic 36px Georgia, serif';
  nextY = wrapText(ctx, `“${quote}”`, 72, nextY + 26, 936, 48);

  // Roast / Flex box
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.beginPath();
  ctx.roundRect(72, nextY + 34, 936, 200, 28);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#a8a29e';
  ctx.font = '700 24px Inter, sans-serif';
  ctx.fillText(isGhosted ? 'CAUSE OF DEATH' : 'DATE REPORT', 112, nextY + 86);

  ctx.fillStyle = '#f5f5f4';
  ctx.font = '500 32px Inter, sans-serif';
  wrapText(ctx, ending.crimeOrFlex, 112, nextY + 138, 856, 44);

  // Footer CTA
  ctx.fillStyle = '#78716c';
  ctx.font = '600 28px Inter, sans-serif';
  ctx.fillText(`Date with ${character.name} (${character.age}) • Can you survive Paris?`, 72, 1835);

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/png');
  });
}
