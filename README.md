# png-squeeze — smallest lossless PNG for 1280×720 screenshots

Entry for the make.fun bounty [Squeeze screenshots into the smallest PNG](https://make.fun/bounty/png-squeeze-01-run-20261127) ($100, 50 places).

## How it works

`main.ts` (Node 22, stdlib only) answers a set of 8 screenshots in one run:

1. **Colour forms** — for each image it screens every form the kit's `scale.mjs`
   offers: a palette (by count, and by luminance) when the image has at most 256
   colours; grey / grey+alpha / RGB / RGBA otherwise; and a tRNS key when the
   image has one fully transparent value no opaque pixel uses. A palette image
   holds a third of the bytes of RGB or less, so the choice matters most.
2. **Filters** — each form is tried with fixed filters (None, Sub, Up, Paeth),
   the min-sum and fewest-pairs heuristics, and brute force (each row's filter
   chosen by actually deflating that row). The screen weighs each choice by
   zlib level 6 and keeps the smallest.
3. **Deflate** — the winner is re-deflated at level 9, trying the default,
   filtered and fixed strategies at memLevel 9 and 8, keeping the smallest
   stream. Level 9 beats the scale's level 6 by ~5%; brute force (which the
   scale leaves out) adds a little more.

The output is written with the kit's own chunk writer — IHDR, PLTE, tRNS, IDAT,
IEND only, bit depth 8, no interlacing — and verified lossless with the
checker's own decoder.

## Practice-set result

| instance | theme | bytes | scale | points |
|----------|-------|------:|------:|-------:|
| i001 | flat | 12,496 | 13,547 | 718 |
| i002 | rich | 51,852 | 55,063 | 706 |
| i003 | alpha | 106,644 | 107,892 | 674 |
| i004 | grey | 105,605 | 110,521 | 696 |
| i005 | flat | 16,552 | 18,669 | 742 |
| i006 | rich | 178,606 | 185,295 | 691 |
| i007 | alpha | 60,890 | 64,285 | 702 |
| i008 | grey | 24,897 | 26,807 | 714 |

**Score 705,452 / 1,000,000** (the scale itself is 667; the reference ~760–790).
All 8 outputs verified pixel-exact. Whole set runs in ~15 s on one CPU,
inside the 60 s wall. Fully deterministic — no clock, no randomness.

`png.mjs` and `scale.mjs` are make.fun's own MIT code from the kit (the
checker's decoder and the scale compressor); `main.ts` is the entry built on them.
