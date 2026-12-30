// Contact sheet of the film: node tools/contact.mjs out.pgm [first] [last] [step] [cols]
import { drawFilm, W, H } from '../public/js/film.js'; import { textWidth } from '../public/js/font.js'; import { LINES } from '../public/js/story.js'; import fs from 'fs';
for (const [f, a, b] of LINES) for (const s of [a, b]) if (textWidth(s) > W - 4) console.log('too wide', f, s, textWidth(s));
const [out, a = -56, b = 56, st = 4, cols = 4] = process.argv.slice(2).map((v, i) => i ? +v : v), S = 3, fs_ = [];
for (let f = a; f <= b; f += st) fs_.push(f);
const rows = Math.ceil(fs_.length / cols), w = cols * (W + 4) * S, h = rows * (H + 4) * S, img = Buffer.alloc(w * h, 60);
fs_.forEach((f, n) => { const p = drawFilm(f), ox = (n % cols) * (W + 4), oy = Math.floor(n / cols) * (H + 4); for (let y = 0; y < H * S; y++) for (let x = 0; x < W * S; x++) img[(oy * S + y) * w + ox * S + x] = p[(y / S | 0) * W + (x / S | 0)] ? 255 : 12; });
fs.writeFileSync(out, Buffer.concat([Buffer.from(`P5 ${w} ${h} 255\n`), img]));
