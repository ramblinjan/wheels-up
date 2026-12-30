# Writes test/astro_ref.json: apparent hour angle and declination from Astropy, as an independent check on astro.js.
import json, numpy as np, warnings; warnings.filterwarnings('ignore')
from astropy.utils import iers; iers.conf.auto_download=False; iers.conf.iers_degraded_accuracy='ignore'
from astropy.time import Time; from astropy.coordinates import EarthLocation, AltAz, HADec, get_body, get_sun
import astropy.units as u
loc=EarthLocation(lat=32.70*u.deg, lon=-114.62*u.deg, height=0*u.m); rng=np.random.default_rng(1); out=[]
for j in np.concatenate([rng.uniform(2451545,2473000,60), rng.uniform(2461404,2461770,40)]):
    t=Time(j,format='jd',scale='utc')
    for b in ('sun','moon'):
        c=get_body(b,t,loc,ephemeris='builtin').transform_to(HADec(obstime=t,location=loc))
        out.append([b,float(j),float(c.ha.wrap_at(180*u.deg).deg),float(c.dec.deg)])
json.dump(out,open('test/astro_ref.json','w'))
