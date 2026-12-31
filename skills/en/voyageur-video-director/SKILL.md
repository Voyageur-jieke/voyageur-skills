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
