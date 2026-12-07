import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { PNG } from 'pngjs';

const FRAME_LOGICAL = 16;
const SCALE = 3;
const FRAME_PX = FRAME_LOGICAL * SCALE; // 48x48
const COLS = 4; // 4 frames per animation
const ROWS = 7; // idle, happy, sad, sleep, celebrate, curious, interaction

function hexToRgba(hex) {
  const clean = hex.replace('#', '');
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
    255,
  ];
}

function setLogicalPixel(png, frameCol, frameRow, lx, ly, rgba) {
  if (lx < 0 || lx >= FRAME_LOGICAL || ly < 0 || ly >= FRAME_LOGICAL) return;
  const baseX = frameCol * FRAME_PX + lx * SCALE;
  const baseY = frameRow * FRAME_PX + ly * SCALE;
  for (let dy = 0; dy < SCALE; dy++) {
    for (let dx = 0; dx < SCALE; dx++) {
      const idx = ((baseY + dy) * png.width + (baseX + dx)) * 4;
      png.data[idx] = rgba[0];
      png.data[idx + 1] = rgba[1];
      png.data[idx + 2] = rgba[2];
      png.data[idx + 3] = rgba[3];
    }
  }
}

function drawGrid(png, col, row, grid, palette, offsetX = 0, offsetY = 0) {
  for (let y = 0; y < grid.length; y++) {
    const line = grid[y];
    for (let x = 0; x < line.length; x++) {
      const ch = line[x];
      if (ch === '.' || !palette[ch]) continue;
      setLogicalPixel(png, col, row, x + offsetX, y + offsetY, palette[ch]);
    }
  }
}

// 16x16 Pixel Art Templates
const CHINCHILLA_BASE = [
  '..OO........OO..',
  '.OPBO......OBPO.',
  '.OPBOOOOOOOOBPO.',
  '..OBBBBBBBBBBO..',
  '..OBBWWWWWWBBO..',
  '.OBBWEWWWWWEWBO.',
  '.OBBWWWWWWWWWBBO',
  '.OBBWWPWWWPWWBBO',
  '..OBBBBBBBBBBO..',
  '..OBBBBBBBBBBOOO',
  '.OBBWWWWWWWWBOBO',
  '.OBBWWWWWWWWBOBO',
  '..OBBBBBBBBBBOO.',
  '..OBBBBBBBBBBO..',
  '...OOBB..BBOO...',
  '....OOO..OOO....',
];

const GUINEA_PIG_BASE = [
  '................',
  '................',
  '...OOO....OOO...',
  '..OBBBOOOOBBBO..',
  '..OBWWWWWWWWBO..',
  '.OBWWEWWWWWEWBO.',
  '.OBWWWWWWWWWWBO.',
  '.OBWWWPWWPWWWBO.',
  '.OBBBBBBBBBBBBO.',
  '.OBBWWWWWWWWBBO.',
  '.OBBCCCCCCCCBBO.',
  '.OBBBBBBBBBBBBO.',
  '..OBBWWWWWWBBO..',
  '...OOBB..BBOO...',
  '....OOO..OOO....',
  '................',
];

const BEE_BASE = [
  '.....OOOOOO.....',
  '....OCCCCCCCO...',
  '.....OOOOOOO....',
  '....OYYYYYYYO...',
  '...OYYEYYYYEYO..',
  '...OYYYYYYYYYO..',
  '...OYYPYYYPYYO..',
  '..OYYYYYYYYYYYO.',
  '..OBBBBBBBBBBBO.',
  '..OYYYYYYYYYYYO.',
  '..OBBBBBBBBBBBO.',
  '...OYYYYYYYYYO..',
  '....OOOOOOOOO...',
  '.......OOO......',
  '........O.......',
  '................',
];

const LIZARD_BASE = [
  '................',
  '....OOOOOOOO....',
  '...OGGGGGGGGO...',
  '..OGGEGGGGGEGO..',
  '..OGGGGGGGGGGO..',
  '..OGGLLLLLLGGO..',
  '...OOGGGGGGOO...',
  '....OGGGGGGO....',
  '...OGGLLLLGGO...',
  '..OOGGLLLLGGOO..',
  '..O.OGGGGGGO.O..',
  '....OGGGGGGO..OO',
  '...OOGG..GGOO.OG',
  '...OO......OOOO.',
  '................',
  '................',
];

const DINO_BASE = [
  '..OOOO..........',
  '.OBBBBO.........',
  '.OBEBBO.........',
  '.OBBBBBO........',
  '..OOBBBO........',
  '....OBBBO.......',
  '....OBBBO.......',
  '....OBBBBOOOO...',
  '....OBBWWBBBBOO.',
  '...OBBBWWBBBBBO.',
  '..OOBBBBBBBBBBO.',
  '.OBBBBBBBBBBBBO.',
  '..OOOBBBOOBBBO..',
  '....OBBO..OBBO..',
  '....OOOO..OOOO..',
  '................',
];

const PENCIL_BASE = [
  '.....OOOOOO.....',
  '....OPPPPPPO....',
  '....OPPPPPPO....',
  '....OSSSSSSO....',
  '....OYYYYYYO....',
  '....OYYYYYYO....',
  '....OYEYYEYO....',
  '....OYYYYYYO....',
  '....OYYYYYYO....',
  '....OYYYYYYO....',
  '....OYYYYYYO....',
  '....OWWWWWWO....',
  '.....OWWWWO.....',
  '......OLLO......',
  '.......OO.......',
  '................',
];

const PALETTES = {
  chinchilla: {
    O: hexToRgba('#2D2424'),
    B: hexToRgba('#A6B8CC'),
    W: hexToRgba('#E8EEF5'),
    P: hexToRgba('#F6C8D7'),
    E: hexToRgba('#2D2424'),
  },
  'guinea-pig': {
    O: hexToRgba('#2D2424'),
    B: hexToRgba('#E8B87D'),
    W: hexToRgba('#FFF4E0'),
    C: hexToRgba('#D98A5F'),
    P: hexToRgba('#F6C8D7'),
    E: hexToRgba('#2D2424'),
  },
  bee: {
    O: hexToRgba('#2D2424'),
    Y: hexToRgba('#F9D99A'),
    B: hexToRgba('#4A3B32'),
    C: hexToRgba('#E6F4FF'),
    P: hexToRgba('#F6C8D7'),
    E: hexToRgba('#2D2424'),
  },
  lizard: {
    O: hexToRgba('#1E293B'),
    G: hexToRgba('#4ADE80'),
    L: hexToRgba('#BBF7D0'),
    E: hexToRgba('#1E293B'),
  },
  dino: {
    O: hexToRgba('#1E293B'),
    B: hexToRgba('#38BDF8'),
    W: hexToRgba('#BAE6FD'),
    E: hexToRgba('#1E293B'),
  },
  pencil: {
    O: hexToRgba('#2D2424'),
    P: hexToRgba('#F6C8D7'),
    S: hexToRgba('#CBD5E1'),
    Y: hexToRgba('#F9D99A'),
    W: hexToRgba('#FDE68A'),
    L: hexToRgba('#475569'),
    E: hexToRgba('#1E293B'),
  },
};

function applyStateOverlay(png, col, row, state, species, palette) {
  const star = hexToRgba('#F9D99A');
  const heart = hexToRgba('#F6C8D7');
  const zzz = hexToRgba('#7E9CD6');

  // Blink on frame 2 for idle/curious
  if ((state === 'idle' || state === 'curious') && col === 2) {
    // Soft closed eyes
    const eyeY = species === 'chinchilla' ? 5 : species === 'guinea-pig' ? 5 : species === 'lizard' ? 3 : species === 'dino' ? 2 : species === 'pencil' ? 6 : 4;
    const x1 = species === 'chinchilla' ? 4 : species === 'guinea-pig' ? 5 : species === 'lizard' ? 5 : species === 'dino' ? 3 : species === 'pencil' ? 6 : 6;
    const x2 = species === 'chinchilla' ? 11 : species === 'guinea-pig' ? 11 : species === 'lizard' ? 11 : species === 'dino' ? 3 : species === 'pencil' ? 9 : 11;
    setLogicalPixel(png, col, row, x1, eyeY, palette.B ?? palette.Y ?? palette.G);
    setLogicalPixel(png, col, row, x2, eyeY, palette.B ?? palette.Y ?? palette.G);
  }

  if (state === 'sleep' && species === 'pencil') {
    setLogicalPixel(png, col, row, 6, 6, palette.Y);
    setLogicalPixel(png, col, row, 9, 6, palette.Y);
  }

  if (state === 'sleep') {
    // Zzz pixels
    if (col % 2 === 0) {
      setLogicalPixel(png, col, row, 12, 2, zzz);
      setLogicalPixel(png, col, row, 13, 2, zzz);
      setLogicalPixel(png, col, row, 12, 3, zzz);
      setLogicalPixel(png, col, row, 13, 3, zzz);
    } else {
      setLogicalPixel(png, col, row, 13, 1, zzz);
      setLogicalPixel(png, col, row, 14, 1, zzz);
      setLogicalPixel(png, col, row, 13, 2, zzz);
      setLogicalPixel(png, col, row, 14, 2, zzz);
    }
  }

  if (state === 'celebrate' || state === 'happy') {
    if (col === 1 || col === 3) {
      setLogicalPixel(png, col, row, 1, 2, star);
      setLogicalPixel(png, col, row, 14, 2, star);
    }
    if (state === 'celebrate' && (col === 0 || col === 2)) {
      setLogicalPixel(png, col, row, 2, 1, heart);
      setLogicalPixel(png, col, row, 13, 1, heart);
    }
  }

  if (state === 'interaction') {
    const hy = 2 - (col % 2);
    setLogicalPixel(png, col, row, 7, hy, heart);
    setLogicalPixel(png, col, row, 8, hy, heart);
    setLogicalPixel(png, col, row, 6, hy + 1, heart);
    setLogicalPixel(png, col, row, 9, hy + 1, heart);
  }
}

function generateSpeciesSpritesheet(species, grid) {
  const png = new PNG({ width: COLS * FRAME_PX, height: ROWS * FRAME_PX });
  const palette = PALETTES[species];
  const states = ['idle', 'happy', 'sad', 'sleep', 'celebrate', 'curious', 'interaction'];

  for (let row = 0; row < ROWS; row++) {
    const state = states[row];
    for (let col = 0; col < COLS; col++) {
      let ox = 0;
      let oy = 0;

      if (state === 'idle') {
        oy = col === 1 ? -1 : 0;
      } else if (state === 'happy' || state === 'celebrate') {
        oy = col === 1 || col === 3 ? -2 : 0;
      } else if (state === 'sad') {
        oy = col === 2 ? 1 : 0;
      } else if (state === 'curious') {
        ox = col === 1 ? -1 : col === 3 ? 1 : 0;
      } else if (state === 'interaction') {
        oy = col === 1 ? -2 : col === 2 ? -1 : 0;
      }

      drawGrid(png, col, row, grid, palette, ox, oy);
      applyStateOverlay(png, col, row, state, species, palette);
    }
  }

  const outDir = resolve(process.cwd(), 'public', 'sprites', species);
  mkdirSync(outDir, { recursive: true });
  writeFileSync(resolve(outDir, 'spritesheet.png'), PNG.sync.write(png));
}

function generateAppIcon(size) {
  const png = new PNG({ width: size, height: size });
  const bg = hexToRgba('#FFF1D6');
  const border = hexToRgba('#F6C8D7');
  const mint = hexToRgba('#B9E4CF');
  const dark = hexToRgba('#2D2424');

  // Fill background
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const isBorder = x < size * 0.08 || x >= size * 0.92 || y < size * 0.08 || y >= size * 0.92;
      const c = isBorder ? border : bg;
      png.data[idx] = c[0];
      png.data[idx + 1] = c[1];
      png.data[idx + 2] = c[2];
      png.data[idx + 3] = 255;
    }
  }

  // Draw pixel chinchilla centered in the icon
  const scale = Math.floor(size / 20);
  const offset = Math.floor((size - 16 * scale) / 2);
  const palette = PALETTES.chinchilla;

  for (let gy = 0; gy < 16; gy++) {
    for (let gx = 0; gx < 16; gx++) {
      const ch = CHINCHILLA_BASE[gy][gx];
      const rgba = ch === '.' ? (gy > 12 ? mint : null) : palette[ch] ?? dark;
      if (!rgba) continue;
      if (ch === '.') continue;
      for (let dy = 0; dy < scale; dy++) {
        for (let dx = 0; dx < scale; dx++) {
          const px = offset + gx * scale + dx;
          const py = offset + gy * scale + dy;
          if (px >= 0 && px < size && py >= 0 && py < size) {
            const idx = (py * size + px) * 4;
            png.data[idx] = rgba[0];
            png.data[idx + 1] = rgba[1];
            png.data[idx + 2] = rgba[2];
            png.data[idx + 3] = 255;
          }
        }
      }
    }
  }

  const outDir = resolve(process.cwd(), 'public', 'icons');
  mkdirSync(outDir, { recursive: true });
  writeFileSync(resolve(outDir, `icon-${size}.png`), PNG.sync.write(png));
}

generateSpeciesSpritesheet('chinchilla', CHINCHILLA_BASE);
generateSpeciesSpritesheet('guinea-pig', GUINEA_PIG_BASE);
generateSpeciesSpritesheet('bee', BEE_BASE);
generateSpeciesSpritesheet('lizard', LIZARD_BASE);
generateSpeciesSpritesheet('dino', DINO_BASE);
generateSpeciesSpritesheet('pencil', PENCIL_BASE);
generateAppIcon(192);
generateAppIcon(512);
console.log('Generated spritesheets and PWA icons successfully.');
