// Where the sun and moon are. After Jean Meeus, "Astronomical Algorithms", shortened to about 0.01 degrees.
// Checked against Astropy in test/astro.mjs.
const R = Math.PI / 180, { sin, cos, tan, atan2, asin, sqrt, PI } = Math;
const mod = (a, n) => ((a % n) + n) % n;
export const SITE = { lat: 32.70, lon: -114.62, tz: -7, name: 'near Yuma, Arizona' }; // Arizona keeps one clock all year

export const jd = ms => ms / 86400000 + 2440587.5;
export const msOf = j => (j - 2440587.5) * 86400000;
function deltaT(j) { // seconds between clock time and dynamical time
  const y = 2000 + (j - 2451545) / 365.25, u = (y - 1820) / 100;
  if (y > 1986 && y < 2050) return 63.86 + .3345 * (y - 2000) - .0603 * (y - 2000) ** 2 * (y < 2005 ? 1 : 0) + (y >= 2005 ? -1.5 + .18 * (y - 2005) : 0) - (y >= 2005 ? .3345 * (y - 2005) : 0);
  return -20 + 32 * u * u;
}
export function obliquity(T) { // Laskar 1986, good for ten thousand years either side of 2000
  const U = T / 100; let s = 0; const c = [2.45, 5.79, 27.87, 7.12, -39.05, -249.67, -51.38, 1999.25, -1.55, -4680.93];
  for (const k of c) s = (s + k) * U; return 23 + 26 / 60 + (21.448 + s) / 3600;
}
export function siderealDeg(j) { const T = (j - 2451545) / 36525; return mod(280.46061837 + 360.98564736629 * (j - 2451545) + .000387933 * T * T, 360); }

function toEq(lon, lat, eps) {
  lon *= R; lat *= R; eps *= R;
  return { ra: atan2(sin(lon) * cos(eps) - tan(lat) * sin(eps), cos(lon)) / R, dec: asin(sin(lat) * cos(eps) + cos(lat) * sin(eps) * sin(lon)) / R };
}
export function sun(j) {
  const T = (j + deltaT(j) / 86400 - 2451545) / 36525;
  const L0 = 280.46646 + 36000.76983 * T + .0003032 * T * T, M = (357.52911 + 35999.05029 * T - .0001537 * T * T) * R;
  const e = .016708634 - .000042037 * T - .0000001267 * T * T;
  const C = (1.914602 - .004817 * T - .000014 * T * T) * sin(M) + (.019993 - .000101 * T) * sin(2 * M) + .000289 * sin(3 * M);
  const om = (125.04 - 1934.136 * T) * R, r = 1.000001018 * (1 - e * e) / (1 + e * cos(M + C * R));
  const lon = L0 + C - .00569 - .00478 * sin(om), eps = obliquity(T) + .00256 * cos(om);
  return { ...toEq(lon, 0, eps), lon: mod(lon, 360), dist: r, sd: .26656 / r }; // sd: angular radius in degrees
}
const LR = [[0,0,1,0,6288774,-20905355],[2,0,-1,0,1274027,-3699111],[2,0,0,0,658314,-2955968],[0,0,2,0,213618,-569925],[0,1,0,0,-185116,48888],[0,0,0,2,-114332,-3149],[2,0,-2,0,58793,246158],[2,-1,-1,0,57066,-152138],[2,0,1,0,53322,-170733],[2,-1,0,0,45758,-204586],[0,1,-1,0,-40923,-129620],[1,0,0,0,-34720,108743],[0,1,1,0,-30383,104755],[2,0,0,-2,15327,10321],[0,0,1,2,-12528,0],[0,0,1,-2,10980,79661],[4,0,-1,0,10675,-34782],[0,0,3,0,10034,-23210],[4,0,-2,0,8548,-21636],[2,1,-1,0,-7888,24208],[2,1,0,0,-6766,30824],[1,0,-1,0,-5163,-8379],[1,1,0,0,4987,-16675],[2,-1,1,0,4036,-12831],[2,0,2,0,3994,-10445],[4,0,0,0,3861,-11650],[2,0,-3,0,3665,14403],[0,1,-2,0,-2689,-7003],[2,-1,-2,0,2390,10056],[1,0,1,0,-2348,6322],[2,-2,0,0,2236,-9884]];
const BB = [[0,0,0,1,5128122],[0,0,1,1,280602],[0,0,1,-1,277693],[2,0,0,-1,173237],[2,0,-1,1,55413],[2,0,-1,-1,46271],[2,0,0,1,32573],[0,0,2,1,17198],[2,0,1,-1,9266],[0,0,2,-1,8822],[2,-1,0,-1,8216],[2,0,-2,-1,4324],[2,0,1,1,4200],[2,1,0,-1,-3359],[2,-1,-1,1,2463],[2,-1,0,1,2211],[2,-1,-1,-1,2065],[0,1,-1,-1,-1870],[4,0,-1,-1,1828],[0,1,0,1,-1794],[0,0,0,3,-1749],[0,1,-1,1,-1565],[1,0,0,1,-1491],[0,1,1,1,-1475],[0,1,1,-1,-1410],[0,1,0,-1,-1344],[1,0,0,-1,-1335]];
export function moon(j) {
  const T = (j + deltaT(j) / 86400 - 2451545) / 36525, T2 = T * T, T3 = T2 * T;
  const Lp = 218.3164477 + 481267.88123421 * T - .0015786 * T2 + T3 / 538841, D = (297.8501921 + 445267.1114034 * T - .0018819 * T2 + T3 / 545868) * R;
  const M = (357.5291092 + 35999.0502909 * T - .0001536 * T2) * R, Mp = (134.9633964 + 477198.8675055 * T + .0087414 * T2 + T3 / 69699) * R, F = (93.272095 + 483202.0175233 * T - .0036539 * T2) * R;
  const E = 1 - .002516 * T - .0000074 * T2, A1 = (119.75 + 131.849 * T) * R, A2 = (53.09 + 479264.29 * T) * R, A3 = (313.45 + 481266.484 * T) * R, LL = Lp * R;
  let l = 0, r = 0, b = 0;
  for (const [d, m, p, f, s, c] of LR) { const a = d * D + m * M + p * Mp + f * F, k = E ** Math.abs(m); l += k * s * sin(a); r += k * c * cos(a); }
  for (const [d, m, p, f, s] of BB) b += E ** Math.abs(m) * s * sin(d * D + m * M + p * Mp + f * F);
  l += 3958 * sin(A1) + 1962 * sin(LL - F) + 318 * sin(A2);
  b += -2235 * sin(LL) + 382 * sin(A3) + 175 * sin(A1 - F) + 175 * sin(A1 + F) + 127 * sin(LL - Mp) - 115 * sin(LL + Mp);
  const om = (125.04452 - 1934.136261 * T) * R, dist = 385000.56 + r / 1000;
  const lon = Lp + l / 1e6 - .00478 * sin(om), eps = obliquity(T) + .00256 * cos(om);
  return { ...toEq(lon, b / 1e6, eps), lon: mod(lon, 360), dist, sd: asin(1737.4 / dist) / R };
}
// Hour angle and declination as seen from the ground, in degrees. West is positive.
function topo(eq, j, site, distKm) {
  let H = mod(siderealDeg(j) + site.lon - eq.ra + 180, 360) - 180, dec = eq.dec, sd = eq.sd;
  if (distKm) {
    const phi = site.lat * R, u = Math.atan(.99664719 * tan(phi)), ps = .99664719 * sin(u), pc = cos(u), sp = 6378.14 / distKm, h = H * R, d = dec * R;
    const x = cos(d) * cos(h) - pc * sp, y = cos(d) * sin(h), z = sin(d) - ps * sp, n = Math.hypot(x, y, z);
    H = atan2(y, x) / R; dec = asin(z / n) / R; sd = eq.sd / n;
  }
  return { ...eq, H, dec, sd };
}
export const sunFrom = (j, site = SITE) => topo(sun(j), j, site, 149597870.7);
export const moonFrom = (j, site = SITE) => { const m = moon(j); return topo(m, j, site, m.dist); };
// East, north, up.
export function direction({ H, dec }, lat = SITE.lat) {
  const h = H * R, d = dec * R, p = lat * R;
  return [-cos(d) * sin(h), sin(d) * cos(p) - cos(d) * cos(h) * sin(p), sin(d) * sin(p) + cos(d) * cos(h) * cos(p)];
}
export const altitude = (o, lat) => asin(Math.min(1, direction(o, lat)[2])) / R;
// The moment nearest to j when a body crosses the meridian.
export function transit(j, body = sunFrom, site = SITE) { for (let i = 0; i < 6; i++) { const h = body(j, site).H; j -= h / (body === moonFrom ? 347.8 : 360); if (Math.abs(h) < 1e-5) break; } return j; }
export function separation(a, b) { const x = direction(a, 0), y = direction(b, 0); return Math.acos(Math.min(1, x[0] * y[0] + x[1] * y[1] + x[2] * y[2])) / R; }
export function moonPhase(j) { const e = mod(moon(j).lon - sun(j).lon, 360); return { elong: e, lit: (1 - cos(e * R)) / 2 }; }
