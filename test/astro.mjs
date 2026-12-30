// The sun and moon against Astropy.
import fs from 'fs'; import { sunFrom, moonFrom } from '../public/js/astro.js';
const ref = JSON.parse(fs.readFileSync(new URL('./astro_ref.json', import.meta.url))), worst = { sun: 0, moon: 0 };
for (const [b, j, H, dec] of ref) { const o = (b === 'sun' ? sunFrom : moonFrom)(j); let dh = ((o.H - H + 540) % 360) - 180; dh *= Math.cos(dec * Math.PI / 180); worst[b] = Math.max(worst[b], Math.hypot(dh, o.dec - dec)); }
console.log('largest error in degrees', worst); if (worst.sun > .02 || worst.moon > .04) { console.error('FAIL'); process.exit(1); }
