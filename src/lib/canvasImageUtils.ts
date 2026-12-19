// Helpers de desenho em canvas compartilhados entre os geradores de imagem
// pra compartilhar (Retrospectiva, Compatibilidade Literária) - evita
// duplicar a mesma matemática de texto/cor em cada arquivo.

export const roundRect = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) => {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
};

export const fitText = (ctx: CanvasRenderingContext2D, text: string, maxWidth: number) => {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let truncated = text;
  while (truncated.length > 1 && ctx.measureText(`${truncated}…`).width > maxWidth) {
    truncated = truncated.slice(0, -1);
  }
  return `${truncated}…`;
};

export const loadImage = (url: string): Promise<HTMLImageElement | null> =>
  new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });

export const drawImageCover = (
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number
) => {
  const imgRatio = img.width / img.height;
  const boxRatio = w / h;
  let drawW = w;
  let drawH = h;
  if (imgRatio > boxRatio) {
    drawH = h;
    drawW = h * imgRatio;
  } else {
    drawW = w;
    drawH = w / imgRatio;
  }
  const offsetX = x - (drawW - w) / 2;
  const offsetY = y - (drawH - h) / 2;
  ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
};

export const getContrastTextColor = (hex: string): string => {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luminance > 0.55 ? '#111111' : '#ffffff';
};

export const hexToRgba = (hex: string, alpha: number): string => {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

// Ícones desenhados à mão (caminhos vetoriais), não emoji - o emoji do
// sistema varia de plataforma pra plataforma (e no Linux/Chrome do servidor
// que gera a imagem, renderiza feio/datado) e não combina com o resto do
// visual. Cada função desenha centrada em (cx, cy) ocupando aproximadamente
// um quadrado "size x size".

const starPath = (ctx: CanvasRenderingContext2D, cx: number, cy: number, outerR: number, points = 5, innerRatio = 0.42) => {
  const innerR = outerR * innerRatio;
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (Math.PI / points) * i - Math.PI / 2;
    const x = cx + r * Math.cos(angle);
    const y = cy + r * Math.sin(angle);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
};

export const drawStar = (ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, color: string) => {
  ctx.save();
  ctx.fillStyle = color;
  starPath(ctx, cx, cy, size / 2);
  ctx.fill();
  ctx.restore();
};

// Sparkle de 4 pontas (losango de lados côncavos) - o mesmo desenho usado
// em "ícones de IA/destaque" de várias interfaces modernas.
export const drawSparkle = (ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, color: string) => {
  const r = size / 2;
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.quadraticCurveTo(cx + r * 0.12, cy - r * 0.12, cx + r, cy);
  ctx.quadraticCurveTo(cx + r * 0.12, cy + r * 0.12, cx, cy + r);
  ctx.quadraticCurveTo(cx - r * 0.12, cy + r * 0.12, cx - r, cy);
  ctx.quadraticCurveTo(cx - r * 0.12, cy - r * 0.12, cx, cy - r);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
};

export const drawHeart = (ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, color: string) => {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx, cy + size * 0.38);
  ctx.bezierCurveTo(cx - size * 0.56, cy - size * 0.02, cx - size * 0.54, cy - size * 0.52, cx, cy - size * 0.2);
  ctx.bezierCurveTo(cx + size * 0.54, cy - size * 0.52, cx + size * 0.56, cy - size * 0.02, cx, cy + size * 0.38);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
};

export const drawBookIcon = (ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, color: string) => {
  const w = size * 0.46;
  const h = size * 0.66;
  ctx.save();
  ctx.fillStyle = color;
  const drawPage = (dir: 1 | -1) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(dir, 1);
    ctx.beginPath();
    ctx.moveTo(0, -h / 2 + h * 0.1);
    ctx.quadraticCurveTo(w * 0.2, -h / 2, w, -h / 2 + h * 0.14);
    ctx.lineTo(w, h / 2 - h * 0.1);
    ctx.quadraticCurveTo(w * 0.2, h / 2, 0, h / 2 - h * 0.1);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };
  drawPage(1);
  drawPage(-1);
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = size * 0.025;
  ctx.beginPath();
  ctx.moveTo(cx, cy - h / 2 + h * 0.08);
  ctx.lineTo(cx, cy + h / 2 - h * 0.08);
  ctx.stroke();
  ctx.restore();
};

export const drawTrophyIcon = (ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, color: string) => {
  const w = size * 0.5;
  const cupH = size * 0.4;
  const topY = cy - size * 0.42;
  ctx.save();
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  ctx.lineWidth = size * 0.065;

  ctx.beginPath();
  ctx.moveTo(cx - w / 2, topY + size * 0.1);
  ctx.arc(cx - w / 2 - size * 0.12, topY + size * 0.1, size * 0.12, Math.PI * 0.25, Math.PI * 1.1, true);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx + w / 2, topY + size * 0.1);
  ctx.arc(cx + w / 2 + size * 0.12, topY + size * 0.1, size * 0.12, Math.PI * 1.9, Math.PI * 0.75, false);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(cx - w / 2, topY);
  ctx.lineTo(cx + w / 2, topY);
  ctx.quadraticCurveTo(cx + w / 2, topY + cupH * 0.95, cx, topY + cupH);
  ctx.quadraticCurveTo(cx - w / 2, topY + cupH * 0.95, cx - w / 2, topY);
  ctx.closePath();
  ctx.fill();

  ctx.lineWidth = size * 0.1;
  ctx.beginPath();
  ctx.moveTo(cx, topY + cupH);
  ctx.lineTo(cx, topY + cupH + size * 0.14);
  ctx.stroke();

  ctx.lineWidth = size * 0.09;
  ctx.beginPath();
  ctx.moveTo(cx - size * 0.22, topY + cupH + size * 0.22);
  ctx.lineTo(cx + size * 0.22, topY + cupH + size * 0.22);
  ctx.stroke();
  ctx.restore();
};

export const drawFireIcon = (ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, color: string) => {
  const w = size * 0.42;
  const h = size * 0.82;
  const top = cy - h / 2;
  const bottom = cy + h / 2;
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx, top);
  ctx.bezierCurveTo(cx + w * 0.95, top + h * 0.38, cx + w * 0.62, top + h * 0.56, cx + w * 0.28, top + h * 0.5);
  ctx.bezierCurveTo(cx + w * 0.58, top + h * 0.78, cx + w * 0.42, bottom, cx, bottom);
  ctx.bezierCurveTo(cx - w * 0.42, bottom, cx - w * 0.58, top + h * 0.78, cx - w * 0.28, top + h * 0.5);
  ctx.bezierCurveTo(cx - w * 0.62, top + h * 0.56, cx - w * 0.95, top + h * 0.38, cx, top);
  ctx.closePath();
  ctx.fill();

  // Chama interna mais clara, pra dar profundidade (senão fica uma gota lisa).
  ctx.fillStyle = 'rgba(255, 236, 160, 0.95)';
  ctx.beginPath();
  ctx.moveTo(cx, top + h * 0.32);
  ctx.bezierCurveTo(cx + w * 0.4, top + h * 0.56, cx + w * 0.3, top + h * 0.72, cx, bottom - h * 0.02);
  ctx.bezierCurveTo(cx - w * 0.3, top + h * 0.72, cx - w * 0.4, top + h * 0.56, cx, top + h * 0.32);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
};

export const drawCalendarIcon = (ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, color: string) => {
  const w = size * 0.74;
  const h = size * 0.64;
  const x = cx - w / 2;
  const y = cy - h / 2 + size * 0.06;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.lineWidth = size * 0.065;
  roundRect(ctx, x, y, w, h, size * 0.1);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(x, y + h * 0.32);
  ctx.lineTo(x + w, y + h * 0.32);
  ctx.stroke();

  ctx.lineWidth = size * 0.075;
  ctx.beginPath();
  ctx.moveTo(x + w * 0.28, y - size * 0.06);
  ctx.lineTo(x + w * 0.28, y + h * 0.14);
  ctx.moveTo(x + w * 0.72, y - size * 0.06);
  ctx.lineTo(x + w * 0.72, y + h * 0.14);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, y + h * 0.65, size * 0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
};

export const drawMedalIcon = (ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, color: string) => {
  const ribbonW = size * 0.16;
  const ribbonTopY = cy - size * 0.5;
  const ribbonBottomY = cy - size * 0.08;
  ctx.save();
  ctx.fillStyle = color;

  // Fitas em V (atrás do disco) - um trapézio de cada lado, cruzando pro
  // lado oposto, igual o laço de uma medalha de verdade.
  ctx.beginPath();
  ctx.moveTo(cx - ribbonW * 1.7, ribbonTopY);
  ctx.lineTo(cx - ribbonW * 0.3, ribbonTopY);
  ctx.lineTo(cx + ribbonW * 0.4, ribbonBottomY);
  ctx.lineTo(cx - ribbonW * 1.1, ribbonBottomY);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(cx + ribbonW * 1.7, ribbonTopY);
  ctx.lineTo(cx + ribbonW * 0.3, ribbonTopY);
  ctx.lineTo(cx - ribbonW * 0.4, ribbonBottomY);
  ctx.lineTo(cx + ribbonW * 1.1, ribbonBottomY);
  ctx.closePath();
  ctx.fill();

  // Disco da medalha com um anel interno, pra não ficar um círculo liso.
  const medalCy = cy + size * 0.18;
  const medalR = size * 0.34;
  ctx.beginPath();
  ctx.arc(cx, medalCy, medalR, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = size * 0.03;
  ctx.beginPath();
  ctx.arc(cx, medalCy, medalR * 0.78, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  starPath(ctx, cx, medalCy, medalR * 0.46);
  ctx.fill();
  ctx.restore();
};

export const drawSunIcon = (ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, color: string) => {
  const r = size * 0.21;
  ctx.save();
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  ctx.lineWidth = size * 0.07;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  const rayInner = r * 1.5;
  const rayOuter = r * 2.35;
  for (let i = 0; i < 8; i++) {
    const angle = (Math.PI / 4) * i;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * rayInner, cy + Math.sin(angle) * rayInner);
    ctx.lineTo(cx + Math.cos(angle) * rayOuter, cy + Math.sin(angle) * rayOuter);
    ctx.stroke();
  }
  ctx.restore();
};

export const drawHashIcon = (ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, color: string) => {
  const s = size * 0.42;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  ctx.lineWidth = size * 0.1;
  const third = s / 3;
  ctx.beginPath();
  ctx.moveTo(cx - s / 2, cy - third);
  ctx.lineTo(cx + s / 2, cy - third);
  ctx.moveTo(cx - s / 2, cy + third);
  ctx.lineTo(cx + s / 2, cy + third);
  ctx.moveTo(cx - third, cy - s / 2);
  ctx.lineTo(cx - third, cy + s / 2);
  ctx.moveTo(cx + third, cy - s / 2);
  ctx.lineTo(cx + third, cy + s / 2);
  ctx.stroke();
  ctx.restore();
};
