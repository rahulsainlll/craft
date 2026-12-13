#!/usr/bin/env python3
"""Record the voice lines of an episode with Kokoro-82M (through the light kokoro-onnx runtime, CPU only).

  python3 film/say.py episodes/my-episode          # writes voice/<id>.wav and voice/lines.json (with durations)
  python3 film/say.py --voices                     # lists the voice ids that can be used

script.json: [{"id": "l01", "who": "narrator", "text": "..."}, {"id": "l02", "who": "pip", "text": "...", "say": "..."}]
"who" is "narrator" or a key from the episode's cast. The narrator's voice comes from episode.json ("narrator": {"voice", "speed"}),
a character's from its spec ("voice": {"id", "speed"}). A line can override with its own "voice" and "speed".
Names the model mispronounces can be respelled in "say" (audio only) while "text" keeps the real spelling for captions.
"""
import sys, json, os, numpy as np, soundfile as sf
KIT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
from kokoro_onnx import Kokoro
k = Kokoro(os.environ.get('KOKORO_MODEL', os.path.join(KIT, 'voice-model/kokoro-v1.0.onnx')), os.environ.get('KOKORO_VOICES', os.path.join(KIT, 'voice-model/voices-v1.0.bin')))
if sys.argv[1] == '--voices': print(' '.join(sorted(k.get_voices()))); sys.exit()
ep = os.path.abspath(sys.argv[1]); E = json.load(open(os.path.join(ep, 'episode.json'))); out = os.path.join(ep, 'voice'); os.makedirs(out, exist_ok=True)
V = {'narrator': E.get('narrator', {'voice': 'am_liam', 'speed': 0.95})}
for key, p in E.get('cast', {}).items():
    v = json.load(open(os.path.join(ep, p))).get('voice', {}); V[key] = {'voice': v.get('id', 'af_heart'), 'speed': v.get('speed', 1.0)}
res = []
for L in json.load(open(os.path.join(ep, 'script.json'))):
    who = L.get('who', 'narrator'); v = V.get(who) or sys.exit(f'{L["id"]}: "{who}" is not the narrator or in the cast')
    voice, speed = L.get('voice', v['voice']), L.get('speed', v.get('speed', 1.0))
    s, sr = k.create(L.get('say', L['text']), voice=voice, speed=speed, lang=E.get('lang', 'en-us'))
    s = np.asarray(s, dtype=np.float32); idx = np.where(np.abs(s) > 0.01)[0]
    if len(idx): s = s[max(0, idx[0] - 1200): idx[-1] + 2400]          # trim silence at both ends
    sf.write(os.path.join(out, L['id'] + '.wav'), s, sr)
    res.append({'id': L['id'], 'who': who, 'voice': voice, 'text': L['text'], 'dur': round(len(s) / sr, 3)}); print(L['id'], who, voice, res[-1]['dur'])
json.dump(res, open(os.path.join(out, 'lines.json'), 'w'), indent=1); print('total speech', round(sum(r['dur'] for r in res), 2), 's')
