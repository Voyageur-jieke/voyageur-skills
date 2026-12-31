---
name: voyageur-video-director
description: Turn original designs/ideas into cinematic video prompts and multi-part series plans in the user's locked style: storyboard first, 10s continuous shots, sequential chaining, join QA. Use for video creation from characters/scenes.
---

# Voyageur Video Director
Author: Voyageur·A Jie.
## Single shot
One continuous 10-second take, one camera move and one main action, beats at 0–3 / 3–7 / 7–10s, ambient audio layers, no text/subtitles/watermark, physically plausible, realistic and vivid.
## Series
Storyboard keyframes first for confirmation → Part 1 first for review → same world, varied scenes/camera moves → sequential chaining from the previous final frame with ~1s overlap → join QA, redo any part that fails → unified music bed and color → logo composited in post.
## Rules
For a vague idea, first ask one question that would change the film (or deliver the draft directly if told to); write prompts only — generate video only when the user explicitly asks.

## Ice Goddess Awakening Short Structure (reference study, 2026-12-31)
15s 16:9. Structure: extreme face close-up (silver hair, blue eyes, crystal tears, snowflake bokeh foreground, eyes closed to opening at camera) -> ice water washing over face as transition -> toe touching water, ice ripples spreading -> dive into ice, ice sphere enclosing -> breaking out with ice wings -> ice lotus blooming wide shot -> full-body hero freeze (white robe, ice sword, flowing ribbons, snowy ancient town lanterns).
Techniques: elemental transitions (snowflakes / ice water / ice cracks as masks, no hard cuts); shot scale progression close-up to wide; unified ice-crystal material (transparent ice, frost patterns, crystal sparkle); cold silver-blue palette with warm lantern accents; sleeping-to-awakening emotional arc; poster-frame freeze ending.
Style: semi-realistic 3D donghua CG, guofeng xuanhuan goddess, ice element.

## Character + scene double lock (adopted 2026-12-31)
- Never let the model freely redraw character and scene at the same time. Lock in layers: fix an empty scene plate and camera position as the base, then change only the character region per shot. If region editing or first-frame locking is unavailable, write the scene description fixed and change only the action sentence.
- Anchors in two columns. Character hard anchors: face shape, hairstyle, costume main colors, signature items. Scene hard anchors: relative positions of key set pieces, their size as a share of frame, horizon or wall line height, and light direction. Only soft anchors (expression, light intensity) may vary.
- Add at least three countable relative anchors: which side the character stands on, character height as a share of frame, and one body part against one scene reference. Check contact points separately: what the feet stand on, which way the shadow falls, whether the hand is in front of or behind the surface, and what occludes what.
- Approved frames never become new anchors. Anchors come only from the original locked design and empty scene plate, and carry a version. The previous shot's final frame governs pose, position and transition continuity only; identity and scene are always checked against the original anchors, never chained frame to frame.
- Probe before generating: make a first-frame still of the hardest shot (largest action, or character closest to camera), count relative anchors, contact points and light direction on the still, and generate the full segment only after it passes. For a moving camera, write start and end ratios plus one relative relation that must not change during the move.

## Anti-slideshow action (adopted 2026-12-31)
- One main action per shot in three beats: start, peak, settling point. The pause is deceleration with secondary micro-motion continuing, never a freeze. Camera movement, mouth movement and subtitles do not count as subject action.
- Verb test before generating: write the shot as subject + verb + visible end state. If the verb is only "stands" or "looks", treat it as a slideshow risk and give it a real event.
- QA muted at normal speed, then check first, middle and last frames: contact points and prop states must truly change. Only the subject's share of frame changing means slideshow. Reverse-play check: if it reads fine backwards, nothing really happened.

## Long generation jobs, seams and AI-look triage (adopted 2026-12-31)
- When generation quota runs out, seal only what cannot be recovered: locked originals with checksums, the exact prompts that actually took effect, why each design was locked, directions already rejected, the seam table, and recovery criteria written at sealing time. On recovery, run zero-quota static checks first, keep probe spend separately accounted and capped, and change structure after the same error twice instead of retrying. Quota returning is not authorization to resume; authorization does not transfer between tasks, and work the user stopped never restarts itself.
- Write the seam table before prompts: end pose of each part, where the next part picks up, direction and speed, the judging frame and tolerance, which part is redrawn if a seam fails, and whether a jump is intentional or an accident. Fix judging frames before generating.
- Tail-frame ledger in four states: pass, hard reject, soft drift, occluded-unjudged. Unjudged never defaults to pass; soft drift two parts in a row escalates. Count side markers separately (which side a signature item sits on) to catch mirroring, check geography before face, make the first frame the moment before the action starts, re-check anchors on the first frame after re-entering the shot, and count people in reflections.
- AI-look triage in three piles before fixing: structural fakeness goes back to generation, texture fakeness gets highlights pressed and saturation lowered, surface fakeness gets light grain last. Never cover structure with grain. QA in three separate passes: muted stills, normal-speed playback, audio only; re-check the final compressed file. Highlights must slide across surfaces; contact needs pressure marks and shadows. For stylized guofeng or ink work, take only the triage and QA, do not force realistic flaws in.

## Dialogue scenes and anti-drift diagnosis (adopted 2026-12-31, round-two learning, highest-weight batch)
- Scheduling vs performance split: the scheduling layer is fixed (shot size, focal length, camera position, light direction, prop destinations and state table, line duration — read lines aloud to time the shot); the performance layer gets only three beats (start/peak/settle). Emotion is broken into facial features and hands, never "sad/hesitant"; the peak writes an observable arrival point + exit condition + one prohibition; in multi-person frames only the real performer gets three beats; peak action must match shot size (finger-rubbing in a wide shot is unwritten) — if it cannot be read at phone width, change the shot size first. Closed-mouth narration uses observable sentences (lips closed, head still) + a silent tail window.
- Diagnose drift by shape first: 4 seeds drifting the same way = locking words fighting the reference image, delete surplus text features first; each drifting differently = prompt too dense, cut first; face stable but action chaotic = split the action only. Minimal-prompt test runs sequentially 2+2. Every reference image carries a failure signature (the countable symptom that shows first when it fails to attach) + what it must not govern.

## Anchor caps, variable budget and segment splitting (adopted 2026-12-31, round-two learning, high-weight batch)
- The invariant column is copied verbatim, only the variable column changes (own anchors reused across segments, never copying others' text); appearance already governed by a reference image is not re-described in text; on conflict delete duplicate text-side descriptions first, never add words to overpower.
- Anchor caps: at most 3 identity anchors per shot, repeated verbatim; adding a dynamic/weapon anchor reduces static anchors by 1. If people/props/scene anchors/camera movement locked in one shot exceed 3, split the segment or delete one item first; feed only the assets this shot uses. Anchors and single-shot details are counted separately. Fight trade-off order: cut camera movement first → demote effects to events appearing only at the contact instant → still over, split into two segments cut at the contact instant.
- Variable budget table: camera axis / character action / reflective surfaces / lip sync / lock state each count as one variable, merged with the locked-item count into one budget table; when full,withdraw one item first. Tail frames use a cropped version of the original so the model only interpolates; when unstructured areas (sky, water, clouds) dominate, sample the transition midpoint frame for acceptance; collapse points go in a five-column ledger (shot / where it collapsed / variable count / fix / re-verification result).
- Splitting and verification order: split at action landing points, not mid-action; coarse before fine; verify correctness before consistency; seam before/after frames checked on four items (pose / position / direction-speed / light direction), each recorded.

## Three pending-test items and their test protocol (registered 2026-12-31, not finalized)
These come from learning proposals and are not final rules until tested; verify with one shot each before deciding:
- O9 First-frame image-to-video anchors keep only an ID + 1-2 countable markers, no appearance restatement. Test: same first frame, two versions (restated / ID-only), one shot each; finalize only if ID-only is no worse on face drift and marker retention.
- O11 Scout shot of 4-6 seconds containing a full action cycle, receipt reporting which dimensions were and were not verified. Test: run a scout before Part 1 of the next multi-part series; finalize only if scout conclusions match the final result.
- O14 Seam table adds shot-size anchor switching + bridge anchor (costume main color) + small accessories by position only. Test: write one shot-size-change seam this way and compare seam frames against the old method; finalize only if the bridge anchor holds and accessories do not mirror.

## Ruins Swordswoman CG Short Style (2027-01-01)
Style: semi-realistic 3D donghua CG, near-real skin and cloth, anime features; strong depth of field, lens flare, blown highlights, film grain.
Characters: everyday modern clothes (white shirt/hoodie/pleated skirt/round glasses) contrasted with fantasy weapons; short/silver/long black hair, cold restrained expressions.
Weapon effects: transparent crystal blades, elemental energy (water/fire/lightning/light rings) flowing along the blade, sparks and particles, weapon glow as key light.
Setting: ruined city/collapsed cathedral/smoke background, cold gray-blue environment against warm or cold weapon light; daily life beside apocalypse.
Camera: low-angle up shots, weapon crossing foreground, look-back close-ups, side-profile bow draw; slow-motion feel, wind in hair and clothes.
Mood: quiet daily calm versus combat power, cold broken beauty, youthful.

## AI Short Drama Prompt System (2027-01-01, part 1)
Global tone (set once): 8K widescreen; cinema camera + diffusion/black-mist filter + film density; 35-50mm f/2.8 shallow depth, optical distortion/vignette, handheld breathing; real skin pores and cloth fibers, no AI plastic; Newtonian physics, multi-person limb logic; manhua switches: Korean flat color / Ghibli-Shinkai cel / UE5 thick-paint 3D / chibi low-poly.
Performance: lock face reference and proportions, micro-details consistent across shots; micro-expression direction (mouth twitch, focus shift, no vacant stare); hand anchoring (render hands only when gripping/cutting, otherwise hidden or relaxed); costume interacts with wind/water/occlusion, no floating edge artifacts.
Storyboard formula: [timeline] -> [camera motion] + [shot change] + [action] + [environment feedback] + [taboos]. Camera layers: base control / dynamic / visual tension (dolly zoom, Dutch angle, POV); 0.5x slow-mo emotion beats, 2x chase. Extreme close-up for micro-emotion, extreme long shot to close, over-shoulder for dialogue.
Lighting formula: [key] + [fill] + [color temperature] + [contrast style] + [emotional tendency]. Library: Japanese fresh 5500K / cinematic Rembrandt 3200K / cyber neon 7000K+2500K / dark horror 4000K underlight / drama flash. Light breathes naturally, no dead black.
Audio: [space reverb] + [ambience source/distance/volume] + [key effects position/delay] + [BGM mood]; 2s silence after climax.
Transitions: seamless occlusion cut / light-bloom / motion-blur; god rays, particles, vignette; no text/UI overlay.
Eight camera moves: orbit/tracking/rise/push-in/pan/lower/pull-back/lateral, each with subject position and background flow. Shot vocabulary with EN terms: bird's-eye, leading lines, low angle, long shot, centered symmetry, extreme close-up, high angle, medium close, Dutch angle, full shot, close-up, rule of thirds, extreme long, medium, over-the-shoulder.
Creative moves: push-pull combo, pass-through, orbit-zoom, first-person POV, fragment flashback. Advanced: entrance, detail close-up, oppressive low angle, broken high angle. Base/action/atmosphere move sets with scene fit.
Expressions six families: smiles / tearful grievance / anger / shock / cold detachment and fatigue / shyness tension fear coquetry conflict; write brow-eyes-mouth-jaw-head-light item by item plus uniform quality tail.
Six-part formula: [subject] + [camera] + [light] + [color] + [material] + [director signature]. Concrete subject, named colors not "premium feel"; no conclusion words, no director name alone, never omit cinematography direction.

## AI Short Drama System, Part 2 (2027-01-01)
Tone options: ARRI Alexa 65 default, RED V-Raptor 8K, Sony Venice 2, IMAX 70mm, RED Komodo 6K; 50mm default, 35mm environment, 85mm portrait, 24mm ultra-wide, anamorphic; Kodak 5219 default, Portra 400 warm portrait, Cinestill 800T neon night, Fuji Superia 100 fresh Japanese, or clean digital; 24fps, 2.39:1, fixed 8s; no distortion, no empty shots, no continuity errors, lip sync. Manhua replaces camera+film with style: webtoon / Japanese / ink or AAA thick-paint.
Storyboard variant: [x-x s]: [camera] + [shot] + [subject] + [core action] + [limits], second-level control; camera by frequency: locked with breathing (most forgiving), slow push, slow pull, lateral, vertical tilt, 360 orbit, steadicam tracking. Shot uses: close-up extreme emotion, medium close dialogue, medium action+environment, full establishing, long atmosphere/transition.
Lighting formula: [source] + [temperature] + [direction] + [focus area] + [emotion] + [atmosphere], global plus per-shot tweak; temperatures: day 5500K, golden 3200K, blue hour 7000K, night interior 2600K, night exterior mixed, suspense 4000K, cyber mixed.
Audio formula: [ambience volume] + [key effect timing] + [BGM style/volume] with dB levels (rain -12dB, effect -6dB, piano -18dB), voice forward.
Real handheld paradigm: one continuous handheld take at real speed, not slow-mo/timelapse/drone/slider; never stops until final second deceleration; explicit forward parallax; specific named place; itemized real textures; low saturation, slightly gray/cool, low contrast, no HDR/beauty/oversharpen; natural ambience only; background people small natural actions, no performing.
Manhua formula: character + scene + shot/viewpoint + action/expression + style + lighting + detail + negatives. Character keywords: hair/age/outfit/personality/accessories/special marks. Styles: fresh Japanese, realistic Japanese, guoman, Korean, black-white manga. Lighting: natural/backlight/night/rain/warm interior. Negative library: blur, deformity, extra fingers, duplicate people/faces/limbs, watermark/text/logo/QR, dirty color, overexposure, messy background, unclear focus.
Camera-move tail phrase: coherent camera logic, strong dynamic tension, fits short-drama storyboard rhythm, consistent style with no jumps (append to each camera prompt to stabilize style).
