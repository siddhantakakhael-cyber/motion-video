# क्या हीरो अब भी हीरो है? — Superhero Fail Factory

**Format:** 1080 × 1920 · 30 fps · ~48 s · **no narration** (English on-screen copy + SFX bed)
**Reference:** youtube.com/@masrffailfactory — "Ranking the … fail moments", the every-frame-funny
superhero shorts (gold hero, black villain, floating head, exploding rank board).

## Why this one is a different kit

The house rails (MOTION.md) are ink + gold + crimson, easeOutExpo only, no bounce, no pop, no
photos, one crimson element per video. **Four of those five rules fight the genre**, so this reel
lives in its own folder with its own `motion.json` and borrows only what still works:

| Kept | Changed (and why) |
| --- | --- |
| ink `#0A0A0A` stage, gold `#D4AF37`, crimson `#E50914`, off-white `#F5F5F0` | one extra flat **bone orange** `#E8560E` for SFX words and ranking plates — the comics need a third pop colour |
| `brand/kit.js` primitives (`shake`, `easeOutExpo`, `rand`, grain, dust) | the painted hero/villain/judge stills are **gold-on-black cutouts** — photoreal cutouts are what makes the genre work; the palette is still the house one |
| 0.45–0.6 s entrances, deterministic `window.seek()` | **bounce is the gag**: overshoot, wobble, squash-and-stretch on every hit (the house ban stands for the Hindu reels only) |
| frame 0 always carries a visual hook | slang captions ("FACTORY-REJECT HERO", "VERDICT: FAIL") and 18 s of the reel are airborne rubble |

## Beat sheet (48 s, hard cuts every 4–6 s)

| # | Time | Shot | Copy on screen |
| --- | --- | --- | --- |
| 1 | 0.00–4.00 | Gold hero opens arms like a medal ceremony, halo of light, chakra spins behind | `FACTORY-REJECT HERO` kicker, **`A HERO`** / **`NOBODY CALLED`** stencil, sub: *"everyone has one award story"* |
| 2 | 4.00–9.00 | Villain strides in, crimson scorch line under him | **`THE VILLAIN`** / **`WALKS IN`**, SFX `BWAHAHA` |
| 3 | 9.00–14.50 | Hero lunges, shockwave ring, rubble bursts up, screen kicks | **`ONE PUNCH`**, SFX `KRAASH!`, tiny `…wait for it` |
| 4 | 14.50–20.00 | Villain's head detaches, floats, spins — cape still standing, body does not exist | **`FLOATING HEAD`** / **`IN 3…2…1`**, SFX `POP!` |
| 5 | 20.00–26.00 | Rank board: 4 plates drop in from the top, hero runs in from the left and hits the last plate face-first | plate numbers **`04 03 02`** populated, **`01`** empty + **`EPIC FAIL`** stamp slams down, SFX `BONK!` |
| 6 | 26.00–31.50 | Hero face close-up, sweat drops, eye twitch, BGM tick-tock | **`AND THE WINNER IS…`**, SFX `HMM…` |
| 7 | 31.50–37.00 | Cosmic judge raises the ring of truth, mandala halo burns in | **`THE JUDGE`** / **`HAS SPOKEN`**, SFX `DING!` |
| 8 | 37.00–42.00 | Gold judge plate flips over, crack line runs through it | the one crimson line: **`VERDICT: FAIL`** |
| 9 | 42.00–48.00 | CTA: chakra mark settles, handle, "new fail every day", subscribe pill | `@rahasyasutrastudio` · `NEW FAIL EVERY DAY` |

## How the stills sit on the stage

Every cutout is `mix-blend-mode: screen` over `#0A0A0A` — the flat black ground of the artwork
adds nothing to the stage, so the character floats with no plate edge — and each is feathered by a
radial mask that reaches zero *inside* its own box (never on the box edge, which would cut a
straight line across the frame). Zooms are applied to the image, never to the masked box, so the
feather stays put.

## Sound

`node scripts/sfx.mjs videos/superhero-fail` — synthesised, no samples: D-minor bed, a 52 Hz thump
on every cut, whoosh into the punch, noise burst + sub drop for the impact, plate-drop thunks,
comic "boing" for the floating head, ticking clock under the winner card, bright bell + choir-ish
stack for the judge, dark buzzer for the verdict, and the ident bell for the CTA.

## Rebuild

```bash
node scripts/sfx.mjs videos/superhero-fail      # audio/sfx.wav (48 s, 48 kHz stereo)
node scripts/render.mjs videos/superhero-fail   # out/superhero-fail.mp4
```

Stills: `assets/superhero/{pose-hero,pose-punch,villain,judge}.png` — gold/black comic
cutouts generated for this reel (1024 × 1536, pure `#000` ground). The reel masks them with a
portrait oval and multiplies the black ground away, so no plate edge ever shows.
