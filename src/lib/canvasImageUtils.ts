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

// Muitos hosts de capa (Google Books, por exemplo) não liberam CORS - o
// canvas fica "tainted" e toBlob() falha. Pra qualquer URL absoluta (http/
// https) passamos pela edge function image-proxy, que rebusca a imagem no
// servidor e devolve com Access-Control-Allow-Origin liberado; caminhos
// locais (ícones do próprio app) continuam indo direto, sem proxy.
const SUPABASE_URL = 'https://bvhkqcuhdpbtjvwmebcq.supabase.co';

const toProxiedImageUrl = (url: string): string => {
  if (!/^https?:\/\//i.test(url)) return url;
  return `${SUPABASE_URL}/functions/v1/image-proxy?url=${encodeURIComponent(url)}`;
};

export const loadImage = (url: string): Promise<HTMLImageElement | null> =>
  new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = toProxiedImageUrl(url);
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

// Desenha uma imagem (ícone recortado da referência) centralizada em
// (cx, cy), encaixada dentro de um quadrado "maxSize x maxSize" mantendo a
// proporção original - equivalente a object-fit: contain.
export const drawIconImage = (
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  cx: number,
  cy: number,
  maxSize: number
) => {
  const ratio = img.width / img.height;
  let w = maxSize;
  let h = maxSize;
  if (ratio > 1) {
    h = maxSize / ratio;
  } else {
    w = maxSize * ratio;
  }
  ctx.drawImage(img, cx - w / 2, cy - h / 2, w, h);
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

// Alça da taça como um laço fechado (duas curvas quadráticas que saem e
// voltam pro mesmo lado do copo) - um arc() simples aqui dependia demais do
// sentido/ângulo certo e sempre acabava parecendo um bigode solto em vez de
// uma alça presa no copo dos dois lados.
const drawTrophyHandle = (ctx: CanvasRenderingContext2D, cx: number, w: number, cupTopY: number, size: number, side: 1 | -1) => {
  const attachTopY = cupTopY + size * 0.04;
  const attachBottomY = cupTopY + size * 0.3;
  const edgeX = cx + side * (w / 2);
  const outX = cx + side * (w / 2 + size * 0.22);
  ctx.beginPath();
  ctx.moveTo(edgeX, attachTopY);
  ctx.quadraticCurveTo(outX, cupTopY - size * 0.02, outX, cupTopY + size * 0.16);
  ctx.quadraticCurveTo(outX, attachBottomY + size * 0.04, edgeX, attachBottomY);
  ctx.stroke();
};

export const drawTrophyIcon = (ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, color: string) => {
  const w = size * 0.5;
  const cupH = size * 0.4;
  const topY = cy - size * 0.42;
  ctx.save();
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  ctx.lineWidth = size * 0.07;

  drawTrophyHandle(ctx, cx, w, topY, size, -1);
  drawTrophyHandle(ctx, cx, w, topY, size, 1);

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

// Seta de tendência (zigue-zague subindo + ponta de seta) - usada como
// ícone pequeno da sequência de leitura. A chama em tamanho pequeno (26px)
// perde os detalhes e vira uma mancha irreconhecível; essa seta continua
// clara em qualquer tamanho.
export const drawTrendUpIcon = (ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, color: string) => {
  const s = size * 0.46;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = size * 0.12;
  ctx.beginPath();
  ctx.moveTo(cx - s / 2, cy + s * 0.32);
  ctx.lineTo(cx - s * 0.08, cy - s * 0.02);
  ctx.lineTo(cx + s * 0.16, cy + s * 0.18);
  ctx.lineTo(cx + s / 2, cy - s * 0.42);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(cx + s / 2, cy - s * 0.42);
  ctx.lineTo(cx + s * 0.14, cy - s * 0.4);
  ctx.lineTo(cx + s * 0.46, cy - s * 0.06);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
};

const clampByte = (n: number) => Math.max(0, Math.min(255, Math.round(n)));

const hexToRgbParts = (hex: string) => {
  const clean = hex.replace('#', '');
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
};

// percent > 0 clareia, < 0 escurece - usado pra variar o tom das faixas do
// fundo decorado a partir de uma única cor base.
export const shadeColor = (hex: string, percent: number): string => {
  const { r, g, b } = hexToRgbParts(hex);
  const target = percent < 0 ? 0 : 255;
  const p = Math.min(1, Math.abs(percent));
  const mix = (c: number) => clampByte(c + (target - c) * p);
  return `#${[mix(r), mix(g), mix(b)].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
};

// Só o crachá roxo arredondado (sem coração/coroa) - usado como base atrás
// do coração+coroa recortado de verdade da referência visual.
export const drawBadgeSquare = (ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number) => {
  ctx.save();
  ctx.shadowColor = 'rgba(40, 10, 80, 0.4)';
  ctx.shadowBlur = size * 0.12;
  ctx.shadowOffsetY = size * 0.06;
  const badgeGrad = ctx.createLinearGradient(cx - size / 2, cy - size / 2, cx + size / 2, cy + size / 2);
  badgeGrad.addColorStop(0, '#8b5cf6');
  badgeGrad.addColorStop(1, '#6d28d9');
  ctx.fillStyle = badgeGrad;
  roundRect(ctx, cx - size / 2, cy - size / 2, size, size, size * 0.22);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.restore();
};

// Redemoinho simples (espiral em stroke) - um dos "rabiscos" decorativos
// que a referência visual espalha pelos cantos do fundo.
const drawSwirlDoodle = (ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, color: string) => {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = size * 0.1;
  ctx.lineCap = 'round';
  ctx.beginPath();
  const turns = 2.1;
  const steps = 48;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const angle = t * Math.PI * 2 * turns;
    const r = (size / 2) * t;
    const x = cx + r * Math.cos(angle);
    const y = cy + r * Math.sin(angle);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.restore();
};

// Uma faixa/fita ondulada que atravessa a largura toda na diagonal -
// desenhada como uma área fechada (ida numa curva, volta na curva
// deslocada por "thickness") preenchida com leve blur, pra imitar as
// grandes faixas de cor que a referência visual usa como fundo.
const drawWaveRibbon = (
  ctx: CanvasRenderingContext2D,
  width: number,
  y0: number,
  amp: number,
  thickness: number,
  color: string,
  alpha: number,
  blur: number
) => {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.filter = `blur(${blur}px)`;
  ctx.beginPath();
  ctx.moveTo(-width * 0.25, y0);
  ctx.bezierCurveTo(width * 0.15, y0 - amp, width * 0.4, y0 + amp, width * 0.72, y0 - amp * 0.55);
  ctx.bezierCurveTo(width * 0.92, y0 - amp * 1.05, width * 1.08, y0 + amp * 0.5, width * 1.3, y0);
  ctx.lineTo(width * 1.3, y0 + thickness);
  ctx.bezierCurveTo(width * 1.08, y0 + amp * 0.5 + thickness, width * 0.92, y0 - amp * 1.05 + thickness, width * 0.72, y0 - amp * 0.55 + thickness);
  ctx.bezierCurveTo(width * 0.4, y0 + amp + thickness, width * 0.15, y0 - amp + thickness, -width * 0.25, y0 + thickness);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
};

// Fundo decorado - faixas onduladas em tons de roxo cruzando a diagonal,
// sparkles espalhados e três "doodles" de canto (livro, redemoinho,
// coração neon), pra reproduzir a composição ilustrada da referência em
// vez de um gradiente/manchas genéricas.
export const drawDecorativeBackdrop = (ctx: CanvasRenderingContext2D, width: number, height: number, baseColor: string) => {
  const bgGrad = ctx.createLinearGradient(0, 0, width * 0.3, height);
  bgGrad.addColorStop(0, shadeColor(baseColor, -0.05));
  bgGrad.addColorStop(1, shadeColor(baseColor, -0.4));
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  drawWaveRibbon(ctx, width, height * 0.1, height * 0.045, height * 0.14, shadeColor(baseColor, 0.24), 0.32, 14);
  drawWaveRibbon(ctx, width, height * 0.3, height * 0.055, height * 0.19, shadeColor(baseColor, -0.25), 0.55, 16);
  drawWaveRibbon(ctx, width, height * 0.52, height * 0.06, height * 0.2, shadeColor(baseColor, 0.3), 0.3, 18);
  drawWaveRibbon(ctx, width, height * 0.72, height * 0.05, height * 0.17, shadeColor(baseColor, -0.3), 0.45, 14);
  drawWaveRibbon(ctx, width, height * 0.9, height * 0.045, height * 0.16, shadeColor(baseColor, 0.18), 0.3, 14);

  // Manchas de pincel soltas - pequenas elipses inclinadas e desfocadas.
  const strokes: [number, number, number, number, number, string][] = [
    [0.22, 0.2, 0.09, 0.025, 0.6, shadeColor(baseColor, 0.4)],
    [0.78, 0.42, 0.1, 0.028, -0.5, shadeColor(baseColor, 0.5)],
    [0.3, 0.68, 0.08, 0.022, 0.3, shadeColor(baseColor, 0.35)],
    [0.68, 0.85, 0.09, 0.024, -0.4, shadeColor(baseColor, 0.45)],
  ];
  ctx.save();
  ctx.filter = 'blur(6px)';
  strokes.forEach(([fx, fy, rx, ryRatio, rot, color]) => {
    ctx.globalAlpha = 0.3;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(width * fx, height * fy, width * rx, height * ryRatio, rot, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();

  // Sparkles espalhados em posições/tamanhos fixos (determinístico, sem
  // depender de Math.random pra a imagem sair igual em qualquer execução).
  const sparkles: [number, number, number, number][] = [
    [0.1, 0.03, 0.022, 0.8],
    [0.32, 0.09, 0.015, 0.6],
    [0.58, 0.04, 0.018, 0.55],
    [0.85, 0.1, 0.026, 0.75],
    [0.92, 0.3, 0.016, 0.5],
    [0.2, 0.45, 0.014, 0.45],
    [0.5, 0.38, 0.02, 0.6],
    [0.08, 0.62, 0.016, 0.5],
    [0.88, 0.58, 0.022, 0.65],
    [0.4, 0.78, 0.014, 0.45],
    [0.65, 0.9, 0.018, 0.55],
    [0.15, 0.85, 0.02, 0.6],
  ];
  sparkles.forEach(([fx, fy, sizeRatio, op]) => {
    ctx.save();
    ctx.globalAlpha = op;
    drawSparkle(ctx, width * fx, height * fy, width * sizeRatio, '#ffffff');
    ctx.restore();
  });

  // Doodle: redemoinho no canto superior esquerdo.
  drawSwirlDoodle(ctx, width * 0.13, height * 0.065, width * 0.09, 'rgba(255,255,255,0.4)');

  // Doodle: livrinho no canto inferior esquerdo.
  ctx.save();
  ctx.globalAlpha = 0.95;
  drawBookIcon(ctx, width * 0.15, height * 0.94, width * 0.2, '#c4b5fd');
  ctx.restore();

  // Doodle: coraçãozinho com brilho neon no canto inferior direito.
  ctx.save();
  ctx.shadowColor = '#ff5c9d';
  ctx.shadowBlur = width * 0.05;
  drawHeart(ctx, width * 0.88, height * 0.95, width * 0.14, '#ff8fb8');
  ctx.shadowBlur = width * 0.09;
  drawHeart(ctx, width * 0.88, height * 0.95, width * 0.14, 'rgba(255, 140, 190, 0.5)');
  ctx.restore();
};
