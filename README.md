# craft

**Describe a character. Get a 3D cartoon you can walk around. Then turn your story ideas into finished short videos starring it.**

craft is a skill for [Claude](https://claude.ai). It asks what character you want, builds it as a jointed, cel-shaded 3D figure that walks, runs, jumps and waves, and hands you a page where you can play with it. Then it asks for video ideas, pitches you its top three, and makes the one you pick into a vertical 9:16 video with voice, captions, music and sound effects.

Everything is generated in code: Three.js draws the pictures, an open voice model speaks the lines, and the music is made from sine waves. There are no model files, stock clips or paid services, so what you make is yours to publish.

![Six example characters built from short JSON specs](docs/characters.jpg)

## What you get

**A character from a description.** A person, an animal, a robot, or something of your own: 4 body builds, 11 hair styles, animal ears and tails, 8 outfits, hats, capes, wings, things to hold, and custom parts for anything else. Each one is a small JSON file, so it looks the same every time.

![One character from eight angles: standing, walking, running, jumping, cheering](docs/sheet-example.jpg)

**A playground page.** Arrow keys or on-screen buttons to walk, run, jump, wave, dance and use a power. One self-contained HTML file.

![The playground: idle, running, using a power](docs/playground.jpg)

**Short videos.** You give ideas; Claude gives its top three with a hook and an ending for each; you choose; it writes the script, records the voices, stages the shots in ready-made places, and renders an MP4.

![Frames from the example film, "The robot who knew one word"](docs/example-film.jpg)

Scenes are staged in ready-made places (a town street, a room, a park, a land above the clouds) under five skies, or built from props.

![The ready-made places under different skies](docs/places.jpg)

## Install

### Claude Code

```sh
git clone https://github.com/rahulsainlll/craft ~/.claude/skills/craft
```

Then, in any project: "make me a character with craft".

### Claude apps (claude.ai, desktop)

Download this repository as a ZIP (Code, then Download ZIP) and add it as a skill where you manage your skills. Skills need code execution to be turned on.

### What it needs

The skill sets itself up the first time it runs (`scripts/setup.sh`): Node and Python 3, `ffmpeg`, the `three` package, Playwright's Chromium for rendering, and the Kokoro voice model (about 340 MB, downloaded once from its GitHub release). No graphics card is needed; a 35 second film renders in roughly five minutes on two CPU cores.

## Using it

Just ask. For example:

- "Make me a character: a sleepy fox wizard with a huge hat."
- "Here's my character. Give me video ideas for a channel about her."
- "Make a short where Pip finds a door in a tree."

A session goes: character questions, a picture to approve, the playground, three pitched ideas, a script to approve, then the film.

## Doing it by hand

The kit also works without Claude.

```sh
sh scripts/setup.sh ./craft-work && cd craft-work

python3 tools/look.py characters/pip.json        # a picture of a character from eight angles
python3 tools/play.py characters/pip.json        # a page to walk it around
python3 tools/places.py                          # the places you can set a scene in

python3 film/say.py    episodes/example-one-word # record the voice
python3 film/build.py  episodes/example-one-word # time the film to the voice
python3 film/stills.py episodes/example-one-word # check the framing
python3 film/render.py episodes/example-one-word # render the MP4
```

- [`references/character.md`](references/character.md): every character option.
- [`references/story.md`](references/story.md): what makes a short work, and how ideas are judged.
- [`references/film.md`](references/film.md): episode files, places, how to write a shot, sound.

## What's in the box

```
SKILL.md              what Claude follows
references/           the three guides above
scripts/setup.sh      one-time setup
assets/kit/
  lib/                core.js (drawing), character.js (the character builder), sets.js (places, sky, props), engine.js (the film engine)
  tools/              look.py, play.py, places.py
  film/               say.py, build.py, stills.py, capture.py, render.py, sound.py
  characters/         six example characters
  episodes/           one complete example episode
```

## Rules of the road

- **Make your own characters and stories.** craft will not build characters from existing films, games, shows or comics, or real people.
- **The voices are synthetic.** They come from [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) through [kokoro-onnx](https://github.com/thewh1teagle/kokoro-onnx); check their licences for your use. If you publish, follow your platform's rules on labelling synthetic or altered content.
- Three.js is loaded from a CDN by the pages craft makes; it is MIT licensed.

## Licence

MIT. See [LICENSE](LICENSE). The example characters (Pip, Nova, Miso, Orla, Bram, Lumi) are included under the same licence as starting points.
