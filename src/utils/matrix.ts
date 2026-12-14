import type { Theme } from '../interfaces/theme';

const GLYPHS = 'アイウエオカキクケコサシスセソタチツテトナニヌネノ0123456789{}<>/=+*';
const SIZE = 16;
const REVEAL_AFTER = 3500;
const FADE_IN = 1500;
// Cells this far behind a head are wiped to the solid background; the alpha fade alone leaves faint ghosts.
const TRAIL = 24;

type MatrixColors = Pick<Theme, 'green' | 'brightGreen' | 'foreground' | 'background'>;

export const rgb = (hex: string) => {
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return m ? [1, 2, 3].map((i) => parseInt(m[i], 16)) : [0, 0, 0];
};

export const luminance = (hex: string) => {
  const [r, g, b] = rgb(hex).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

export const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

// Theme greens can be pale on light backgrounds; fall back to the foreground when they would not read.
export const matrixColors = ({ green, brightGreen, foreground, background }: MatrixColors) => {
  const readable = (color: string) => (contrast(color, background) >= 3 ? color : foreground);
  const [r, g, b] = rgb(background);

  return {
    rain: readable(green),
    head: readable(brightGreen),
    title: foreground,
    background,
    fade: `rgba(${r}, ${g}, ${b}, 0.08)`,
    box: background,
  };
};

// Read by the full terminal, so a key that closes the rain does not also close the terminal.
export let matrixOpen = false;

export const openMatrix = (
  theme: MatrixColors,
  title: string,
  onExit: () => void = () => {}
): (() => void) => {
  const colors = matrixColors(theme);
  const { background } = colors;
  const previousFocus = document.activeElement as HTMLElement | null;
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-label', `${title}. Press any key to close.`);
  // jsdom drops the whole cssText when cursor follows background, so keep background last
  canvas.style.cssText = `position:fixed;inset:0;z-index:1000;width:100vw;height:100dvh;cursor:pointer;background:${background};`;
  document.body.append(canvas);
  matrixOpen = true;
  previousFocus?.blur();

  const dpr = window.devicePixelRatio || 1;
  const width = window.innerWidth;
  const height = window.innerHeight;
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(dpr, dpr);

  const drops = Array.from({ length: Math.ceil(width / SIZE) }, () => Math.random() * -50);
  const tails = drops.map((y) => y - TRAIL);
  const started = performance.now();
  let frameId = 0;
  let closed = false;

  const drawTitle = (alpha: number) => {
    const boxWidth = Math.min(520, width - 32);
    const boxHeight = Math.min(140, height - 32);

    ctx.globalAlpha = alpha;
    ctx.fillStyle = colors.box;
    ctx.fillRect((width - boxWidth) / 2, height / 2 - boxHeight / 2, boxWidth, boxHeight);
    ctx.fillStyle = colors.title;
    ctx.textAlign = 'center';
    ctx.font = `bold ${Math.min(40, width / 16)}px 'Cascadia Code', monospace`;
    ctx.fillText(title.toUpperCase(), width / 2, height / 2 - 5, boxWidth - 24);
    ctx.font = `16px 'Cascadia Code', monospace`;
    ctx.fillText('press any key', width / 2, height / 2 + 35);
    ctx.textAlign = 'start';
    ctx.globalAlpha = 1;
  };

  const frame = (now: number) => {
    ctx.fillStyle = colors.fade;
    ctx.fillRect(0, 0, width, height);
    ctx.font = `${SIZE}px 'Cascadia Code', monospace`;
    const glyph = () => GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
    drops.forEach((y, i) => {
      // The previous head turns into rain (its cell cleared first so glyphs do not stack), the new head is drawn bright.
      ctx.fillStyle = background;
      ctx.fillRect(i * SIZE, (y - 2) * SIZE + 2, SIZE, SIZE + 2);
      ctx.fillStyle = colors.rain;
      ctx.fillText(glyph(), i * SIZE, (y - 1) * SIZE);
      ctx.fillStyle = colors.head;
      ctx.fillText(glyph(), i * SIZE, y * SIZE);
      drops[i] = y * SIZE > height && Math.random() > 0.975 ? 0 : y + 1;

      ctx.fillStyle = background;
      ctx.fillRect(i * SIZE, (tails[i] - 1) * SIZE - SIZE / 2, SIZE, SIZE * 2);
      // Once an old trail is gone, follow the column's new head.
      tails[i] = tails[i] * SIZE > height + SIZE ? drops[i] - TRAIL : tails[i] + 1;
    });

    const elapsed = now - started;

    if (elapsed > REVEAL_AFTER) {
      drawTitle(Math.min(1, (elapsed - REVEAL_AFTER) / FADE_IN));
    }

    frameId = requestAnimationFrame(frame);
  };

  const close = () => {
    if (closed) {
      return;
    }

    closed = true;
    matrixOpen = false;
    cancelAnimationFrame(frameId);
    window.removeEventListener('keydown', onKey);
    canvas.remove();
    previousFocus?.focus();
    onExit();
  };

  const onKey = (event: KeyboardEvent) => {
    event.preventDefault();
    close();
  };

  setTimeout(() => !closed && window.addEventListener('keydown', onKey), 0);
  canvas.addEventListener('pointerdown', close);
  frameId = requestAnimationFrame(frame);

  return close;
};
