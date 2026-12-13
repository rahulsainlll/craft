---
name: craft
description: Make an original 3D cartoon character from a description (it walks, runs, jumps and can be played with in the browser), then turn story ideas into finished vertical short videos starring it, with voice, captions, music and sound effects, all generated in code with no model files, stock assets or paid services. Use this whenever someone wants to create their own character, mascot, avatar or cast; wants a YouTube Short, Reel or TikTok-style animated story; asks for video ideas for a faceless or animated channel; or says things like "make me a character", "make a short about...", "animate this story" or "start a cartoon channel", even if they never mention 3D, Three.js or this skill by name.
---

# craft

A small animation studio. The person describes a character; you build it as a jointed, cel-shaded 3D figure they can walk around in a browser. Then they bring story ideas, you pick the three strongest, and you make the one they choose into a finished 9:16 video: voiced, captioned, scored.

Everything is drawn by code in `assets/kit` (Three.js for pictures, Kokoro for voices, sine waves for music), so what comes out is theirs to publish.

## How a session goes

Work through these in order. Each stage ends with something the person can look at, because they can only steer what they can see.

### 1. Set up (once per workspace)

```sh
sh scripts/setup.sh ./craft-work     # copies the kit, installs three.js, a headless browser and the voice model
cd ./craft-work
```

All commands below run from that folder. If the voice model cannot be downloaded, everything except `film/say.py` still works; say so and carry on with the character.

### 2. Ask what character they want

Ask before building; a character someone chose is one they keep using. Find out, in one round of questions (use a question tool with tappable choices if you have one, otherwise plain text):

- **Who it is**: a person, an animal, a robot, or something else (a fairy, a knight, a little monster). A sentence of personality helps more than a list of features.
- **The look**: age or size, main colours, hair, one signature thing (a scarf, a staff, a crown, huge glasses).
- **The voice**: bright, calm, deep, squeaky.

If they already described the character, skip what they answered. If they say "surprise me", invent one with a clear silhouette and two or three strong colours.

**Only original characters.** If they ask for a character from a film, game, comic or show, or a real person, say you can't build that one and offer an original character with the same kind of energy instead. Do not make a lookalike.

### 3. Build it, look at it, show it

Write `characters/<name>.json`. `references/character.md` lists every option (builds, 11 hair styles, ears, tails, 8 outfits, hats, held things, capes, wings) and how to add custom parts for anything not on the list. Start from the nearest example in `characters/`.

```sh
python3 tools/look.py characters/<name>.json     # -> characters/<name>.sheet.jpg: front, side, back, walking, running, jumping, cheering
python3 tools/play.py characters/<name>.json     # -> characters/<name>.play.html: walk it around with the keyboard or on-screen buttons
```

Open the sheet yourself and check it before the person sees anything: is the face readable, do the colours separate, does anything poke through or float? Fix and re-run. Then give the person the sheet and the playground page (publish the page if you can publish pages, otherwise send the file) and ask what to change. Keep going until they say it's right. One character is enough to start; make a second only when a story needs it.

### 4. Ask for video ideas, then give your top three

Ask what kind of stories they want, or take the ideas they give. Whatever comes back, reply with **your three best picks**, each as:

- a title of 4 to 6 words,
- the hook: what happens in the first three seconds,
- the turn: the surprise or question it ends on.

Say which one you would make first and why, in a sentence. Then wait for them to choose. `references/story.md` has the test for a good idea and the rules for scripts.

### 5. Write the script and get a yes

About 8 to 12 lines, 25 to 45 seconds. Narration carries the story; a character speaks only short lines. Show the script and what the viewer would see, and wait for approval. Rendering takes minutes, so a script change is cheap now and expensive later.

### 6. Make the film

```sh
mkdir episodes/<slug>          # episode.json, script.json, timeline.json, shots.js  (copy the shape of episodes/example-one-word)
python3 film/say.py episodes/<slug>        # record the voice; prints each line's length
python3 film/build.py episodes/<slug>      # the voice sets the timing; writes film.html
python3 film/stills.py episodes/<slug>     # two frames from every shot -> sheet.jpg
python3 film/render.py episodes/<slug>     # every shot, the sound mix, one MP4 -> out/<title>.mp4 and out/final_sheet.jpg
```

`references/film.md` explains the files, the places you can set a scene in, how to write a shot, and the mistakes that are easy to make. Read it before writing `shots.js`.

Look at `sheet.jpg` and fix the framing before the full render, and look at `out/final_sheet.jpg` before sending the film. A render you have not looked at is not finished.

### 7. Hand it over honestly

Send the MP4. Say how long it is, that you checked the pictures, and that you cannot hear the audio, so the voice and music are unchecked by ear. Name the two or three weakest moments so they know where to look. Offer the next episode.

## Things that keep quality up

- **The voice must not stop.** Viewers swipe away in a silence. `render.py` prints any pause over 0.45 s; the only one allowed is the hold on the last line.
- **End on a question or a turn.** It is what makes someone watch the next one.
- **Faces in the top half.** Captions sit two thirds of the way down the frame.
- **One idea per shot**, and cut when the narration moves on. Shots are timed against the voice (`cut`, `line`), never fixed seconds, so re-recording a line never breaks the picture.
- **Keep the character the same.** The JSON spec is the character. Reuse the file; do not re-describe it from memory.
- **Check with your eyes.** Every stage has a picture to look at. Use it.

## Reference files

- `references/character.md`: every character option, custom parts, voices. Read when writing or changing a spec.
- `references/story.md`: what makes a short work, the top-three rubric, script rules. Read before pitching ideas.
- `references/film.md`: episode files, places, the shot language, sound, and troubleshooting. Read before writing shots.
