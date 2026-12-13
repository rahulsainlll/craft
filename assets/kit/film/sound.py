"""Sound for an episode: the recorded voice laid on the timeline, a music bed made from sine waves, and effects.
No samples and no downloads, so everything here is free to publish.

    import sys; sys.path.insert(0, '<kit>/film'); from sound import Mix
    mx = Mix('.')                          # run inside the episode folder (render.py does this)
    mx.music('bright')                     # or 'warm', 'mystery', 'spooky', 'epic'; give start and end seconds to change mood part way
    mx.chime(mx.at('door', 0.5))           # effects are placed against the voice: half way through the first line of shot "door"
    mx.write()                             # out/audio.wav, and a report of any silence in the voice longer than 0.45 s

Times: mx.start(shot) is when a shot begins. mx.at(shot, frac, line) is a fraction of the way through one of its lines.
Effects: chime, boom, rise, fall, swish, crack, plop, noise (wind, rain, rumble), hum, drone, pluck (one note).
"""
import json, os, numpy as np, soundfile as sf
SR = 44100
MOODS = {       # chords for the soft pad (one per bar), notes for the plucked tune, seconds between notes, loudness
    'bright':  ([[261.63, 329.63, 392.0], [174.61, 220.0, 261.63], [220.0, 261.63, 329.63], [196.0, 246.94, 293.66]], [523.25, 659.25, 783.99, 659.25, 880.0, 783.99, 659.25, 1046.5], 0.28, 1.0),
    'warm':    ([[174.61, 220.0, 261.63], [130.81, 164.81, 196.0], [146.83, 174.61, 220.0], [196.0, 246.94, 293.66]], [261.63, 329.63, 392.0, 329.63, 440.0, 392.0, 329.63, 523.25], 0.42, 0.9),
    'mystery': ([[110.0, 164.81, 220.0], [87.31, 130.81, 174.61], [98.0, 146.83, 196.0], [82.41, 123.47, 164.81]], [440.0, 329.63, 392.0, 293.66], 0.7, 0.85),
    'spooky':  ([[110.0, 130.81, 155.56], [103.83, 123.47, 155.56], [98.0, 116.54, 146.83], [92.5, 110.0, 138.59]], [311.13, 293.66, 233.08, 220.0, 207.65, 220.0], 0.9, 0.8),
    'epic':    ([[146.83, 174.61, 220.0], [116.54, 146.83, 174.61], [130.81, 164.81, 196.0], [110.0, 138.59, 164.81]], [293.66, 293.66, 349.23, 440.0, 392.0, 349.23, 293.66, 261.63], 0.3, 1.05),
}
tone = lambda f, tt, ph=0: np.sin(2 * np.pi * f * tt + ph)
class Mix:
    def __init__(self, ep='.'):
        self.ep = ep; self.plan = json.load(open(os.path.join(ep, 'plan.json'))); self.total = sum(s['dur'] for s in self.plan['shots']); self.N = int(self.total * SR)
        self.vo = np.zeros(self.N, np.float32); self.bed = np.zeros(self.N, np.float32); self.fx = np.zeros(self.N, np.float32); self.t = np.arange(self.N) / SR
        self.m = {}; self.S = {}; self.R = np.random.RandomState(9); t0 = 0
        for s in self.plan['shots']:
            self.m[s['id']] = t0; self.S[s['id']] = s
            for L in s['lines']:
                a, sr = sf.read(os.path.join(ep, 'voice', L['id'] + '.wav'), dtype='float32')
                x = np.interp(np.arange(0, len(a), sr / SR), np.arange(len(a)), a).astype(np.float32); i = int((t0 + L['at']) * SR); x = x[:max(0, self.N - i)]; self.vo[i:i + len(x)] += x
            t0 += s['dur']
    def start(self, shot): return self.m[shot]
    def at(self, shot, frac=0.0, line=0): L = self.S[shot]['lines'][line]; return self.m[shot] + L['at'] + L['dur'] * frac
    def _put(self, buf, at, x):
        i0 = int(at * SR)
        if i0 >= self.N or i0 < 0: return
        x = x[:self.N - i0]; buf[i0:i0 + len(x)] += x.astype(np.float32)
    def _tt(self, d): return np.arange(int(d * SR)) / SR
    # ---- music
    def music(self, mood='bright', start=0.0, end=None, gain=1.0):
        chords, tune, step, lvl = MOODS[mood]; end = self.total if end is None else end; bar = 2.4; g = gain * lvl
        for k in range(int((end - start) / bar) + 1):
            a = start + k * bar; d = min(bar + 0.5, end - a + 0.3)
            if d <= 0.2: break
            tt = self._tt(d); env = np.clip(tt / 0.6, 0, 1) * np.clip((d - tt) / 0.7, 0, 1); x = 0
            for f in chords[k % 4]: x = x + (tone(f, tt) * 0.5 + tone(f * 2, tt) * 0.16 + tone(f * 1.003, tt) * 0.4) * env * 0.05 * g
            self._put(self.bed, a, x)
        tm = start + 0.15; i = 0
        while tm < end - 0.8: self.pluck(tm, tune[i % len(tune)], 0.075 * g, 1.4 if step < 0.5 else 2.0, 3.6 if step < 0.5 else 2.4, bed=True); tm += step; i += 1
    def pluck(self, at, f, g=0.09, d=1.4, dec=3.6, bed=False):
        tt = self._tt(d); self._put(self.bed if bed else self.fx, at, (tone(f, tt) + 0.35 * tone(f * 2, tt) + 0.12 * tone(f * 3, tt)) * np.exp(-tt * dec) * g)
    # ---- effects
    def chime(self, at, g=0.16, notes=(1318.5, 1568.0, 2093.0, 2637.0)):          # a rising sparkle: magic, an idea, a reveal
        for j, f in enumerate(notes): tt = self._tt(1.2); self._put(self.fx, at + j * 0.07, tone(f, tt) * np.exp(-tt * 4) * g)
    def boom(self, at, g=0.4):                                                     # a deep thump: a landing, a door, something huge
        tt = self._tt(0.9); self._put(self.fx, at, tone(52 * np.exp(-tt * 3) + 34, tt) * np.exp(-tt * 3.5) * g)
    def rise(self, at, f0=400, f1=1400, d=0.45, g=0.08):                           # a quick slide up: a jump, a power-up
        tt = self._tt(d); self._put(self.fx, at, tone(f0 + (f1 - f0) * tt / d / 2, tt) * np.sin(np.pi * tt / d) * g)
    def fall(self, at, f0=1200, f1=300, d=0.5, g=0.08): self.rise(at, f0, f1, d, g)   # a slide down: a flop, a mistake
    def noise(self, at, d, g=0.08, smooth=200, shape=None):                        # smooth 30: rain, hiss · 200: wind · 500: low rumble
        tt = self._tt(d); nz = np.convolve(self.R.randn(len(tt)).astype(np.float32), np.ones(smooth) / smooth, 'same') * (smooth ** 0.5)
        self._put(self.fx, at, nz * (np.sin(np.pi * tt / d) ** 2 if shape is None else shape(tt)) * g)
    def swish(self, at, g=0.12, d=0.22):                                           # a fast movement through the air
        tt = self._tt(d); nz = np.convolve(self.R.randn(len(tt)).astype(np.float32), np.ones(12) / 12, 'same') * 3.4; self._put(self.fx, at, nz * np.sin(np.pi * tt / d) ** 2 * g)
    def crack(self, at, g=0.3, d=0.18):                                            # a snap, a knock, a break
        tt = self._tt(d); self._put(self.fx, at, self.R.randn(len(tt)).astype(np.float32) * np.exp(-tt * 30) * g)
    def plop(self, at, f=300, g=0.12):                                             # a small bouncy drop
        tt = self._tt(0.14); self._put(self.fx, at, tone(f + 500 * tt / 0.14, tt) * np.exp(-tt * 18) * g)
    def hum(self, a, b, g=0.05, f=220):                                            # a held magical tone from a to b
        tt = self._tt(b - a); env = np.clip(tt / 1.0, 0, 1) * np.clip((b - a - tt) / 0.6, 0, 1); self._put(self.fx, a, (tone(f, tt) + 0.7 * tone(f * 1.502, tt) + 0.5 * tone(f * 2.005, tt) + 0.3 * tone(f * 3, tt)) * env * g * (1 + 0.3 * tone(6, tt)))
    def drone(self, a, b, g=0.05):                                                 # a low uneasy note under a tense stretch
        tt = self._tt(b - a); env = np.clip(tt / 0.8, 0, 1) * np.clip((b - a - tt) / 0.5, 0, 1); self._put(self.fx, a, (tone(55, tt) + 0.6 * tone(82.4, tt) + 0.3 * tone(110.4, tt)) * env * g * (1 + 0.25 * tone(2.5, tt)))
    # ---- final mix: the music steps back whenever someone is speaking
    def write(self, name='out/audio.wav'):
        w = int(0.25 * SR); env = np.convolve(np.abs(self.vo), np.ones(w) / w, 'same'); t, total = self.t, self.total
        mixd = self.vo * 1.15 + self.bed * (1 - np.clip(env * 9, 0, 0.6)) + self.fx * (1 - np.clip(env * 5, 0, 0.35))
        mixd *= np.clip(t / 0.1, 0, 1) * np.clip((total - t) / 0.5, 0, 1); mixd = np.tanh(mixd * 1.25) * 0.92
        os.makedirs(os.path.join(self.ep, 'out'), exist_ok=True); sf.write(os.path.join(self.ep, name), np.stack([mixd, mixd], 1), SR)
        w = int(0.05 * SR); e = np.convolve(np.abs(self.vo), np.ones(w) / w, 'same') > 0.004; gaps = []; i = 0
        while i < self.N:
            if not e[i]:
                j = i
                while j < self.N and not e[j]: j += 1
                if (j - i) / SR > 0.45: gaps.append((round(i / SR, 2), round((j - i) / SR, 2)))
                i = j
            else: i += 1
        print('audio', round(total, 2), 's, peak', round(float(np.abs(mixd).max()), 3), '· pauses in the voice over 0.45 s (start, length):', gaps or 'none'); return gaps
