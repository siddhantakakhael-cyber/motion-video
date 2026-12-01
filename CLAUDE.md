# Rahasya Sutra Studio — working notes

Before designing, generating or animating anything, read MOTION.md in full.

Every colour, font, timing and motion value comes from that file.

The file sets the look, not the ambition. When I say go all out, go all out.

If something I ask for is not covered there, ask me rather than choosing for yourself.

When you have finished, check your own frames against MOTION.md, fix what fails, and only then show me.

---

## Build

- `npm run voice -- videos/<slug>` — Hindi narration (**Piper** neural voice, eSpeak-NG fallback) + score + synthesised ambience + `timing.js`
- `npm run get-voice -- videos/<slug> hi_IN-pratham-medium` — fetch a Piper Hindi voice into `videos/<slug>/voices/` (git-ignored)
- `npm run render -- videos/<slug>` — headless Chromium frames → H.264/AAC MP4
- `npm run poster -- videos/<slug> <seconds> <out.png>`
- 3D / VFX shots: **vork** (`npx vork render scene.json --profile std/final --frame-start 0 --frame-end N-1 --out clip.mp4`), then mux our audio with `-c:v copy`. Needs a GPU (or lavapipe CPU). Silent output — always mux.
- Brand kit: `brand/kit.css` + `brand/kit.js` (tokens, mandala, chakra, camera shake, parallax, type entrances). Every video links both.
- Skills live in `.claude/skills/` (charlie947/motion-graphics-skills, MIT). Read `brand-intake` → `motion-brief-writer` → `launch-video`/`loop-cover` → `reel-export`.
- **Fail-reel lane:** `videos/superhero-fail/` is the comic/YouTube-fail genre test. It is silent
  English copy, and it deliberately breaks four house rules (bounce/overshoot on hits, slang
  captions, a flat bone-orange `#E8560E` for SFX, and gold-on-black generated cutouts instead of
  pure vector). Those exceptions live in `videos/superhero-fail/script.md` and stop at that folder —
  the Ramayana/Mahabharata videos keep every rule in MOTION.md. Build it with
  `node scripts/sfx.mjs videos/superhero-fail && node scripts/render.mjs videos/superhero-fail`.
- House skill: `piper-narrated-reel` — how the voice, the score and the ambience are built, fitted and verified in this repo. Read it before touching audio.
