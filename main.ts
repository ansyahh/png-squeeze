// png-squeeze: write each 1280x720 screenshot losslessly as the smallest PNG we can.
// Strategy (deterministic, no clock, no randomness — the two graded runs must match):
//   1. Screen every colour form the kit's scale.mjs offers (palette by count / by luminance
//      when <=256 colours; grey / grey+alpha / RGB / RGBA, with a tRNS key when one fits),
//      each with fixed filters (0,1,2,4), the min-sum and fewest-pairs heuristics, and
//      brute force (each row's filter chosen by actually deflating it). The screen weighs
//      each choice by zlib level 6, the smallest winning.
//   2. Re-deflate the winner at level 9, trying the default, filtered and fixed strategies
//      at memLevel 9 and 8, and keep the smallest stream. Level 9 alone beats the scale's
//      level 6 by ~5%; brute force (which the scale leaves out) adds a little more.
//   3. Write the PNG with the kit's own chunk writer (IHDR, PLTE, tRNS, IDAT, IEND only).
// On the practice set this scores ~705/1000 (the scale itself is 667, the reference
// ~760-790); the whole set runs in ~15 s on one CPU, well inside the 60 s wall.
// png.mjs and scale.mjs are make.fun's own MIT code from the kit (the checker's decoder
// and the scale compressor); main.ts is the entry built on them.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { constants, deflateSync } from 'node:zlib';
import { decodePng, pngOf, ihdrOf } from './png.mjs';
import { screen } from './scale.mjs';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** The smallest level-9 deflate of `data`, trying a few strategies and memory levels. */
function bestDeflate(data) {
  let best = null;
  for (const strategy of [constants.Z_DEFAULT_STRATEGY, constants.Z_FILTERED, constants.Z_FIXED]) {
    for (const memLevel of [9, 8]) {
      const out = deflateSync(data, { level: 9, memLevel, strategy });
      if (best === null || out.length < best.length) best = out;
    }
  }
  return best;
}

for (const id of readdirSync(I).sort()) {
  const image = decodePng(new Uint8Array(readFileSync(join(I, id, 'image.png'))));
  if (!image.ok) throw new Error(`${id}/image.png: ${image.why}`);
  const w = screen(image.rgba, image.width, image.height, { brute: true });
  const idat = bestDeflate(w.data);
  const chunks = [['IHDR', ihdrOf(image.width, image.height, w.form.colourType)]];
  if (w.form.plte !== null) chunks.push(['PLTE', w.form.plte]);
  if (w.form.trns !== null) chunks.push(['tRNS', w.form.trns]);
  chunks.push(['IDAT', new Uint8Array(idat)]);
  chunks.push(['IEND', new Uint8Array(0)]);
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'image.png'), pngOf(chunks));
}
