import { ReadingEmotion } from "./readingEmotions";
import {
  roundRect,
  fitText,
  loadImage as loadCoverImage,
  drawImageCover,
  drawIconImage,
  getContrastTextColor,
  hexToRgba,
  drawSparkle,
  drawStar,
  drawBookIcon,
  drawTrophyIcon,
  drawCalendarIcon,
  drawSunIcon,
  drawHashIcon,
  drawFireIcon,
  drawBadgeSquare,
  drawDecorativeBackdrop,
  drawTrendUpIcon,
} from "./canvasImageUtils";

type IconDrawFn = (ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, color: string) => void;

// Só o livro decorativo (atrás do número) e o selo de coração+coroa (livro
// favorito ❤️) continuam sendo recortes reais da referência - os ícones da
// grade de estatísticas voltaram a ser desenhados à mão (ver drawGlossyIcon
// abaixo), carregados uma vez e reusados em toda geração, igual as fontes.
const ICON_PATHS = {
  book: '/retrospective-icons/book.png',
  favoriteBadge: '/retrospective-icons/favorite_badge.png',
} as const;

type IconKey = keyof typeof ICON_PATHS;

let iconImagesPromise: Promise<Record<IconKey, HTMLImageElement | null>> | null = null;
const ensureIconImagesLoaded = (): Promise<Record<IconKey, HTMLImageElement | null>> => {
  if (!iconImagesPromise) {
    iconImagesPromise = (async () => {
      const entries = await Promise.all(
        (Object.keys(ICON_PATHS) as IconKey[]).map(async (key) => [key, await loadCoverImage(ICON_PATHS[key])] as const)
      );
      return Object.fromEntries(entries) as Record<IconKey, HTMLImageElement | null>;
    })();
  }
  return iconImagesPromise;
};

export type RetrospectiveBackgroundMode = 'cover' | 'solid' | 'transparent';

export interface RetrospectiveFavoriteBook {
  title: string;
  coverUrl: string | null;
  rating: number | null;
  loved: boolean;
}

export interface RetrospectiveStats {
  completedCount: number;
  topGenre: string | null;
  topAuthor: string | null;
  totalPagesRead: number;
  longestStreak: number;
  favoriteBook: RetrospectiveFavoriteBook | null;
  // Só fazem sentido numa retrospectiva de ANO (num mês só, "média por mês"
  // e "mês com mais livros" não dizem nada) - null quando o período é um mês.
  avgPagesPerMonth: number | null;
  bestMonthLabel: string | null;
  avgPagesPerDay: number;
}

export interface RetrospectiveImageData {
  periodLabel: string;
  stats: RetrospectiveStats;
  emotions: ReadingEmotion[];
  displayName?: string | null;
  background: {
    mode: RetrospectiveBackgroundMode;
    color?: string;
  };
  textColor?: string;
}

const WIDTH = 1080;
// A grade de estatísticas sempre tem os mesmos 7 blocos (ver TILES_TOTAL
// abaixo) - só o conteúdo de cada um muda ("—" quando não se aplica ao
// período), nunca a contagem. Isso deixa a altura calculável sem precisar
// desenhar duas vezes.
const TILES_TOTAL = 7;
const TILE_HEIGHT = 170;
const TILE_GAP = 24;

// Open Sans em tudo (título, número de destaque e corpo) - precisa ser
// carregada de verdade antes do canvas desenhar com ela, senão o navegador
// silenciosamente usa a fonte de fallback no primeiro desenho (um <link> no
// <head> só garante que o @font-face existe, não que o arquivo já foi
// baixado).
const DISPLAY_FONT = 'Open Sans';
const BODY_FONT = 'Open Sans';

let fontsReadyPromise: Promise<void> | null = null;
const ensureFontsLoaded = (): Promise<void> => {
  if (!fontsReadyPromise) {
    fontsReadyPromise = Promise.all([
      document.fonts.load(`600 44px "${DISPLAY_FONT}"`),
      document.fonts.load(`700 170px "${DISPLAY_FONT}"`),
      document.fonts.load(`italic 600 30px "${DISPLAY_FONT}"`),
      document.fonts.load(`400 32px "${BODY_FONT}"`),
      document.fonts.load(`500 32px "${BODY_FONT}"`),
      document.fonts.load(`600 32px "${BODY_FONT}"`),
      document.fonts.load(`700 30px "${BODY_FONT}"`),
    ]).then(() => document.fonts.ready).then(() => undefined);
  }
  return fontsReadyPromise;
};

const drawGradientFallback = (ctx: CanvasRenderingContext2D, height: number) => {
  const bg = ctx.createLinearGradient(0, 0, WIDTH, height);
  bg.addColorStop(0, 'hsl(340, 65%, 75%)');
  bg.addColorStop(0.5, 'hsl(280, 40%, 82%)');
  bg.addColorStop(1, 'hsl(200, 45%, 78%)');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, WIDTH, height);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.beginPath();
  ctx.arc(WIDTH - 100, 120, 180, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(80, height - 160, 140, 0, Math.PI * 2);
  ctx.fill();
};

// Moldura ilustrada para os ícones da grade de estatísticas: halo colorido,
// cartão arredondado com gradiente, sombra e pequeno reflexo superior. O
// desenho original do ícone é preservado e recebe uma cor clara para manter
// contraste sobre o fundo colorido.
const drawGlossyIcon = (
  ctx: CanvasRenderingContext2D,
  drawIcon: IconDrawFn,
  cx: number,
  cy: number,
  size: number,
  color: string
) => {
  const cardSize = size * 1.72;
  const x = cx - cardSize / 2;
  const y = cy - cardSize / 2;
  const radius = cardSize * 0.32;

  ctx.save();
  ctx.shadowColor = hexToRgba(color, 0.3);
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 7;
  const gradient = ctx.createLinearGradient(x, y, x + cardSize, y + cardSize);
  gradient.addColorStop(0, '#ffffff');
  gradient.addColorStop(1, color);
  ctx.fillStyle = gradient;
  roundRect(ctx, x, y, cardSize, cardSize, radius);
  ctx.fill();
  ctx.restore();

  // Brilho suave no topo do cartão.
  ctx.save();
  ctx.globalAlpha = 0.42;
  ctx.fillStyle = '#ffffff';
  roundRect(ctx, x + 5, y + 5, cardSize - 10, cardSize * 0.48, radius * 0.8);
  ctx.fill();
  ctx.restore();

  // Halo discreto atrás do pictograma.
  ctx.save();
  const halo = ctx.createRadialGradient(cx, cy, size * 0.08, cx, cy, size * 0.72);
  halo.addColorStop(0, 'rgba(255,255,255,0.96)');
  halo.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.72, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  drawIcon(ctx, cx, cy, size, '#ffffff');
};

// Pílulas de "reação" (emoções escolhidas pra descrever o período), sem a
// pílula de progresso - reaproveita o mesmo visual do card de progresso.
const drawEmotionPills = (
  ctx: CanvasRenderingContext2D,
  emotions: ReadingEmotion[],
  centerX: number,
  startY: number,
  maxWidth: number
): number => {
  if (emotions.length === 0) return startY;

  const pillHeight = 56;
  const pillGap = 14;
  const pillPaddingX = 26;
  const fontSize = 30;

  const measured = emotions.map((e) => {
    ctx.font = `600 ${fontSize}px "${BODY_FONT}", sans-serif`;
    const width = pillPaddingX * 2 + 34 + ctx.measureText(e.label).width;
    return { ...e, width };
  });

  const rows: (typeof measured)[] = [[]];
  let rowWidth = 0;
  measured.forEach((item) => {
    if (rowWidth + item.width > maxWidth && rows[rows.length - 1].length > 0) {
      rows.push([]);
      rowWidth = 0;
    }
    rows[rows.length - 1].push(item);
    rowWidth += item.width + pillGap;
  });

  let cursorY = startY;
  rows.forEach((row) => {
    const totalWidth = row.reduce((sum, item) => sum + item.width, 0) + pillGap * (row.length - 1);
    let x = centerX - totalWidth / 2;

    row.forEach((item) => {
      ctx.fillStyle = '#ffffff';
      roundRect(ctx, x, cursorY, item.width, pillHeight, pillHeight / 2);
      ctx.fill();

      let innerX = x + pillPaddingX;
      ctx.fillStyle = item.color;
      ctx.beginPath();
      ctx.arc(innerX + 8, cursorY + pillHeight / 2, 10, 0, Math.PI * 2);
      ctx.fill();
      innerX += 26;

      ctx.font = `600 ${fontSize}px "${BODY_FONT}", sans-serif`;
      ctx.fillStyle = '#111111';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(item.label, innerX, cursorY + pillHeight / 2 + 2);
      ctx.textBaseline = 'alphabetic';

      x += item.width + pillGap;
    });

    cursorY += pillHeight + pillGap;
  });

  ctx.textAlign = 'center';
  return cursorY;
};

export const generateRetrospectiveImageBlob = async (
  data: RetrospectiveImageData
): Promise<Blob | null> => {
  const [, icons] = await Promise.all([ensureFontsLoaded(), ensureIconImagesLoaded()]);

  const favorite = data.stats.favoriteBook;
  const tileRows = Math.ceil(TILES_TOTAL / 2);

  // Mede quanto espaço as pílulas de emoção vão ocupar antes de saber a
  // altura final do canvas - roda a mesma função de desenho num canvas
  // descartável (o que é desenhado nele nunca aparece), só pra aproveitar
  // o valor de retorno (Y final) em vez de duplicar a lógica de quebra de
  // linha.
  let pillsHeight = 0;
  if (data.emotions.length > 0) {
    const scratchCanvas = document.createElement('canvas');
    scratchCanvas.width = WIDTH;
    scratchCanvas.height = 10;
    const scratchCtx = scratchCanvas.getContext('2d');
    if (scratchCtx) {
      pillsHeight = drawEmotionPills(scratchCtx, data.emotions, WIDTH / 2, 0, WIDTH - 160);
    }
  }

  let contentHeight = 130 + 50 + 30 + (data.displayName ? 42 : 0) + 170 + 50;
  if (favorite) contentHeight += 50 + 170;
  contentHeight += 50 + tileRows * TILE_HEIGHT + (tileRows - 1) * TILE_GAP;
  contentHeight += 60 + pillsHeight + 60;

  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = contentHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const { mode, color } = data.background;
  const coverUrl = favorite?.coverUrl ?? null;
  const coverImg = mode === 'cover' && coverUrl ? await loadCoverImage(coverUrl) : null;

  let textColor = 'hsl(340, 15%, 12%)';
  let mutedTextColor = 'hsl(340, 15%, 32%)';

  if (mode === 'solid' && color) {
    drawDecorativeBackdrop(ctx, WIDTH, contentHeight, color);
    textColor = getContrastTextColor(color);
    mutedTextColor = textColor === '#ffffff' ? 'rgba(255,255,255,0.7)' : 'rgba(17,17,17,0.7)';
  } else if (mode === 'cover') {
    if (coverImg) {
      ctx.save();
      ctx.filter = 'blur(70px) brightness(0.5)';
      drawImageCover(ctx, coverImg, -40, -40, WIDTH + 80, contentHeight + 80);
      ctx.restore();
      textColor = '#ffffff';
      mutedTextColor = 'rgba(255,255,255,0.75)';
    } else {
      drawGradientFallback(ctx, contentHeight);
    }
  }
  // mode === 'transparent': canvas fica com alpha 0 onde nada for desenhado.

  if (data.textColor) {
    textColor = data.textColor;
    mutedTextColor = hexToRgba(data.textColor, 0.75);
  }

  ctx.textAlign = 'center';

  let cursorY = 130;
  ctx.font = `600 44px "${DISPLAY_FONT}", sans-serif`;
  ctx.fillStyle = textColor;
  const titleText = 'Retrospectiva';
  const titleWidth = ctx.measureText(titleText).width;
  ctx.fillText(titleText, WIDTH / 2, cursorY);
  const sparkleSize = 30;
  const sparkleGap = 24;
  drawSparkle(ctx, WIDTH / 2 - titleWidth / 2 - sparkleGap - sparkleSize / 2, cursorY - 14, sparkleSize, textColor);
  drawSparkle(ctx, WIDTH / 2 + titleWidth / 2 + sparkleGap + sparkleSize / 2, cursorY - 14, sparkleSize, textColor);

  cursorY += 50;
  ctx.font = `italic 600 32px "${DISPLAY_FONT}", sans-serif`;
  ctx.fillStyle = mutedTextColor;
  ctx.fillText(data.periodLabel, WIDTH / 2, cursorY);

  cursorY += 30;
  ctx.strokeStyle = mutedTextColor;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(WIDTH / 2 - 90, cursorY);
  ctx.lineTo(WIDTH / 2 - 14, cursorY);
  ctx.moveTo(WIDTH / 2 + 14, cursorY);
  ctx.lineTo(WIDTH / 2 + 90, cursorY);
  ctx.stroke();
  drawSparkle(ctx, WIDTH / 2, cursorY, 16, textColor);

  if (data.displayName) {
    cursorY += 42;
    ctx.font = `400 26px "${BODY_FONT}", sans-serif`;
    ctx.fillText(`de ${fitText(ctx, data.displayName, WIDTH - 160)}`, WIDTH / 2, cursorY);
  }

  cursorY += 170;
  // Livro decorativo grande e translúcido atrás do número - um eco visual
  // do livro aberto da referência, sem brigar com a legibilidade do número.
  if (icons.book) {
    ctx.save();
    ctx.globalAlpha = 0.16;
    drawIconImage(ctx, icons.book, WIDTH / 2, cursorY - 70, 340);
    ctx.restore();
  }

  ctx.font = `700 170px "${DISPLAY_FONT}", sans-serif`;
  ctx.fillStyle = textColor;
  ctx.fillText(String(data.stats.completedCount), WIDTH / 2, cursorY);

  cursorY += 50;
  ctx.font = `500 32px "${BODY_FONT}", sans-serif`;
  ctx.fillStyle = mutedTextColor;
  ctx.fillText(
    `livro${data.stats.completedCount === 1 ? '' : 's'} lido${data.stats.completedCount === 1 ? '' : 's'}`,
    WIDTH / 2,
    cursorY
  );

  // Card do livro favorito do período, com a capa em miniatura. Prioriza o
  // livro "amado" (coração ❤️, mesmo marcador usado na estante) - só cai
  // pra nota/mais recente quando nenhum livro do período foi marcado assim
  // (ver seleção em RetrospectiveDialog).
  if (favorite) {
    cursorY += 50;
    const cardWidth = WIDTH - 160;
    const cardHeight = 170;
    const cardX = 80;
    const cardY = cursorY;

    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    roundRect(ctx, cardX, cardY, cardWidth, cardHeight, 24);
    ctx.fill();

    const thumbW = 100;
    const thumbH = 140;
    const thumbX = cardX + 20;
    const thumbY = cardY + (cardHeight - thumbH) / 2;

    ctx.save();
    roundRect(ctx, thumbX, thumbY, thumbW, thumbH, 10);
    ctx.clip();
    const favoriteImg = favorite.coverUrl ? await loadCoverImage(favorite.coverUrl) : null;
    if (favoriteImg) {
      drawImageCover(ctx, favoriteImg, thumbX, thumbY, thumbW, thumbH);
    } else {
      ctx.fillStyle = 'hsl(280, 40%, 45%)';
      ctx.fillRect(thumbX, thumbY, thumbW, thumbH);
    }
    ctx.restore();

    // Quando o livro foi marcado com ❤️, um selo com coroinha "gruda" no
    // canto da capa - o mesmo tipo de adesivo da referência visual. Sem
    // isso (nota mais alta/mais recente), só o ícone de livro ao lado do
    // texto já identifica o card.
    if (favorite.loved) {
      drawBadgeSquare(ctx, thumbX, thumbY, 48);
      if (icons.favoriteBadge) {
        drawIconImage(ctx, icons.favoriteBadge, thumbX, thumbY, 40);
      }
    }

    const textX = thumbX + thumbW + 28;
    const textMaxWidth = cardX + cardWidth - textX - 20;

    ctx.textAlign = 'left';
    if (!favorite.loved) {
      const labelIconSize = 22;
      drawBookIcon(ctx, textX + labelIconSize / 2, cardY + 46 - 7, labelIconSize, 'hsl(340, 15%, 35%)');
      ctx.font = `600 22px "${BODY_FONT}", sans-serif`;
      ctx.fillStyle = 'hsl(340, 15%, 35%)';
      ctx.fillText('Livro favorito do período', textX + labelIconSize + 10, cardY + 46);
    } else {
      ctx.font = `600 22px "${BODY_FONT}", sans-serif`;
      ctx.fillStyle = 'hsl(340, 15%, 35%)';
      ctx.fillText('Livro favorito do período', textX, cardY + 46);
    }

    ctx.font = `700 30px "${DISPLAY_FONT}", sans-serif`;
    ctx.fillStyle = 'hsl(340, 15%, 12%)';
    ctx.fillText(fitText(ctx, favorite.title, textMaxWidth), textX, cardY + 88);

    if (favorite.rating) {
      const starSize = 24;
      const starGap = 4;
      const starCount = Math.round(favorite.rating);
      for (let i = 0; i < starCount; i++) {
        drawStar(ctx, textX + starSize / 2 + i * (starSize + starGap), cardY + 128 - 8, starSize, '#f5b800');
      }
    }

    ctx.textAlign = 'center';
    cursorY = cardY + cardHeight;
  }

  // Grade de estatísticas - "média por mês" e "mês com mais livros" só
  // existem numa retrospectiva de ANO (stats vem null do Dialog quando o
  // período é um mês), e aí aparecem como "—" em vez de sumir da grade,
  // pra manter o layout sempre com o mesmo número de blocos. Cada bloco
  // tem o ícone grande "glossy" (o visual principal) e um ícone pequeno
  // liso ao lado do valor, pra reforçar a categoria sem repetir o mesmo
  // desenho em dois tamanhos.
  cursorY += 50;
  const tiles: {
    icon: IconDrawFn;
    cardColor: string;
    smallIcon: IconDrawFn;
    smallIconColor: string;
    value: string;
    label: string;
  }[] = [
    { icon: drawBookIcon, cardColor: '#7c3aed', smallIcon: drawBookIcon, smallIconColor: '#7c3aed', value: data.stats.topGenre || '—', label: 'Gênero favorito' },
    { icon: drawTrophyIcon, cardColor: '#d97706', smallIcon: drawTrophyIcon, smallIconColor: '#d97706', value: data.stats.topAuthor || '—', label: 'Autora mais lida' },
    { icon: drawHashIcon, cardColor: '#0ea5e9', smallIcon: drawHashIcon, smallIconColor: '#0ea5e9', value: String(data.stats.totalPagesRead), label: 'Páginas lidas' },
    { icon: drawFireIcon, cardColor: '#ef4444', smallIcon: drawTrendUpIcon, smallIconColor: '#0ea5e9', value: `${data.stats.longestStreak} dia(s)`, label: 'Maior sequência' },
    {
      icon: drawCalendarIcon,
      cardColor: '#10b981',
      smallIcon: drawCalendarIcon,
      smallIconColor: '#10b981',
      value: data.stats.avgPagesPerMonth !== null ? String(data.stats.avgPagesPerMonth) : '—',
      label: 'Média de páginas/mês',
    },
    { icon: drawStar, cardColor: '#eab308', smallIcon: drawStar, smallIconColor: '#eab308', value: data.stats.bestMonthLabel || '—', label: 'Mês com mais livros' },
    { icon: drawSunIcon, cardColor: '#eab308', smallIcon: drawSunIcon, smallIconColor: '#eab308', value: String(data.stats.avgPagesPerDay), label: 'Média de páginas/dia' },
  ];

  const gridLeft = 80;
  const tileWidth = (WIDTH - gridLeft * 2 - TILE_GAP) / 2;

  tiles.forEach((tile, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = gridLeft + col * (tileWidth + TILE_GAP);
    const y = cursorY + row * (TILE_HEIGHT + TILE_GAP);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
    roundRect(ctx, x, y, tileWidth, TILE_HEIGHT, 28);
    ctx.fill();

    const iconCenterX = x + 78;
    const tileCenterY = y + TILE_HEIGHT / 2;
    drawGlossyIcon(ctx, tile.icon, iconCenterX, tileCenterY, 50, tile.cardColor);

    ctx.strokeStyle = 'rgba(80, 40, 120, 0.12)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 148, y + 26);
    ctx.lineTo(x + 148, y + TILE_HEIGHT - 26);
    ctx.stroke();

    const textX = x + 172;
    const smallIconSize = 24;

    ctx.textAlign = 'left';
    tile.smallIcon(ctx, textX + smallIconSize / 2, tileCenterY - 24, smallIconSize, tile.smallIconColor);

    ctx.font = `600 28px "${DISPLAY_FONT}", sans-serif`;
    ctx.fillStyle = 'hsl(340, 15%, 12%)';
    ctx.fillText(fitText(ctx, tile.value, tileWidth - (textX - x) - 24 - smallIconSize - 10), textX + smallIconSize + 10, tileCenterY - 15);

    ctx.font = `400 20px "${BODY_FONT}", sans-serif`;
    ctx.fillStyle = 'hsl(340, 15%, 35%)';
    ctx.fillText(fitText(ctx, tile.label, tileWidth - (textX - x) - 24), textX, tileCenterY + 28);
    ctx.textAlign = 'center';
  });

  cursorY += tileRows * TILE_HEIGHT + (tileRows - 1) * TILE_GAP + 60;

  if (data.emotions.length > 0) {
    drawEmotionPills(ctx, data.emotions, WIDTH / 2, cursorY, WIDTH - 160);
  }

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/png', 0.95);
  });
};
