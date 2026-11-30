---
name: piper-narrated-reel
description: Give a code-built vertical reel a real voice and a sound bed. Piper neural Hindi narration that is auto-fitted to the scene windows, a scored drone, and a synthesised natural ambience layer (wind, rumble, crickets, bell, conch, arrow whooshes) that ducks under the voice, then mux and verify without listening. Use when someone says "add a voiceover", "use Piper for the narration", "Hindi voice", "make the voice less robotic", "add natural sound", "add ambience", "sound design for the reel", "the pauses are dead silent", or when a reel has a script but the audio is espeak or nothing at all.
---

# Piper narrated reel

A reel is only as good as its sound. This adds three layers to a code-built video — **voice, score, ambience** — and keeps every one of them subordinate to the edit instead of the other way round.

**Before you start:** read `brand.md` and `MOTION.md` if they exist. Audio has brand too: the voice's register and the amount of room around it decide whether the reel feels like a documentary or a phone note.

**Non-negotiables**

- The timeline is locked first. Every line of narration must fit inside its scene window with room to breathe, or the voice will be talking over a cut.
- Nothing may clip and nothing may sit on top of the voice. If you cannot measure a level, you cannot mix.
- Never commit a voice model. 61 MB per voice, git-ignored, fetched by a script.

## Step 1 — Lock the timeline, then write to it

Get scene durations before writing a word of narration. Fixed windows (`fixedDurations` in the script spec) are the whole trick: the picture, the copy and the audio then agree to the sample, and a re-record never moves a cut.

```json
{ "fixedDurations": [7, 13, 14, 12, 9], "voice": { "engine": "piper" }, "ambience": { "level": 0.45 } }
```

Write each line to be spoken in `window − 1.0 s`. A 7 s scene wants a 6 s sentence, not a 7 s one — the tail is what makes a pause read as suspense instead of lag.

## Step 2 — Install the engine, get a voice

Piper is a neural VITS TTS: `pip install piper-tts`, then a `.onnx` voice per language. Hindi options that work well: `hi_IN-pratham-medium` (deep male, documentary), `hi_IN-rohan-medium` (brighter), `hi_IN-priyamvada-medium` (female, storytelling).

**Model hosting is the trap.** Piper's voices live on HuggingFace, and a sandboxed agent may not reach HF at all. Fall back to a GitHub mirror of the same voice set and pull only what you need:

```bash
git clone --depth 1 --filter=blob:none --no-checkout https://github.com/anmol-shrivastav/tts-hindi tmp
git -C tmp sparse-checkout init --cone && git -C tmp sparse-checkout set models && git -C tmp checkout
cp tmp/models/hi_IN-pratham-medium.onnx{,.json} videos/<slug>/voices/
```

Keep `videos/*/voices/` in `.gitignore` and wrap the clone in a `get-voice` script so a fresh clone is one command, not a paragraph of instructions.

## Step 3 — Fit the voice to the window, by solving, not walking

Piper is slower than espeak and its durations wobble a little between runs. Measure the trimmed line and, if it overruns, solve for the speed instead of stepping down:

```js
const dur = samples.length / sampleRate;          // after trim + fade
const budget = window - 0.5;                      // 0.5 s of air before the cut
let scale = spec.voice.lengthScale ?? 0.95;
if (dur > budget) scale = clamp(scale * budget / dur * 0.99, 0.72, 0.98);
// re-synthesise at `scale`, then step down 0.02 at a time if still long
```

Walking down from the default in fixed decrements overshoots — a line that needed 0.89 lands on 0.74 and sounds rushed. Solving lands within one attempt.

**Also fix the script, not just the speed.** If a line only fits at 0.78, it is too long for its window. Cut a clause. A hook line that reads at 0.95 beats the same words at 0.78 every time. If a line still overruns at 0.72, the scene is too short — change the edit, not the voice.

Fall back to espeak automatically when `piper` or the model is missing, so a clone without the 61 MB files still builds.

## Step 4 — Score, then ambience

Two beds under the voice, each with a job:

- **Score** — a drone in a fixed key (a D-minor partial stack with slow LFO swells), plus a low impact on every cut. This is the edit's pulse.
- **Ambience** — the place. Synthesise it, do not download it: filtered noise for wind and air, band-passed rumble for distance, trilled sine bursts for crickets, inharmonic partials for a bell, a detuned harmonic stack for a conch, a swept band-pass for an arrow. Place every event on the scene grid, so the sound world matches the picture to the frame.

**Levels that work** (measured, not guessed):

| layer | RMS target | note |
|---|---|---|
| voice | −17 to −21 dBFS | the loudest thing in the mix |
| score | 0.13 × voice | felt, not heard |
| ambience | −30 dBFS | audible in the gaps, gone under speech |
| gaps between lines | no quieter than −27 dBFS | dead air is the giveaway |

Duck the bed by the voice envelope — 45% is a good default — with a 45 ms RMS window so consonants do not pump it.

**Two mixing rules worth the words:**

1. **Level by RMS with a soft knee, not by peak.** One transient (an arrow whoosh, a bell) otherwise sets the gain for the whole track and buries the other 50 seconds.
2. **Watch state-variable filters.** The Chamberlin SVF (`high = x − low − damp·band`, `band += f·high`) is only stable while `f + damp < 2`. Push the cutoff at a high Q and it produces runaway values that silently crush your entire mix in the final normalisation — the bed sounds like nothing was added, and every other element is 30 dB down. Clamp `f` against `damp` and bound the outputs.

## Step 5 — Verify without ears

You cannot listen, so measure. Per-second RMS through the finished mix tells you instantly whether the gaps are dead or alive:

```
32s  before −40.1 dB  after −33.9 dB      ← was dead air
19s  before −32.7 dB  after −24.2 dB
voice RMS  −20.9 dB → −16.7 dB, peak 0.940, no clipping
```

Also check the bed alone (it should peak for its events, not for its floor) and that the voice band has not changed under it. When there is a human to ask, build an **audition page**: render the same reel with each variant (voice A/B/C, ambience 0/0.45/0.85), encode to 128–160k MP3, and put all players on one dark page with the cues written out. A/B in one screen settles a question that ten paragraphs of description cannot.

## Step 6 — Mux, and re-mux cheaply

The renderer writes frames to ffmpeg and muxes the audio track:

```
-c:a aac -b:a 192k -ar 48000 -ac 2 -movflags +faststart -shortest
```

**When only the audio changed, never re-render the picture.** Twenty minutes of encoding to replace a soundtrack is a self-inflicted wound:

```bash
ffmpeg -i out/reel.mp4 -i audio/narration.wav \
  -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 192k -ar 48000 -ac 2 \
  -shortest -movflags +faststart out/reel-remux.mp4 && mv out/reel-remux.mp4 out/reel.mp4
```

## Step 7 — ffprobe before you hand it over

```
h264 High · 1080x1920 · yuv420p(tv, bt709) · 30 fps · aac 48 kHz stereo
Duration 00:00:55.00 (unchanged from the edit) · +faststart
```

Then play the mid-frames back: type inside the safe zone, no cut landing on a black frame, no line of copy where the voice is not talking about it.

## Failure table

| Symptom | Cause | Fix |
|---|---|---|
| Bed is inaudible after mixing | Chamberlin SVF went unstable, peak normalisation crushed everything | clamp `f + damp < 2`, bound outputs, level by RMS |
| One element rules the whole track | peak normalisation | RMS target + soft knee limiter |
| Narration runs into the cut | line longer than its window | solve length-scale, then cut the text, then change the edit |
| Voice sounds rushed and clipped | length-scale walked down in fixed steps | solve `scale × budget / duration`, re-synthesise once |
| Voice model cannot be downloaded | models live on HuggingFace, unreachable | GitHub mirror + sparse checkout, model git-ignored |
| Pauses sound empty / dead | no ambience, or it is only under the voice | fill the gaps: −27 dBFS floor, events on the scene grid |
| Crickets/air vanish in the mix | high-shelf content eaten by the limiter or the duck | measure the band, not just the RMS |
| Mix pumps on consonants | duck envelope too fast | 45 ms RMS window, 45% depth |

## Do not

- Do not let a line overrun its window "because it sounds better" — retire the clause instead.
- Do not download ambience. Wind, crickets and bells are ten lines of noise and partials each, and synthesised beds never have licensing questions.
- Do not commit `.onnx` voices, and do not hard-code a model path that only exists on your machine.
- Do not ship a voice you have not variant-tested if a choice was on the table — one audition page, three clicks, done.
