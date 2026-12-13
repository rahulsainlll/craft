# Characters

A character is one JSON file in `characters/`. The file is the character: the same file always builds the same figure, in the playground and in every film. `tools/look.py` draws it from eight angles; always look before showing it.

Every character is a two-legged figure with the same joints, so every animation and pose works on every character. Animals and robots are the same body with different heads, ears, tails and skin.

## Contents
- The spec, field by field
- Choosing well
- Custom parts (for anything not on the lists)
- Voices
- Moves and poses

## The spec

```json
{ "name": "Pip",
  "kind": "human",              // human | animal | robot
  "height": 0.74,               // 1.0 is an adult (about 1.9 units tall); 0.7 a child; 1.15 a giant
  "headSize": 1.12,             // bigger heads read younger and cuter; 0.9 reads older
  "build": "average",           // slim | average | round | strong
  "skin": "#f0c39a",            // skin, fur or metal
  "eye": "#3f7a4a",
  "glow": "#ffd76a",            // colour of anything that glows on it: staff orb, wand, antenna, sparkles
  "hair": { "style": "messy", "color": "#7a4a2a" },
  "face": { "freckles": true, "blush": true, "glasses": false, "beard": false, "moustache": false, "lashes": false, "brows": "soft" },
  "ears": "human",              // human | cat | fox | bunny | bear | elf | none
  "tail": "none",               // none | cat | fox | bunny | dragon
  "muzzle": false,              // a lighter snout with a dark nose, for animals
  "top": { "style": "hoodie", "color": "#3fa7a0", "accent": "#2f8882", "emblem": "none", "emblemColor": "#ffffff" },
  "bottom": { "style": "shorts", "color": "#4a4f6a" },
  "shoes": { "style": "sneakers", "color": "#f4a259" },
  "hat": { "style": "none", "color": "#262932", "accent": "#edbd4c" },
  "extras": ["backpack:#e2574c"],
  "held": { "style": "none", "hand": "right", "color": "#8d6039" },
  "voice": { "id": "af_heart", "speed": 1.0 },
  "captionColor": "#9ff5ff" }
```

(JSON has no comments; they are here to explain. Leave out anything you do not need: every field has a default.)

| Field | Choices |
| --- | --- |
| `hair.style` | `short` `messy` `spiky` `bun` `ponytail` `twin` `long` `bob` `curly` `mohawk` `bald` |
| `top.style` | `tee` (short sleeves) · `hoodie` · `jacket` (open, shirt showing) · `coat` (long, open) · `vest` (bare arms) · `dress` · `robe` (to the ankles, with a belt) · `armor` (chest plate and shoulder pieces in the accent colour) |
| `top.emblem` | `none` `star` `heart` `bolt` `circle` |
| `bottom.style` | `trousers` `shorts` `skirt` (ignored under a dress or robe) |
| `shoes.style` | `sneakers` `boots` |
| `hat.style` | `none` `cap` `beanie` `wizard` `crown` `straw` `tophat` `helmet` (with horns) `bow` |
| `extras` | `cape` `scarf` `backpack` `belt` `wings` `halo`; add a colour after a colon: `"cape:#c8323c"` |
| `held.style` | `none` `sword` `staff` `wand` `book` `balloon` `lantern` `shield` `umbrella` `flower` |
| `face.brows` | `soft` `thick` |

`kind` sets sensible defaults and you can override any of them:
- `animal`: muzzle on, cat ears and tail, no hair. Set `skin` to the fur colour. `"muzzleColor"`, `"earInner"` and `"tailColor"` are optional.
- `robot`: a box head with a dark visor and glowing eyes (the `eye` colour), an antenna, metal skin, joint rings and a chest panel.

Capes, scarves, ponytails, tails, ears, wings and antennas move by themselves when the character moves.

## Choosing well

- **Silhouette first.** One big readable shape (a wizard hat, long ears, a cape) does more than five small details. The character is often small in frame.
- **Two or three main colours**, and make the top and bottom clearly different from each other and from the skin. Check the sheet: if the arms vanish against the body, change a colour.
- **Big head, small body** reads friendly and works on a phone screen: `headSize` 1.1 to 1.15 with `height` 0.7 to 0.85.
- **A signature item** makes it recognisable: something held, a hat, or one strong `extras` piece. Not all three.
- **Pick `captionColor`** light and distinct per character; its spoken lines are captioned in that colour.
- A hat hides most of the hair; choose `short`, `long`, `bob` or `bald` under hats.

## Custom parts

For anything the lists do not cover (a horn, a monocle, a jetpack, a shell, extra eyes), add pieces with `parts`. Each is a simple shape stuck to a joint, so it moves with that body part.

```json
"parts": [
  { "joint": "head",  "shape": "cone", "size": [0.06, 0.22], "pos": [0, 0.6, 0.12], "rot": [0.3, 0, 0], "color": "#f1e3c0" },
  { "joint": "spine", "shape": "box",  "size": [0.26, 0.3, 0.16], "pos": [0, 0.26, -0.28], "color": "#9aa3ad" },
  { "joint": "spine", "shape": "ball", "size": [0.05], "pos": [0, 0.3, 0.21], "color": "#35e0ff", "glow": true }
]
```

- `joint`: `head` `spine` `hips` `shL` `shR` (upper arms) `elL` `elR` (forearms) `hdL` `hdR` (hands) `hipL` `hipR` (thighs) `knL` `knR` (shins) `ftL` `ftR` (feet).
- `shape` and `size`: `ball` [radius, then optional x, y, z stretch] · `box` [width, height, depth] · `cone` [radius, height] · `tube` [top radius, bottom radius, height].
- `pos` is measured from the joint, in the character's own units (before `height` scaling). The character faces +z and its left is +x. Useful landmarks: the head's centre is at `[0, 0.28, 0]` on the `head` joint with a radius of 0.33 (face at z 0.3, top at y 0.6); the chest front is about `[0, 0.25, 0.2]` on `spine`, the back `[0, 0.25, -0.2]`; a hand hangs at the `hd` joint itself.
- `glow: true` makes it shine in its colour and skips the outline.

Run `tools/look.py` after every change; positions are easy to get slightly wrong and obvious in the picture.

For something more elaborate than parts can do, add a builder in `lib/character.js` next to `buildHat` or `buildHeld`; they are short and follow one pattern.

## Voices

`voice.id` is a Kokoro voice. `python3 film/say.py --voices` lists them all. English ones that work well:

| Sound | Ids |
| --- | --- |
| Narrator, warm | `am_liam` (0.95 speed), `bm_george`, `af_sarah` |
| Young, bright | `af_heart`, `af_sky`, `af_nova` (try speed 1.05) |
| Calm, older | `af_bella` (0.9), `bf_emma`, `am_michael` |
| Deep | `am_onyx`, `am_fenrir` |
| Lively | `am_puck`, `am_echo`, `af_river` |

`am_` and `af_` are American, `bm_` and `bf_` British. There are voices for other languages too (their ids start with other letters, such as `hf_` and `hm_` for Hindi); set `"lang"` in `episode.json` (for example `"hi"`, `"es"`, `"fr-fr"`, default `"en-us"`) and test a line before committing to it.

You cannot hear the result. Say so when you hand over a film, and let the person tell you if a voice is wrong.

## Moves and poses

Standing moves, set with `rig.S.anim`: `idle` `walk` `run` `cheer` `dance` `sit`.
One-off moves, started with `act(rig, name)`: `jump` `wave` `spin` `nod` `shake` `power` (an arm thrust upward; pair it with `sparkle(rig)`).
Held poses for films, used as `rig.film = (P, t) => POSE.awe(P)`: `arms` `awe` `shield` `cheer` `point` `pointUp` `offer` `reach` `holdUp` `sad` `think` `fold` `hips` `wave` `hug` `carry` `crouch` `sit` `sitGround` `fly` `hover` `sleep`.
Brows: `brow(rig, v)` with v from +1 (worried) through 0 to -1 (determined). `rig.flat = true` hides the smile for a straight face.
