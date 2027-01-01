# Original sound, synthesised: blender --background --python film/sound.py -- out.wav
import numpy as np, wave, sys
SR = 44100; FPS = 24; N = int(SR * 744 / FPS); t = np.arange(N) / SR; rng = np.random.default_rng(23); L = np.zeros(N); R = np.zeros(N)
def put(sig, frame, g=1, pan=0):
    i = int(frame / FPS * SR); n = min(len(sig), N - i)
    if n > 0: L[i:i+n] += sig[:n] * g * (1 - max(0, pan)); R[i:i+n] += sig[:n] * g * (1 + min(0, pan))
T = lambda s: np.arange(int(s * SR)) / SR
def low(x, k):  # smooth noise
    c = np.cumsum(np.insert(x, 0, 0)); return np.pad((c[k:] - c[:-k]) / k, (0, k - 1))
# water bed and drone
bed = low(rng.normal(size=N), 260); bed /= np.abs(bed).max(); sw = .6 + .4 * np.sin(2 * np.pi * .11 * t)
for f, g, d in ((55, .16, .07), (82.4, .09, .11), (110.3, .05, .05), (164.8, .025, .13)):
    w = np.sin(2 * np.pi * f * t + .8 * np.sin(2 * np.pi * d * t)); L += w * g * sw; R += np.sin(2 * np.pi * f * 1.003 * t) * g * sw
L += bed * .12; R += np.roll(bed, 9000) * .12
def ping(f, s=1.2): x = T(s); return (np.sin(2*np.pi*f*x) + .5*np.sin(2*np.pi*f*1.5*x) * (x > .09)) * np.exp(-x * 6)
def boom(s=1.8): x = T(s); return np.sin(2*np.pi*(38*x + 14*(1 - np.exp(-x*9)))) * np.exp(-x*2.6)
def whoosh(s, up=True): x = T(s); n = rng.normal(size=len(x)); e = np.sin(np.pi * np.clip(x/s, 0, 1)) ** 2; a, b = low(n, 90), low(n, 14); m = x/s if up else 1 - x/s; return (a * 4 * (1 - m) + b * m * 1.3) * e
def metal(s=1.6): x = T(s); return sum(np.sin(2*np.pi*f*x) * np.exp(-x*d) for f, d in ((1860, 5), (2790, 7), (4120, 9), (5230, 12))) / 4
put(metal(), 20, .1, -.3); put(ping(880), 72, .3); put(ping(880), 96+10, .5); put(ping(988), 96+54, .5)
x = T(3); put(np.sin(2*np.pi*(70*x + 22*x**2)) * (x/3)**2, 96+44, .22)   # tension while the hook closes in
put(metal(), 216+5, .35); put(boom(), 216+7, .9); put(whoosh(1.7), 216+7, .9)
put(boom(2.4), 264, .5)
for g in range(23): put(whoosh(.55), 264+34+g*4.6, .3, rng.uniform(-.7, .7)); xx = T(.5); put(np.sin(2*np.pi*(196*2**((g % 8)/12))*xx) * np.exp(-xx*9), 264+34+g*4.6, .13, rng.uniform(-.5, .5))
for i in range(46):
    b = T(.09); amp = .25 + .75*abs(np.sin(i*.37)*np.sin(i*.11+.6)); s = np.sin(2*np.pi*(170 + 120*amp)*b) * np.sin(np.pi*b/.09)
    put(s, 432+4+i*.62, .3*amp + .05, -.4); put(s, 432+44+i*.5, .34*amp + .05, .4)
put(boom(), 528, .4)
for i in (0, 1, 2, 3, 5): put(whoosh(1.1, False), 528+34+i*5, .35, (i % 3 - 1)*.6); put(metal(.8), 528+52+i*5, .08, (i % 3 - 1)*.6)
put(boom(3), 648, 1); put(ping(880, 2), 648+14, .45)
f = np.ones(N); k = int(SR*.6); f[:k] = np.linspace(0, 1, k); k = int(SR*1.4); f[-k:] = np.linspace(1, 0, k)
m = np.stack([L, R], 1) * f[:, None]; m = np.tanh(m * 1.15); m *= .84 / np.abs(m).max()
w = wave.open(sys.argv[sys.argv.index('--') + 1], 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((m * 32767).astype('<i2').tobytes()); w.close(); print('SOUND', N / SR)
