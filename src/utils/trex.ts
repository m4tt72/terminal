const W = 600;
const H = 160;
const GROUND_Y = 136;
const PIXEL = 2;
const DINO_X = 40;

const GRAVITY = 0.6;
const JUMP_VELOCITY = -10;
const MIN_JUMP_VELOCITY = -4;
const START_SPEED = 6;
const MAX_SPEED = 13;
const ACCELERATION = 0.001;
const BIRD_MIN_SCORE = 450;
const NIGHT_EVERY = 700;
const HI_KEY = 'trex-hi';
export const VIEW_HEIGHT = H;
export const DESKTOP_VIEW_WIDTH = W;
// Phones see half the world width, so everything is drawn twice as large.
export const PHONE_VIEW_WIDTH = 300;
// The narrow view leaves less room to react, so phones top out a little slower.
const PHONE_MAX_SPEED = 11;
// Phones run the world at 3/4 pace: half felt too slow, full pace too hard on the small view.
const PHONE_PACE = 0.75;

type Sprite = string[];

const DINO_BODY: Sprite = [
  '           ######  ',
  '          ## ######',
  '          #########',
  '          #########',
  '          #####    ',
  '          ######## ',
  '#        #####     ',
  '#      #######     ',
  '##    ########     ',
  '###  #########     ',
  '############ #     ',
  ' ##########        ',
  '  ########         ',
  '   ######          ',
  '    ####           ',
];
// Same body with an x for the eye.
const DINO_DEAD_BODY: Sprite = DINO_BODY.map(
  (row, r) => ({ 0: '           # ####  ', 1: '          # # #####', 2: '          ## ######' })[r] ?? row
);
const STAND_LEGS = ['    #  #           ', '    #  #           ', '    ## ##          '];
const DINO = {
  runA: [...DINO_BODY, '    ## #           ', '    #  ##          ', '    ##             '],
  runB: [...DINO_BODY, '    #  ##          ', '    ##  #          ', '        ##         '],
  jump: [...DINO_BODY, ...STAND_LEGS],
  stand: [...DINO_BODY, ...STAND_LEGS],
  dead: [...DINO_DEAD_BODY, ...STAND_LEGS],
};
const DUCK_BODY: Sprite = [
  '                  ########  ',
  '#     ############# ####### ',
  '##################### ######',
  ' ######################     ',
  '  ##############   #######  ',
  '   ############             ',
];
const DUCK = [
  [...DUCK_BODY, '    ## #                    ', '    #  ##                   '],
  [...DUCK_BODY, '    #  ##                   ', '    ##  #                   '],
];
export const DINO_FRAMES = { ...DINO, duckA: DUCK[0], duckB: DUCK[1] };
// Hit areas in sprite pixels [x, y, w, h]: head, body, legs; the tail tip and arm do not count.
export const STAND_HITS = [[10, 0, 9, 5], [1, 5, 13, 9], [4, 14, 6, 4]];
export const DUCK_HITS = [[18, 0, 10, 4], [1, 1, 22, 5], [4, 6, 6, 2]];

const BIRD: Sprite[] = [
  [
    '     #             ',
    '     ##            ',
    '     ###           ',
    '   # ####          ',
    '  ## #####         ',
    ' ###########       ',
    '################## ',
    '      ##########   ',
    '        ######     ',
  ],
  [
    '   #               ',
    '  ##               ',
    ' ###########       ',
    '################## ',
    '      ##########   ',
    '        ######     ',
    '        #####      ',
    '        ####       ',
    '        ###        ',
  ],
];

const spriteSize = (sprite: Sprite) => ({ w: sprite[0].length * PIXEL, h: sprite.length * PIXEL });

interface Obstacle {
  kind: 'cactus' | 'bird';
  x: number;
  y: number;
  w: number;
  h: number;
  units: { w: number; h: number }[];
  flap: number;
}

interface Cloud {
  x: number;
  y: number;
}

const hexToRgb = (hex: string) => {
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return m ? [1, 2, 3].map((i) => parseInt(m[i], 16)) : [255, 255, 255];
};

const mix = (a: string, b: string, t: number) => {
  const [ar, ag, ab] = hexToRgb(a);
  const [br, bg, bb] = hexToRgb(b);
  const c = (x: number, y: number) => Math.round(x + (y - x) * t);
  return `rgb(${c(ar, br)}, ${c(ag, bg)}, ${c(ab, bb)})`;
};

const rand = (min: number, max: number) => min + Math.random() * (max - min);

interface Game {
  stop: () => void;
  score: () => { score: number; hi: number };
}

export const startTrex = (
  canvas: HTMLCanvasElement,
  fgHex: string,
  bgHex: string,
  onExit: (score: number, hi: number) => void,
  surface: HTMLElement = canvas,
  viewWidth = W
): Game => {
  const zoomed = viewWidth < W;
  const maxSpeed = zoomed ? PHONE_MAX_SPEED : MAX_SPEED;
  const pace = zoomed ? PHONE_PACE : 1;
  const ctx = canvas.getContext('2d')!;
  // Re-run on resize and rotation so the drawing stays crisp at any size and pixel ratio.
  let scale = 1;
  const fit = () => {
    scale = (canvas.clientWidth / viewWidth) * (window.devicePixelRatio || 1);
    canvas.width = Math.round(viewWidth * scale);
    canvas.height = Math.round(H * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.imageSmoothingEnabled = false;
  };
  fit();
  const isPhone = () => zoomed;

  let audio: AudioContext | null = null;
  const beep = (freq: number, duration: number, type: OscillatorType = 'square', delay = 0) => {
    try {
      audio = audio || new AudioContext();
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      const start = audio.currentTime + delay;
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.05, start);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      osc.connect(gain).connect(audio.destination);
      osc.start(start);
      osc.stop(start + duration);
    } catch {
      return;
    }
  };

  let hi = Number(localStorage.getItem(HI_KEY)) || 0;
  let state: 'waiting' | 'running' | 'over' = 'waiting';
  let overAt = 0;
  let speed = START_SPEED;
  let distance = 0;
  let score = 0;
  let flashUntil = 0;
  let night = 0;
  let dinoY = 0;
  let velocity = 0;
  let jumpHeld = false;
  let duckHeld = false;
  let legTick = 0;
  let groundOffset = 0;
  let obstacles: Obstacle[] = [];
  let clouds: Cloud[] = [{ x: 200, y: 30 }, { x: 450, y: 55 }];
  let raf = 0;
  let last = performance.now();

  const reset = () => {
    speed = START_SPEED;
    distance = 0;
    score = 0;
    dinoY = 0;
    velocity = 0;
    obstacles = [];
    night = 0;
    state = 'running';
  };

  const onGround = () => dinoY <= 0;
  const isDucking = () => duckHeld && onGround() && state === 'running';

  const jump = () => {
    if (state === 'waiting') {
      reset();
    } else if (state === 'over') {
      if (performance.now() - overAt < 400) return;
      reset();
    }
    if (onGround()) {
      velocity = JUMP_VELOCITY;
      beep(520, 0.06);
    }
  };

  const spawnObstacle = () => {
    if (score >= BIRD_MIN_SCORE && Math.random() < 0.3) {
      const size = spriteSize(BIRD[0]);
      const tops = [GROUND_Y - 36, GROUND_Y - 58, GROUND_Y - 84];
      obstacles.push({ kind: 'bird', x: viewWidth, y: tops[Math.floor(Math.random() * 3)], ...size, units: [], flap: 0 });
      return;
    }
    const large = Math.random() < 0.5;
    const maxCount = speed > 8 ? 3 : speed > 6.5 ? 2 : 1;
    const count = 1 + Math.floor(Math.random() * maxCount);
    const units = Array.from({ length: count }, () => (large ? { w: 24, h: 48 } : { w: 16, h: 34 }));
    const w = units.reduce((sum, u) => sum + u.w + 2, -2);
    const h = Math.max(...units.map((u) => u.h));
    obstacles.push({ kind: 'cactus', x: viewWidth, y: GROUND_Y - h, w, h, units, flap: 0 });
  };

  const dinoTop = () => (isDucking() ? GROUND_Y - DUCK[0].length * PIXEL : GROUND_Y - DINO.stand.length * PIXEL - dinoY);

  const collides = (o: Obstacle) => {
    const top = dinoTop();
    return (isDucking() ? DUCK_HITS : STAND_HITS).some(([x, y, w, h]) => {
      const left = DINO_X + x * PIXEL;
      const upper = top + y * PIXEL;
      return left < o.x + o.w - 2 && left + w * PIXEL > o.x + 2 && upper < o.y + o.h - 2 && upper + h * PIXEL > o.y + 2;
    });
  };

  const update = (f: number) => {
    if (state !== 'running') return;

    speed = Math.min(maxSpeed, speed + ACCELERATION * f);
    distance += speed * f;
    const newScore = Math.floor(distance * 0.025);
    if (Math.floor(newScore / 100) > Math.floor(score / 100)) {
      flashUntil = performance.now() + 800;
      beep(880, 0.08);
      beep(1320, 0.1, 'square', 0.09);
    }
    score = newScore;

    if (!onGround() || velocity < 0) {
      if (!jumpHeld && velocity < MIN_JUMP_VELOCITY) velocity = MIN_JUMP_VELOCITY;
      velocity += GRAVITY * (duckHeld ? 3 : 1) * f;
      dinoY -= velocity * f;
      if (dinoY <= 0) {
        dinoY = 0;
        velocity = 0;
      }
    }

    legTick += f;
    groundOffset = (groundOffset + speed * pace * f) % 24;
    clouds.forEach((c) => (c.x -= 0.4 * f));
    clouds = clouds.filter((c) => c.x > -60);
    if (clouds.length < 3 && Math.random() < 0.005 * f) clouds.push({ x: viewWidth, y: rand(15, 70) });

    obstacles.forEach((o) => {
      o.x -= (o.kind === 'bird' ? speed + 0.8 : speed) * pace * f;
      if (o.kind === 'bird') o.flap += f;
    });
    obstacles = obstacles.filter((o) => o.x + o.w > 0);

    const lastObstacle = obstacles[obstacles.length - 1];
    const framesApart = Math.max(42, 110 - score * 0.06) * rand(0.8, 1.3);
    const gap = Math.max(framesApart * speed, 140) * pace;
    if (!lastObstacle || lastObstacle.x + lastObstacle.w < viewWidth - gap) spawnObstacle();

    const targetNight = Math.floor(score / NIGHT_EVERY) % 2;
    night += Math.sign(targetNight - night) * Math.min(Math.abs(targetNight - night), 0.02 * f);

    if (obstacles.some(collides)) {
      state = 'over';
      overAt = performance.now();
      beep(140, 0.3, 'sawtooth');
      if (score > hi) {
        hi = score;
        localStorage.setItem(HI_KEY, String(hi));
      }
    }
  };

  // Sprites, cacti and the ground are filled with edges snapped to device pixels, so they stay crisp at any zoom.
  const snapped = (draw: () => void) => {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    draw();
    ctx.restore();
  };
  const block = (x: number, y: number, w: number, h: number) => {
    const [x0, y0, x1, y1] = [x, y, x + w, y + h].map((v) => Math.round(v * scale));
    ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  };

  const drawSprite = (sprite: Sprite, x: number, y: number) =>
    snapped(() =>
      sprite.forEach((row, r) => {
        for (let c = 0; c < row.length; c++) {
          if (row[c] === '#') block(x + c * PIXEL, y + r * PIXEL, PIXEL, PIXEL);
        }
      })
    );

  const drawCactus = (o: Obstacle) => snapped(() => {
    let x = o.x;
    o.units.forEach(({ w, h }) => {
      const trunk = Math.round(w * 0.4);
      const tx = x + (w - trunk) / 2;
      const top = GROUND_Y - h;
      block(tx, top, trunk, h);
      block(x, top + h * 0.3, 4, h * 0.3);
      block(x, top + h * 0.55, tx - x, 4);
      block(x + w - 4, top + h * 0.2, 4, h * 0.3);
      block(tx + trunk, top + h * 0.45, x + w - tx - trunk, 4);
      x += w + 2;
    });
  });

  const drawDino = () => {
    const legFrame = Math.floor(legTick / 6) % 2;
    const frame = isDucking()
      ? DUCK[legFrame]
      : state === 'over'
        ? DINO.dead
        : !onGround()
          ? DINO.jump
          : state === 'running'
            ? [DINO.runA, DINO.runB][legFrame]
            : DINO.stand;
    drawSprite(frame, DINO_X, dinoTop());
  };

  const drawCloud = (c: Cloud) => {
    ctx.globalAlpha = 0.35;
    ctx.fillRect(c.x + 8, c.y, 24, 2);
    ctx.fillRect(c.x + 4, c.y + 2, 4, 2);
    ctx.fillRect(c.x + 32, c.y + 2, 6, 2);
    ctx.fillRect(c.x, c.y + 4, 4, 6);
    ctx.fillRect(c.x + 38, c.y + 4, 4, 6);
    ctx.fillRect(c.x, c.y + 10, 42, 2);
    ctx.globalAlpha = 1;
  };

  const pad = (n: number) => String(n).padStart(5, '0');

  const draw = () => {
    const fg = mix(fgHex, bgHex, night);
    const bg = mix(bgHex, fgHex, night);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, viewWidth, H);
    ctx.fillStyle = fg;

    clouds.forEach(drawCloud);

    snapped(() => block(0, GROUND_Y, viewWidth, 1));
    for (let x = -groundOffset; x < viewWidth; x += 24) {
      ctx.fillRect(x + 3, GROUND_Y + 4, 2, 1);
      ctx.fillRect(x + 14, GROUND_Y + 7, 3, 1);
    }

    obstacles.forEach((o) => {
      if (o.kind === 'cactus') drawCactus(o);
      else drawSprite(BIRD[Math.floor(o.flap / 10) % 2], o.x, o.y);
    });
    drawDino();

    ctx.font = '12px CascadiaCode, monospace';
    ctx.textAlign = 'right';
    const flashing = performance.now() < flashUntil && Math.floor(performance.now() / 150) % 2 === 0;
    ctx.globalAlpha = 0.6;
    ctx.fillText(`HI ${pad(hi)}`, viewWidth - 70, 18);
    ctx.globalAlpha = 1;
    if (!flashing) ctx.fillText(pad(score), viewWidth - 12, 18);

    ctx.textAlign = 'center';
    if (state === 'waiting') {
      ctx.fillText(isPhone() ? 'Tap to start' : 'Press SPACE / ↑ to start  ·  ↓ to duck  ·  Esc to exit', viewWidth / 2, 60);
    } else if (state === 'over') {
      ctx.font = '16px CascadiaCode, monospace';
      ctx.fillText('G A M E   O V E R', viewWidth / 2, 60);
      ctx.font = '11px CascadiaCode, monospace';
      ctx.fillText(isPhone() ? 'Tap to play again' : 'SPACE to play again  ·  Esc to exit', viewWidth / 2, 82);
    }
  };

  const loop = (now: number) => {
    // rAF timestamps can be older than the performance.now() taken at start
    const f = Math.max(0, Math.min(now - last, 50)) / (1000 / 60);
    last = now;
    update(f);
    draw();
    raf = requestAnimationFrame(loop);
  };

  const keyDown = (e: KeyboardEvent) => {
    if ((e.ctrlKey && e.key.toLowerCase() === 'x') || e.key === 'Escape') {
      e.preventDefault();
      stop();
      onExit(score, hi);
      return;
    }
    if (e.code === 'Space' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!jumpHeld) jump();
      jumpHeld = true;
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      duckHeld = true;
    }
  };
  const keyUp = (e: KeyboardEvent) => {
    if (e.code === 'Space' || e.key === 'ArrowUp') jumpHeld = false;
    if (e.key === 'ArrowDown') duckHeld = false;
  };
  const touchStart = (e: TouchEvent) => {
    if ((e.target as Element).closest?.('button')) return;
    e.preventDefault();
    jumpHeld = true;
    jump();
  };
  const touchEnd = () => {
    jumpHeld = false;
  };

  const stop = () => {
    cancelAnimationFrame(raf);
    window.removeEventListener('keydown', keyDown);
    window.removeEventListener('keyup', keyUp);
    window.removeEventListener('resize', fit);
    surface.removeEventListener('touchstart', touchStart);
    surface.removeEventListener('touchend', touchEnd);
    audio?.close().catch(() => undefined);
  };

  window.addEventListener('keydown', keyDown);
  window.addEventListener('keyup', keyUp);
  window.addEventListener('resize', fit);
  surface.addEventListener('touchstart', touchStart, { passive: false });
  surface.addEventListener('touchend', touchEnd);
  raf = requestAnimationFrame(loop);

  return { stop, score: () => ({ score, hi }) };
};
