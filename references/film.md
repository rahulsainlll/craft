# Making the film

## Contents
- The episode folder
- How timing works
- Places and skies
- Writing a shot
- Framing a tall picture
- Props, signs and effects
- Sound
- The order of work, and what to check
- Mistakes that are easy to make

## The episode folder

`episodes/<slug>/` holds four files you write. `episodes/example-one-word/` is a complete worked example; copy its shape.

**episode.json**: title, who is in it, the narrator, the music mood.
```json
{ "title": "The robot who knew one word",
  "cast": { "pip": "../../characters/pip.json", "nova": "../../characters/nova.json" },
  "narrator": { "voice": "am_liam", "speed": 0.95 },
  "music": "bright" }
```
The keys under `cast` are the names you use everywhere else: `"who": "pip"` in the script and `C.pip` in the shots.

**script.json**: the lines, in order. `who` is `"narrator"` or a cast key.
```json
[ { "id": "l01", "who": "narrator", "text": "Pip found a robot in the park. It only knew one word." },
  { "id": "l02", "who": "nova", "text": "Hello." } ]
```
Optional per line: `"say"` (a respelling for the voice only), `"speed"`, `"voice"`.

**timeline.json**: which lines play over which shot, and any extra hold at the end of a shot.
```json
[ ["find", ["l01", "l02"], 0], ["hello", ["l03"], 0], ["third", ["l08"], 1.4] ]
```
Give the last shot a hold of about 1.4 so the final line stays on screen. Every line must be placed in exactly one shot.

**shots.js**: one function per shot id. See "Writing a shot".

Optional **mix.py**: effects and music changes. Without it the film gets the voice over one mood of music.

## How timing works

The voice is the clock. `film/say.py` records each line and measures it; `film/build.py` lays the lines end to end with a fifth of a second between them and makes each shot exactly as long as its lines (plus its hold). You never type a duration.

So inside a shot, time things against the lines:
- `shot.dur`: the shot's length in seconds. `lt`: seconds since the shot began.
- `line('find', 1).at`: when the shot's second line starts. `.dur`: how long it lasts.
- `cut('hello', 0.36)`: the moment 36% of the way through the shot's first line (add a third argument for another line). Estimate the fraction from where the word falls in the sentence, then check with a still.
- `prog(lt, t0, d)`: 0 before `t0`, easing to 1 over `d` seconds. Good for anything that pops, slides or grows.

If a line is re-recorded, everything stays in step.

## Places and skies

`useSet(name)` shows one place; `sky(name, [x, y, z], radius)` sets the light, with the spot the action is at and how wide an area the shadows should cover (12 to 16 is typical). Call both at the top of every shot. `python3 tools/places.py` draws them all.

Skies: `day` `dawn` `sunset` `night` `storm`.

Ground is y 0. The camera normally sits on the +z side looking toward -z, so "behind" things means smaller z.

| Place | Layout |
| --- | --- |
| `town` | A street along x. Road from z -1.6 to 1.6. Near pavement z 1.6 to 3.4 (the usual acting strip, z about 2.5). Houses every 6 units from x -24 to 24, centred at z -6.4, each with its door at its own x and z -4.7. Trees and street lamps at z -3.6, a bench at (3, -3.3), a street sign at (-3.4, -3.4). Nothing stands between the camera and the near pavement. |
| `room` | A room 8 wide (x -4 to 4) and 6 deep (z -3 to 3), open toward the camera. Back wall at z -3 with a window at x 1.6. Bed against the back wall on the left (centre -2.6, -2.1, top at y 0.72). Bookshelf at (3.1, -2.75). Round rug centred (0.2, 0.4). Small table at (2.6, 0.9) with a chair at (3.4, 0.9). Keep the camera within x -3.5 to 3.5. |
| `park` | Open grass with a path along x at z 0 (2.2 wide). Bench at (-1.2, -2.2), lamp at (1.6, -2.2), a big tree at (-4, -4), a pond centred (6, -5.5) with radius 2.6, flowers, bushes, trees and hills behind. Act on the path or the grass in front of it (z 0 to 3). |
| `clouds` | A land above the clouds. The main island is a flat white disc of radius about 6 around the origin at y 0. Smaller islands at (-11, 1.2, -9), (11, -0.6, -8) and (4, 2.6, -17). A rainbow behind. No ground below. |
| `empty` | Just grass and sky. Build your own scene from props. |

## Writing a shot

```js
const { pip, nova } = C;                       // the cast
const rock = prop('rock');                     // things this episode needs, made once at the top

film.fns.find = (lt, shot) => {
  useSet('park'); sky('day', [0, 0, 0], 12);
  const c0 = line('find', 1).at - 0.1;         // cut just before the robot's line
  put(nova, 1.2, 0, 0.3, -0.7);                // x, ground height, z, facing (0 faces the camera side, +z)
  if (lt < c0) {
    travel(pip, [-4.5, 0.3], [-0.4, 0.3], lt / (c0 * 0.75));   // walk from one spot to another, then stand
    pip.lookAt = [1.2, 1.2, 0.3];
    wideShot(0.4, 0.3, lt / c0, { dist: 6.4, height: 1.3, lookY: 0.95 });
  } else {
    nova.film = (P, t) => POSE.wave(P, t);
    closeUp(nova, (lt - c0) / (shot.dur - c0));
  }
};
```

The rule that makes shots easy: **every frame starts clean.** Before your function runs, the engine parks every character and prop out of sight and clears their pose, gaze and expression. So each frame, place everything that should be visible and say what it is doing. Nothing carries over from another shot or an earlier branch, and anything you do not place is simply not there.

What you can set on a character each frame:
- `put(rig, x, y, z, rot)`: where it stands. `hide(rig)` is the default.
- `travel(rig, [x, z], [x, z], k, run)`: walk (or run) between two spots as k goes 0 to 1.
- `rig.S.anim`: `'idle'` (default), `'walk'`, `'run'`, `'cheer'`, `'dance'`, `'sit'`.
- `rig.film = (P, t) => POSE.awe(P)`: a held pose. You can also set joints yourself: `P.shR = [-1.5, 0, -0.1]` (an arm raised forward), `P.head = [0.3, 0, 0]` (looking down), `P.spine`, `P.mouth = true`.
- `rig.lookAt = [x, y, z]`: turn the head toward a point. Heads turn about 65 degrees at most, so also turn the body.
- `brow(rig, v)`: +1 worried, -1 determined. `rig.flat = true`: no smile.
- Talking is automatic: a character's mouth moves during its own lines. Set `rig.mute = true` to stop that.
- One-off moves need `once`, because they must start on a single frame: `once('hop', lt > 1.2, () => act(pip, 'jump'))`. Others: `'wave'`, `'spin'`, `'nod'`, `'shake'`, `'power'`.

Arms: a negative x rotation on the shoulder swings the arm forward and up (-1.5 is straight ahead, -2.9 straight up). The left arm lifts out sideways with positive z, the right with negative z.

`headPos(rig)` and `handPos(rig, 'R')` give world positions for attaching effects or aiming the camera.

Put values that must move smoothly through a whole shot in terms of `lt`; put things that happen at a moment behind `once(key, condition, fn)`.

## Framing a tall picture

The frame is 9:16. It is narrow: at a normal lens, the width you can see is a little under half the camera's distance. Two characters standing 1.2 apart need the camera about 5 away. Captions sit at two thirds of the height, so keep faces and the key action in the upper half.

Helpers (k is progress 0 to 1; each adds a gentle push-in):
- `closeUp(rig, k, { dist, side, fov })`: head and shoulders from in front of wherever the character faces. Face the character within about 30 degrees of the camera side first.
- `fullBody(rig, k, { dist, angle })`: the whole figure.
- `twoShot(a, b, k, { dist })`: two characters side by side along x, camera on the +z side.
- `wideShot(x, z, k, { dist, height, lookY, drift })`: the place around a spot.
- `shotCam([camX, camY, camZ, lookX, lookY, lookZ], [the same at the end], k, fov)`: anything else.

Staging that reads well:
- Stand talking characters angled toward the camera (rot about +0.6 for the one on the left, -0.6 for the one on the right), not nose to nose. A robot's face is flat on the front of its head and disappears in profile.
- Characters with their backs to the camera read as "looking at the thing beyond them". Use it on purpose.
- Change the camera when the narration changes subject. Within one shot, branch on `lt` to cut: `if (lt < a) {...} else {...}`.
- Small characters (height 0.7) next to big ones: frame for the small one and let the big one be cut off at the top, or step the big one back.

## Props, signs and effects

- `prop(kind, { color })` makes a ready-made object: `tree` `pine` `bush` `rock` `flower` `crate` `chest` `bench` `table` `chair` `lamp` `sign` (with `text`) `gift` `cloud` `star` `ball` `house`. Place it each frame with `at(p, x, y, z, rotY, scale)`.
- `prop(g => { ... })` builds your own from shapes: `box(g, w, h, d, color, x, y, z)`, `add(g, ball(r), color, x, y, z)`, `tube(g, topR, bottomR, h, color, x, y, z)`, `cone(g, r, h, color, x, y, z)`. Colours are hex strings. A glowing piece: `add(g, ball(0.1), flat('#ffd76a'), 0, 1, 0, false)` plus `g.add(glowS('#ffd76a', 1, 1, 0.6))`.
- `label(text, { color, bg, size })` is a piece of text that always faces the camera: `prop(g => g.add(label('+50', { bg: '#16121a', color: '#35e0ff' })))`. Good for signs, numbers, question marks and hearts.
- To attach something to a hand or head for the whole episode, parent it instead: `const cup = new THREE.Group(); pip.J.hdR.add(cup); box(cup, ...)`, and set `cup.visible` per frame.
- Particles: `fx.sparks.burst(x, y, z, count, speed)` (magic, cool), `fx.golds.burst(...)` (warm sparkle), `fx.puffs.burst(...)` (dust, smoke, snow). `emit(x, y, z, vx, vy, vz, life)` sends a single one, for trails. `sparkle(rig)` bursts in the character's own glow colour. Fire bursts inside `once`.
- `fade(v, '#ffffff')`: a flash or a fade, v from 0 to 1.

## Sound

Write `mix.py` in the episode folder when the film needs more than music:

```python
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../film')); from sound import Mix
mx = Mix('.')
mx.music('bright', 0, mx.start('follow')); mx.music('warm', mx.start('follow'))   # change mood part way
mx.chime(mx.at('find', 0.0, 1))                # as the second line of shot "find" begins
mx.boom(mx.at('land', 0.6))
mx.write()
```

Moods: `bright` `warm` `mystery` `spooky` `epic`. Effects: `chime` (magic, a reveal), `boom` (a landing, something big), `rise` and `fall` (a jump, a flop), `swish` (fast movement), `crack` (a knock, a snap), `plop` (small bounces), `noise` (wind, rain, rumble), `hum` and `drone` (held tones under a stretch). Place them with `mx.at(shot, fraction, line)` so they follow the voice. Use few: one effect on each thing the viewer should notice.

`mx.write()` reports pauses in the voice longer than 0.45 seconds. Apart from the final hold there should be none; if there is one, shorten a hold in `timeline.json` or add a line.

## The order of work, and what to check

1. `say.py`: read the printed lengths. Total speech of 20 to 38 seconds makes a 25 to 45 second film.
2. Write `timeline.json` and `shots.js`. `build.py` prints each shot's start and length.
3. `stills.py`: two frames from every shot by default, or pass exact moments: `'[["find", 0.5], ["find", 4.0]]'`. Open `sheet.jpg` and look at every frame: is the subject in frame, in the upper half, facing us, not blocked, readable against the background? Fix and repeat. This loop is fast; use it freely.
4. `render.py`: about half a second per frame without a graphics card, two shots at a time, so a 35 second film takes roughly five minutes. Re-render single shots with `render.py <episode> shot1,shot2`.
5. Open `out/final_sheet.jpg` (16 frames across the film) before sending anything.

## Mistakes that are easy to make

- **A blank or sky-only frame**: the camera is aimed at a character that was not placed this frame, or placed after the camera helper was called. Call `put` first, the camera helper last.
- **The subject is cut off at the side**: the frame is narrower than it feels. Pull the camera back or bring the characters closer together.
- **A face hidden by the caption**: the look-at point is too high. Lower `lookY`, or use `closeUp`, which allows for it.
- **A move that never plays, or restarts every frame**: `act(...)` was called without `once`.
- **A prop or character vanishes after a cut inside a shot**: it was placed in one branch only. Place it in every branch that needs it.
- **Something only appears for one frame**: a burst was fired every frame without `once`, or a value jumps instead of using `prog`.
- **Characters facing away**: rot 0 faces the camera side (+z). `Math.PI` faces away. `Math.PI / 2` faces +x (screen right), `-Math.PI / 2` faces -x.
- **The page will not start**: `stills.py` prints the page's error. It is almost always a typo in `shots.js` or a shot id in `timeline.json` with no matching `film.fns.<id>`.
